const pool = require('../config/db');
const { sendEmail } = require('../services/gmailService');

const listRecruiters = async (req, res) => {
  try {
    const userId = req.user.userId;
    const { companyId, excludeOutreachId } = req.query;

    if (!companyId) {
      return res.status(400).json({ error: 'companyId is required' });
    }

    let sql = `
      SELECT id, user_id, company_id, name, email, linkedin_url, title, notes, created_at, updated_at
      FROM recruiters
      WHERE user_id = ? AND company_id = ?
    `;
    const params = [userId, companyId];

    if (excludeOutreachId) {
      sql += ` AND id NOT IN (
        SELECT recruiter_id FROM outreach_recruiters
        WHERE outreach_id = ? AND user_id = ?
      )`;
      params.push(excludeOutreachId, userId);
    }

    sql += ` ORDER BY name ASC`;

    const [recruiters] = await pool.query(sql, params);

    res.json({
      success: true,
      data: recruiters
    });
  } catch (err) {
    console.error('Error listing recruiters:', err);
    res.status(500).json({ error: err.message });
  }
};

const createRecruiter = async (req, res) => {
  try {
    const userId = req.user.userId;
    const { company_id, name, email, linkedin_url, title, notes } = req.body;

    if (!company_id || !name) {
      return res.status(400).json({ error: 'company_id and name are required' });
    }

    const sql = `
      INSERT INTO recruiters (user_id, company_id, name, email, linkedin_url, title, notes)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `;

    const [result] = await pool.query(sql, [
      userId,
      company_id,
      name,
      email || null,
      linkedin_url || null,
      title || null,
      notes || null
    ]);

    res.status(201).json({
      success: true,
      data: {
        id: result.insertId,
        user_id: userId,
        company_id,
        name,
        email,
        linkedin_url,
        title,
        notes,
        created_at: new Date()
      }
    });
  } catch (err) {
    console.error('Error creating recruiter:', err);
    res.status(500).json({ error: err.message });
  }
};

const updateRecruiter = async (req, res) => {
  try {
    const userId = req.user.userId;
    const { id } = req.params;
    const { name, email, linkedin_url, title, notes } = req.body;

    const updates = [];
    const params = [];

    if (name !== undefined) {
      updates.push('name = ?');
      params.push(name);
    }
    if (email !== undefined) {
      updates.push('email = ?');
      params.push(email);
    }
    if (linkedin_url !== undefined) {
      updates.push('linkedin_url = ?');
      params.push(linkedin_url);
    }
    if (title !== undefined) {
      updates.push('title = ?');
      params.push(title);
    }
    if (notes !== undefined) {
      updates.push('notes = ?');
      params.push(notes);
    }

    if (updates.length === 0) {
      return res.status(400).json({ error: 'No fields to update' });
    }

    updates.push('updated_at = NOW()');
    params.push(id, userId);

    const sql = `UPDATE recruiters SET ${updates.join(', ')} WHERE id = ? AND user_id = ?`;

    const [result] = await pool.query(sql, params);

    if (result.affectedRows === 0) {
      return res.status(404).json({ error: 'Recruiter not found' });
    }

    res.json({ success: true });
  } catch (err) {
    console.error('Error updating recruiter:', err);
    res.status(500).json({ error: err.message });
  }
};

const deleteRecruiter = async (req, res) => {
  try {
    const userId = req.user.userId;
    const { id } = req.params;

    const sql = 'DELETE FROM recruiters WHERE id = ? AND user_id = ?';
    const [result] = await pool.query(sql, [id, userId]);

    if (result.affectedRows === 0) {
      return res.status(404).json({ error: 'Recruiter not found' });
    }

    res.json({ success: true });
  } catch (err) {
    console.error('Error deleting recruiter:', err);
    res.status(500).json({ error: err.message });
  }
};

