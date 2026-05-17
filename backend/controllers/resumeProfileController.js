const pool = require('../config/db');
const { uploadResume, deleteResume, getResumeUrl } = require('../services/s3Service');
const { parseResume } = require('../services/resumeParserService');
const axios = require('axios');
const https = require('https');

const extractS3Key = (resumeUrl) => {
  try {
    let key = resumeUrl.split('.amazonaws.com/')[1];
    if (!key) return null;
    return decodeURIComponent(key);
  } catch (err) {
    console.error('Error extracting S3 key:', err);
    return null;
  }
};

const safeJsonParse = (value) => {
  if (!value) return null;
  if (typeof value === 'object') return value;
  try {
    return JSON.parse(value);
  } catch (err) {
    console.error('Error parsing JSON:', err);
    return null;
  }
};

const triggerResumeParsingAsync = async (resumeUrl, userId) => {
  try {
    const s3Key = extractS3Key(resumeUrl);
    if (!s3Key) {
      throw new Error('Invalid S3 URL');
    }

    const signedUrl = await getResumeUrl(s3Key, 3600);

    const response = await axios.get(signedUrl, {
      responseType: 'arraybuffer',
      httpsAgent: new https.Agent({
        rejectUnauthorized: false
      }),
      timeout: 30000
    });

    const fileBuffer = Buffer.from(response.data);

    const parsedData = await parseResume(fileBuffer);

    await pool.query(
      `UPDATE resume_profiles
       SET full_name = ?, phone = ?, current_role = ?, current_company = ?, years_of_experience = ?,
           education = ?, job_history = ?, skills = ?, projects = ?, achievements = ?, links = ?,
           parsing_status = 'completed', last_parsed_at = NOW(), parsing_error = NULL
       WHERE user_id = ?`,
      [
        parsedData.userName,
        parsedData.phone || null,
        parsedData.currentRole,
        parsedData.currentCompany,
        parsedData.yearsOfExperience,
        JSON.stringify(parsedData.education || []),
        JSON.stringify(parsedData.jobHistory || []),
        JSON.stringify(parsedData.skills || []),
        JSON.stringify(parsedData.projects || []),
        JSON.stringify(parsedData.achievements || []),
        JSON.stringify(parsedData.links || {}),
        userId
      ]
    );
  } catch (err) {
    console.error(`Resume parsing failed for user ${userId}:`, err.message);

    await pool.query(
      `UPDATE resume_profiles
       SET parsing_status = 'failed', parsing_error = ?
       WHERE user_id = ?`,
      [err.message, userId]
    ).catch(e => console.error('Error updating parsing status:', e));
  }
};

const getProfile = async (req, res) => {
  try {
    const userId = req.user.userId;

    const [profiles] = await pool.query(
      'SELECT * FROM resume_profiles WHERE user_id = ?',
      [userId]
    );

    if (profiles.length === 0) {
      return res.status(404).json({ error: 'Resume profile not found' });
    }

    const profile = profiles[0];

    const profileData = {
      id: profile.id,
      userName: profile.full_name,
      phone: profile.phone,
      currentRole: profile.current_role,
      currentCompany: profile.current_company,
      yearsOfExperience: profile.years_of_experience,
      education: safeJsonParse(profile.education) || [],
      jobHistory: safeJsonParse(profile.job_history) || [],
      skills: safeJsonParse(profile.skills) || [],
      projects: safeJsonParse(profile.projects) || [],
      achievements: safeJsonParse(profile.achievements) || [],
      links: safeJsonParse(profile.links) || {},
      status: profile.parsing_status,
      lastParsedAt: profile.last_parsed_at,
      createdAt: profile.created_at
    };

    res.json(profileData);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: err.message });
  }
};

