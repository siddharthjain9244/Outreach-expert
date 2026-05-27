const pool = require('../config/db');

const getCompanies = async (req, res) => {
  try {
    const userId = req.user.userId;

    const sql = `
      SELECT DISTINCT
        c.id,
        c.name,
        (SELECT COUNT(DISTINCT jd.id) FROM job_descriptions jd WHERE jd.company_id = c.id) AS job_count,
        (SELECT COUNT(DISTINCT r.id) FROM recruiters r WHERE r.company_id = c.id AND r.user_id = ?) AS recruiter_count,
        (SELECT COUNT(DISTINCT oh.id) FROM outreach_history oh WHERE oh.company_id = c.id AND oh.user_id = ? AND oh.status = 'active') AS outreach_count,
        (SELECT MAX(oh.updated_at) FROM outreach_history oh WHERE oh.company_id = c.id AND oh.user_id = ? AND oh.status = 'active') AS last_activity
      FROM companies c
      WHERE EXISTS (
        SELECT 1 FROM outreach_history oh
        WHERE oh.company_id = c.id AND oh.user_id = ? AND oh.status = 'active'
      )
      ORDER BY last_activity DESC, c.name ASC
    `;

    const [companies] = await pool.query(sql, [userId, userId, userId, userId]);

    res.json({
      success: true,
      data: companies
    });
  } catch (err) {
    console.error('Error fetching companies:', err);
    res.status(500).json({ error: err.message });
  }
};

const getCompany = async (req, res) => {
  try {
    const { id } = req.params;
    const userId = req.user.userId;

    const sql = `
      SELECT c.id, c.name
      FROM companies c
      WHERE c.id = ? AND EXISTS (
        SELECT 1 FROM outreach_history oh
        WHERE oh.company_id = c.id AND oh.user_id = ? AND oh.status = 'active'
      )
    `;

    const [companies] = await pool.query(sql, [id, userId]);

    if (companies.length === 0) {
      return res.status(404).json({ error: 'Company not found' });
    }

    res.json({
      success: true,
      data: companies[0]
    });
  } catch (err) {
    console.error('Error fetching company:', err);
    res.status(500).json({ error: err.message });
  }
};

const getCompanyJobs = async (req, res) => {
  try {
    const { id: companyId } = req.params;
    const userId = req.user.userId;

    const sql = `
      SELECT
        jd.id,
        jd.position,
        jd.location,
        jd.job_url,
        COUNT(DISTINCT ort.recruiter_id) AS recruiter_count,
        COUNT(DISTINCT oh.id) AS outreach_count,
        MAX(oh.updated_at) AS last_activity
      FROM job_descriptions jd
      JOIN outreach_history oh ON oh.job_description_id = jd.id
        AND oh.user_id = ? AND oh.status = 'active'
      LEFT JOIN outreach_recruiters ort ON ort.outreach_id = oh.id
        AND ort.user_id = ?
      WHERE jd.company_id = ?
      GROUP BY jd.id, jd.position, jd.location, jd.job_url
      ORDER BY last_activity DESC, jd.position ASC
    `;

    const [jobs] = await pool.query(sql, [userId, userId, companyId]);

    res.json({
      success: true,
      data: jobs
    });
  } catch (err) {
    console.error('Error fetching company jobs:', err);
    res.status(500).json({ error: err.message });
  }
};

const getJobWorkspace = async (req, res) => {
  try {
    const { id: companyId, jobId } = req.params;
    const userId = req.user.userId;

    const jobSql = `
      SELECT
        jd.id,
        jd.position,
        jd.location,
        jd.job_url,
        jd.refined_description,
        jd.raw_description,
        c.name as company_name
      FROM job_descriptions jd
      JOIN companies c ON c.id = jd.company_id
      WHERE jd.id = ? AND jd.company_id = ?
    `;
    const [jobs] = await pool.query(jobSql, [jobId, companyId]);

    if (jobs.length === 0) {
      return res.status(404).json({ error: 'Job not found' });
    }

    const job = jobs[0];

    const outreachSql = `
      SELECT
        oh.id,
        oh.email_subject,
        oh.email_body,
        oh.created_at,
        oh.updated_at,
        oh.target_role,
        oh.status
      FROM outreach_history oh
      WHERE oh.job_description_id = ? AND oh.user_id = ? AND oh.status = 'active'
      ORDER BY oh.created_at DESC
    `;
    const [outreaches] = await pool.query(outreachSql, [jobId, userId]);

    const recruiterSql = `
      SELECT
        r.id,
        r.name,
        r.email,
        r.title,
        r.linkedin_url,
        r.notes,
        (
          SELECT MAX(gm.sent_at)
          FROM gmail_threads gt
          JOIN gmail_messages gm ON gt.id = gm.gmail_thread_id
          WHERE gt.recruiter_id = r.id
        ) as last_contacted,
        CASE
          WHEN EXISTS (
            SELECT 1 FROM outreach_recruiters ort
            JOIN outreach_history oh ON ort.outreach_id = oh.id
            WHERE ort.recruiter_id = r.id AND oh.job_description_id = ? AND oh.user_id = ?
          ) THEN 1
          ELSE 0
        END as linked_to_this_job
      FROM recruiters r
      WHERE r.company_id = ? AND r.user_id = ?
      ORDER BY linked_to_this_job DESC, r.name ASC
    `;
    const [recruiters] = await pool.query(recruiterSql, [jobId, userId, companyId, userId]);

    const eventSql = `
      SELECT
        oe.id,
        oe.outreach_id,
        oe.event_type,
        oe.metadata,
        oe.created_at
      FROM outreach_events oe
      JOIN outreach_history oh ON oh.id = oe.outreach_id
      WHERE oh.job_description_id = ? AND oh.user_id = ?
      ORDER BY oe.created_at ASC
    `;
    const [events] = await pool.query(eventSql, [jobId, userId]);

    res.json({
      success: true,
      data: {
        job,
        outreaches,
        recruiters,
        events
      }
    });
  } catch (err) {
    console.error('Error fetching job workspace:', err);
    res.status(500).json({ error: err.message });
  }
};

module.exports = {
  getCompanies,
  getCompany,
  getCompanyJobs,
  getJobWorkspace
};