const linkRecruiter = async (req, res) => {
  try {
    const userId = req.user.userId;
    const { outreach_id, recruiter_id } = req.body;

    if (!outreach_id || !recruiter_id) {
      return res.status(400).json({ error: 'outreach_id and recruiter_id are required' });
    }

    // Verify recruiter exists and belongs to user
    const recruiterSql = 'SELECT id, email, name FROM recruiters WHERE id = ? AND user_id = ?';
    const [recruiters] = await pool.query(recruiterSql, [recruiter_id, userId]);

    if (recruiters.length === 0) {
      return res.status(404).json({ error: 'Recruiter not found' });
    }

    const recruiter = recruiters[0];

    if (!recruiter.email) {
      return res.status(400).json({ error: 'Recruiter email is required to send outreach' });
    }

    // Get outreach details
    const outreachSql = `
      SELECT id, email_subject, email_body, job_description_id
      FROM outreach_history
      WHERE id = ? AND user_id = ?
    `;
    const [outreaches] = await pool.query(outreachSql, [outreach_id, userId]);

    if (outreaches.length === 0) {
      return res.status(404).json({ error: 'Outreach not found' });
    }

    const outreach = outreaches[0];

    // Get user's resume URL if available
    let resumeUrl = null;
    try {
      const [users] = await pool.query(
        'SELECT resume_path FROM users WHERE id = ?',
        [userId]
      );
      if (users.length > 0 && users[0].resume_path) {
        resumeUrl = users[0].resume_path;
        console.log(`📄 Found resume to attach`);
      }
    } catch (err) {
      console.warn(`⚠️ Could not fetch resume: ${err.message}`);
    }

    // Send email FIRST (before linking)
    console.log(`📧 Sending outreach to ${recruiter.email}...`);
    try {
      const emailResult = await sendEmail(userId, {
        to: recruiter.email,
        subject: outreach.email_subject,
        body: outreach.email_body,
        outreachId: outreach_id,
        recruiterId: recruiter_id,
        resumeUrl: resumeUrl,
      });
      console.log(`✅ Email sent successfully to ${recruiter.email}`);
    } catch (emailErr) {
      console.error('❌ Failed to send email:', emailErr.message);
      // Check if it's a Gmail not connected error
      if (emailErr.code === 'NOT_CONNECTED') {
        return res.status(400).json({
          error: 'Gmail not connected. Please connect your Gmail account first.',
          code: 'GMAIL_NOT_CONNECTED'
        });
      }
      throw emailErr;
    }

    // Link recruiter to outreach ONLY AFTER email succeeds
    const linkSql = `
      INSERT INTO outreach_recruiters (outreach_id, recruiter_id, user_id)
      VALUES (?, ?, ?)
      ON DUPLICATE KEY UPDATE user_id = user_id
    `;

    await pool.query(linkSql, [outreach_id, recruiter_id, userId]);

    res.json({
      success: true,
      message: `Outreach sent to ${recruiter.email}`
    });
  } catch (err) {
    console.error('Error linking recruiter:', err);
    res.status(500).json({ error: err.message });
  }
};

const unlinkRecruiter = async (req, res) => {
  try {
    const userId = req.user.userId;
    const { outreach_id, recruiter_id } = req.body;

    if (!outreach_id || !recruiter_id) {
      return res.status(400).json({ error: 'outreach_id and recruiter_id are required' });
    }

    const sql = `
      DELETE FROM outreach_recruiters
      WHERE outreach_id = ? AND recruiter_id = ? AND user_id = ?
    `;

    const [result] = await pool.query(sql, [outreach_id, recruiter_id, userId]);

    if (result.affectedRows === 0) {
      return res.status(404).json({ error: 'Link not found' });
    }

    res.json({ success: true });
  } catch (err) {
    console.error('Error unlinking recruiter:', err);
    res.status(500).json({ error: err.message });
  }
};

const getRecruiterHistory = async (req, res) => {
  try {
    const userId = req.user.userId;
    const { recruiterId, outreachId } = req.params;

    const sql = `
      SELECT 
        gm.id,
        gm.direction,
        gm.body,
        gm.subject,
        gm.sent_at,
        COALESCE(ov.version_number, 0) as version_number,
        CASE WHEN gm.outreach_version_id IS NOT NULL THEN 'version_sent' ELSE 'message' END as type
      FROM gmail_threads gt
      JOIN gmail_messages gm ON gt.id = gm.gmail_thread_id
      LEFT JOIN outreach_versions ov ON gm.outreach_version_id = ov.id
      WHERE gt.outreach_id = ? AND gt.recruiter_id = ? AND gt.user_id = ?
      ORDER BY gm.sent_at ASC
    `;

    const [messages] = await pool.query(sql, [outreachId, recruiterId, userId]);

    res.json({
      success: true,
      data: messages
    });
  } catch (err) {
    console.error('Error fetching recruiter history:', err);
    res.status(500).json({ error: err.message });
  }
};

module.exports = {
  listRecruiters,
  createRecruiter,
  updateRecruiter,
  deleteRecruiter,
  linkRecruiter,
  unlinkRecruiter,
  getRecruiterHistory
};