const getProfileStatus = async (req, res) => {
  try {
    const userId = req.user.userId;

    const [profiles] = await pool.query(
      'SELECT parsing_status, parsing_error FROM resume_profiles WHERE user_id = ?',
      [userId]
    );

    if (profiles.length === 0) {
      return res.status(404).json({ error: 'Resume profile not found' });
    }

    res.json({
      status: profiles[0].parsing_status,
      error: profiles[0].parsing_error || null
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: err.message });
  }
};

const updateProfile = async (req, res) => {
  try {
    const userId = req.user.userId;
    const {
      userName,
      phone,
      currentRole,
      currentCompany,
      yearsOfExperience,
      education,
      jobHistory,
      skills,
      projects,
      achievements,
      links
    } = req.body;

    const [result] = await pool.query(
      `UPDATE resume_profiles
       SET full_name = ?, phone = ?, current_role = ?, current_company = ?, years_of_experience = ?,
           education = ?, job_history = ?, skills = ?, projects = ?, achievements = ?, links = ?,
           updated_at = NOW()
       WHERE user_id = ?`,
      [
        userName || null,
        phone || null,
        currentRole || null,
        currentCompany || null,
        yearsOfExperience || null,
        JSON.stringify(education || []),
        JSON.stringify(jobHistory || []),
        JSON.stringify(skills || []),
        JSON.stringify(projects || []),
        JSON.stringify(achievements || []),
        JSON.stringify(links || {}),
        userId
      ]
    );

    if (result.affectedRows === 0) {
      return res.status(404).json({ error: 'Resume profile not found' });
    }

    res.json({ message: 'Profile updated successfully' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: err.message });
  }
};

const reparseResume = async (req, res) => {
  try {
    const userId = req.user.userId;

    const [users] = await pool.query(
      'SELECT resume_path FROM users WHERE id = ?',
      [userId]
    );

    if (users.length === 0) {
      return res.status(404).json({ error: 'User not found' });
    }

    const resumeUrl = users[0].resume_path;
    if (!resumeUrl) {
      return res.status(400).json({ error: 'No resume found' });
    }

    // Update status to parsing
    await pool.query(
      `UPDATE resume_profiles SET parsing_status = 'parsing' WHERE user_id = ?`,
      [userId]
    );

    // Parse asynchronously in background
    triggerResumeParsingAsync(resumeUrl, userId);

    res.json({ message: 'Resume reparse started' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: err.message });
  }
};

const uploadNewResume = async (req, res) => {
  try {
    const userId = req.user.userId;

    if (!req.file) {
      return res.status(400).json({ error: 'Resume file is required' });
    }

    const connection = await pool.getConnection();
    try {
      const [users] = await connection.query('SELECT resume_path FROM users WHERE id = ?', [userId]);

      if (users.length === 0) {
        return res.status(404).json({ error: 'User not found' });
      }

      const oldResumePath = users[0].resume_path;

      // Upload new resume
      const s3Result = await uploadResume(req.file.buffer, req.file.originalname, userId);

      // Update users table
      await connection.query(
        'UPDATE users SET resume_path = ? WHERE id = ?',
        [s3Result.url, userId]
      );

      // Update parsing status
      await connection.query(
        `UPDATE resume_profiles SET parsing_status = 'parsing', parsing_error = NULL WHERE user_id = ?`,
        [userId]
      );

      // Delete old resume
      if (oldResumePath && oldResumePath.includes('amazonaws')) {
        const oldKey = extractS3Key(oldResumePath);
        if (oldKey) {
          try {
            await deleteResume(oldKey);
          } catch (err) {
            console.warn('Failed to delete old resume:', err.message);
          }
        }
      }

      // Parse asynchronously in background
      triggerResumeParsingAsync(s3Result.url, userId);

      res.json({
        message: 'Resume uploaded successfully',
        resumeUrl: s3Result.url
      });
    } finally {
      connection.release();
    }
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: err.message });
  }
};

module.exports = {
  getProfile,
  getProfileStatus,
  updateProfile,
  reparseResume,
  uploadNewResume
};
