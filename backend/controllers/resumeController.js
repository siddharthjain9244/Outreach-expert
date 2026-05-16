const pool = require('../config/db');
const { uploadResume, getResumeUrl, deleteResume } = require('../services/s3Service');

// Extract S3 key from full URL and decode it
const extractS3Key = (resumeUrl) => {
  try {
    // Handle both domain formats: s3.region.amazonaws.com and bucket.s3.region.amazonaws.com
    let key = resumeUrl.split('.amazonaws.com/')[1];
    if (!key) {
      return null;
    }
    // Decode URL-encoded characters in the key
    return decodeURIComponent(key);
  } catch (err) {
    console.error('Error extracting S3 key:', err);
    return null;
  }
};

const uploadUserResume = async (req, res) => {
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

      const s3Result = await uploadResume(req.file.buffer, req.file.originalname, userId);

      await connection.query(
        'UPDATE users SET resume_path = ? WHERE id = ?',
        [s3Result.url, userId]
      );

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

const getMyResume = async (req, res) => {
  try {
    const userId = req.user.userId;

    const [users] = await pool.query(
      'SELECT id, name, email, target_role, resume_path FROM users WHERE id = ?',
      [userId]
    );

    if (users.length === 0) {
      return res.status(404).json({ error: 'User not found' });
    }

    const user = users[0];
    let signedUrl = null;

    if (user.resume_path && user.resume_path.includes('amazonaws')) {
      const s3Key = extractS3Key(user.resume_path);
      if (s3Key) {
        signedUrl = await getResumeUrl(s3Key, 3600);
      }
    }

    res.json({
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        targetRole: user.target_role,
        resumeUrl: user.resume_path,
        signedUrl
      }
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: err.message });
  }
};

const deleteUserResume = async (req, res) => {
  try {
    const userId = req.user.userId;

    const connection = await pool.getConnection();
    try {
      const [users] = await connection.query('SELECT resume_path FROM users WHERE id = ?', [userId]);

      if (users.length === 0) {
        return res.status(404).json({ error: 'User not found' });
      }

      const resumePath = users[0].resume_path;

      if (resumePath && resumePath.includes('amazonaws')) {
        const s3Key = extractS3Key(resumePath);
        if (s3Key) {
          await deleteResume(s3Key);
        }
      }

      await connection.query(
        'UPDATE users SET resume_path = NULL WHERE id = ?',
        [userId]
      );

      res.json({ message: 'Resume deleted successfully' });
    } finally {
      connection.release();
    }
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: err.message });
  }
};

const viewUserResume = async (req, res) => {
  try {
    const { userId } = req.params;

    const [users] = await pool.query(
      'SELECT id, name, email, target_role, resume_path FROM users WHERE id = ?',
      [userId]
    );

    if (users.length === 0) {
      return res.status(404).json({ error: 'User not found' });
    }

    const user = users[0];
    let signedUrl = null;

    if (user.resume_path && user.resume_path.includes('amazonaws')) {
      const s3Key = extractS3Key(user.resume_path);
      if (s3Key) {
        signedUrl = await getResumeUrl(s3Key, 3600);
      }
    }

    res.json({
      user: {
        id: user.id,
        name: user.name,
        targetRole: user.target_role,
        resumeUrl: user.resume_path,
        signedUrl
      }
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: err.message });
  }
};

module.exports = {
  uploadUserResume,
  getMyResume,
  deleteUserResume,
  viewUserResume
};
