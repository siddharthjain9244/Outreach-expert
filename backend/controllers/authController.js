const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const pool = require('../config/db');
const { uploadResume } = require('../services/s3Service');

// Helper function to parse resume asynchronously
const triggerResumeParsingAsync = async (resumeUrl, userId) => {
  try {
    const { getResumeUrl } = require('../services/s3Service');
    const { parseResume } = require('../services/resumeParserService');
    const axios = require('axios');
    const https = require('https');

    const extractS3Key = (url) => {
      try {
        let key = url.split('.amazonaws.com/')[1];
        if (!key) return null;
        return decodeURIComponent(key);
      } catch (err) {
        return null;
      }
    };

    const s3Key = extractS3Key(resumeUrl);
    if (!s3Key) throw new Error('Invalid S3 URL');

    const signedUrl = await getResumeUrl(s3Key, 3600);

    const response = await axios.get(signedUrl, {
      responseType: 'arraybuffer',
      httpsAgent: new https.Agent({ rejectUnauthorized: false }),
      timeout: 30000
    });

    const fileBuffer = Buffer.from(response.data);
    const parsedData = await parseResume(fileBuffer);

    await pool.query(
      `UPDATE resume_profiles
       SET full_name = ?, current_role = ?, current_company = ?, years_of_experience = ?,
           education = ?, job_history = ?, skills = ?, projects = ?, achievements = ?, links = ?,
           parsing_status = 'completed', last_parsed_at = NOW(), parsing_error = NULL
       WHERE user_id = ?`,
      [
        parsedData.userName,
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
      `UPDATE resume_profiles SET parsing_status = 'failed', parsing_error = ? WHERE user_id = ?`,
      [err.message, userId]
    ).catch(e => console.error('Error updating parsing status:', e));
  }
};

const signup = async (req, res) => {
  try {
    const { name, email, password, confirmPassword, targetRole } = req.body;

    if (!name || !email || !password || !confirmPassword) {
      return res.status(400).json({ error: 'Name, email, password, and targetRole are required' });
    }

    if (!req.file) {
      return res.status(400).json({ error: 'Resume file is required' });
    }

    if (password !== confirmPassword) {
      return res.status(400).json({ error: 'Passwords do not match' });
    }

    const [existing] = await pool.query('SELECT id FROM users WHERE email = ?', [email]);
    if (existing.length > 0) {
      return res.status(400).json({ error: 'Email already registered' });
    }

    const hashedPassword = await bcrypt.hash(password, 12);

    const connection = await pool.getConnection();
    try {
      await connection.beginTransaction();

      const [result] = await connection.query(
        'INSERT INTO users (name, email, password_hash, target_role, resume_path, onboarding_completed) VALUES (?, ?, ?, ?, ?, ?)',
        [name, email, hashedPassword, targetRole, 'pending', false]
      );

      const userId = result.insertId;

      // Upload resume to S3
      const s3Result = await uploadResume(req.file.buffer, req.file.originalname, userId);

      await connection.query(
        'UPDATE users SET resume_path = ? WHERE id = ?',
        [s3Result.url, userId]
      );

      // Create resume profile record
      await connection.query(
        'INSERT INTO resume_profiles (user_id, parsing_status) VALUES (?, ?)',
        [userId, 'uploading']
      );

      await connection.commit();

      // Trigger async parsing in background (don't wait for it)
      triggerResumeParsingAsync(s3Result.url, userId);

      const token = jwt.sign({ userId, email }, process.env.JWT_SECRET, { expiresIn: '7d' });

      res.status(201).json({ token, message: 'Signup successful', userId });
    } catch (err) {
      await connection.rollback();
      throw err;
    } finally {
      connection.release();
    }
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: err.message });
  }
};

const login = async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({ error: 'Email and password are required' });
    }

    const [users] = await pool.query('SELECT id, password_hash FROM users WHERE email = ?', [email]);

    if (users.length === 0) {
      return res.status(401).json({ error: 'Invalid credentials' });
    }

    const user = users[0];
    const passwordMatch = await bcrypt.compare(password, user.password_hash);

    if (!passwordMatch) {
      return res.status(401).json({ error: 'Invalid credentials' });
    }

    const token = jwt.sign({ userId: user.id, email }, process.env.JWT_SECRET, { expiresIn: '7d' });

    res.json({ token });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: err.message });
  }
};

const getMe = async (req, res) => {
  try {
    const userId = req.user.userId;

    const [users] = await pool.query(
      'SELECT id, name, email, target_role, resume_path, onboarding_completed FROM users WHERE id = ?',
      [userId]
    );

    if (users.length === 0) {
      return res.status(404).json({ error: 'User not found' });
    }

    res.json(users[0]);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: err.message });
  }
};

const completeOnboarding = async (req, res) => {
  try {
    const userId = req.user.userId;

    const [result] = await pool.query(
      'UPDATE users SET onboarding_completed = TRUE WHERE id = ?',
      [userId]
    );

    if (result.affectedRows === 0) {
      return res.status(404).json({ error: 'User not found' });
    }

    res.json({ message: 'Onboarding completed' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: err.message });
  }
};

module.exports = { signup, login, getMe, completeOnboarding };
