const pool = require('../config/db');
const { encrypt } = require('../services/encryptionService');
const { getAuthUrl, exchangeCodeForTokens, sendEmail } = require('../services/gmailService');

// POST /api/gmail/save-config
// Save user's Google OAuth credentials
const saveConfig = async (req, res) => {
  try {
    const userId = req.user.userId;
    const { clientId, clientSecret } = req.body;

    // Validate
    if (!clientId || !clientSecret) {
      return res.status(400).json({ error: 'clientId and clientSecret are required' });
    }

    console.log(`💾 Saving Gmail config for user ${userId}...`);

    // Encrypt secret
    const encryptedSecret = encrypt(clientSecret);

    // UPSERT: insert or update existing
    await pool.query(
      `INSERT INTO gmail_integrations
       (user_id, client_id, client_secret, is_active, updated_at)
       VALUES (?, ?, ?, FALSE, NOW())
       ON DUPLICATE KEY UPDATE
       client_id = VALUES(client_id),
       client_secret = VALUES(client_secret),
       updated_at = NOW()`,
      [userId, clientId, encryptedSecret]
    );

    console.log(`✅ Gmail config saved for user ${userId}`);
    res.json({ message: 'Credentials saved successfully' });
  } catch (err) {
    console.error('❌ Error saving config:', err.message);
    res.status(500).json({ error: err.message });
  }
};

// GET /api/gmail/auth-url
// Generate and return Google OAuth URL
const getGmailAuthUrl = async (req, res) => {
  try {
    const userId = req.user.userId;
    console.log(`🔗 Generating auth URL for user ${userId}...`);

    const authUrl = await getAuthUrl(userId);
    res.json({ authUrl });
  } catch (err) {
    console.error('❌ Error generating auth URL:', err.message);
    res.status(400).json({ error: err.message });
  }
};

// GET /api/gmail/status
// Get Gmail connection status (safe to expose to frontend)
const getStatus = async (req, res) => {
  try {
    const userId = req.user.userId;

    const [integrations] = await pool.query(
      `SELECT is_active, gmail_email, access_token_expires_at, refresh_token_expires_at, client_id
       FROM gmail_integrations
       WHERE user_id = ?`,
      [userId]
    );

    if (integrations.length === 0) {
      return res.json({
        connected: false,
        hasCredentials: false,
      });
    }

    const integration = integrations[0];

    if (!integration.is_active || !integration.gmail_email) {
      return res.json({
        connected: false,
        hasCredentials: !!integration.client_id,
      });
    }

    res.json({
      connected: true,
      gmailEmail: integration.gmail_email,
      accessTokenExpiresAt: integration.access_token_expires_at,
      refreshTokenExpiresAt: integration.refresh_token_expires_at,
      hasCredentials: true,
    });
  } catch (err) {
    console.error('❌ Error getting status:', err.message);
    res.status(500).json({ error: err.message });
  }
};

// POST /api/gmail/send
// Send email via Gmail with optional resume attachment
const send = async (req, res) => {
  try {
    const userId = req.user.userId;
    const { to, subject, body, outreachId } = req.body;

    // Validate
    if (!to || !subject || !body) {
      return res.status(400).json({ error: 'to, subject, and body are required' });
    }

    console.log(`📧 Sending email for user ${userId} to ${to}...`);

    // Fetch user's resume URL if available
    let resumeUrl = null;
    try {
      const [users] = await pool.query(
        'SELECT resume_path FROM users WHERE id = ?',
        [userId]
      );
      if (users.length > 0 && users[0].resume_path) {
        const resumePath = users[0].resume_path;
        console.log(`📄 Found resume path: ${resumePath.substring(0, 50)}...`);

        // If it's an S3 URL, get a signed URL
        if (resumePath && resumePath.includes('amazonaws')) {
          try {
            const { getResumeUrl } = require('../services/s3Service');
            const s3Key = decodeURIComponent(resumePath.split('.amazonaws.com/')[1]);
            console.log(`🔑 S3 Key: ${s3Key}`);
            resumeUrl = await getResumeUrl(s3Key, 3600);
            console.log(`✅ Generated signed resume URL for attachment`);
          } catch (err) {
            console.error(`❌ Failed to generate signed URL: ${err.message}`);
            // Fall back to original URL
            resumeUrl = resumePath;
          }
        } else {
          resumeUrl = resumePath;
        }
      }
    } catch (err) {
      console.error(`❌ Failed to fetch resume: ${err.message}`);
    }

    const result = await sendEmail(userId, { to, subject, body, outreachId, resumeUrl });

    // Record 'sent' event if outreachId provided
    if (outreachId) {
      try {
        await pool.query(
          `INSERT INTO outreach_events (outreach_id, user_id, event_type, metadata)
           VALUES (?, ?, 'sent', ?)`,
          [outreachId, userId, JSON.stringify({ recipient_email: to, gmail_thread_id: result.threadId })]
        );
        console.log(`✅ Event tracked: sent email to ${to}`);
      } catch (err) {
        console.error(`❌ Failed to record sent event: ${err.message}`);
        // Don't fail the whole request if event tracking fails
      }
    }

    res.json({
      success: true,
      messageId: result.messageId,
      threadId: result.threadId,
      from: result.from,
      to: result.to,
      hasResume: result.hasResume,
    });
  } catch (err) {
    console.error('❌ Error sending email:', err.message);
    res.status(500).json({ error: err.message });
  }
};

// POST /api/gmail/delete
// Delete Gmail integration (revoke tokens and remove from DB)
const deleteIntegration = async (req, res) => {
  try {
    const userId = req.user.userId;

    console.log(`🗑️ Deleting Gmail integration for user ${userId}...`);

    // Get the integration to revoke tokens
    const [integrations] = await pool.query(
      `SELECT access_token, refresh_token FROM gmail_integrations WHERE user_id = ?`,
      [userId]
    );

    // Optionally revoke tokens with Google (best effort)
    if (integrations.length > 0) {
      const { decrypt } = require('../services/encryptionService');
      try {
        const integration = integrations[0];
        if (integration.refresh_token) {
          const decryptedRefreshToken = decrypt(integration.refresh_token);
          // Revoke refresh token (best effort, don't fail if this fails)
          await fetch('https://oauth2.googleapis.com/revoke', {
            method: 'POST',
            headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
            body: `token=${decryptedRefreshToken}`,
          }).catch(err => console.log('Token revocation attempt made (non-critical)'));
        }
      } catch (err) {
        console.log('Could not revoke tokens with Google (non-critical):', err.message);
      }
    }

    // Delete from database
    await pool.query(
      `DELETE FROM gmail_integrations WHERE user_id = ?`,
      [userId]
    );

    console.log(`✅ Gmail integration deleted for user ${userId}`);
    res.json({ message: 'Gmail integration deleted successfully' });
  } catch (err) {
    console.error('❌ Error deleting integration:', err.message);
    res.status(500).json({ error: err.message });
  }
};

// GET /auth/google/callback
// Public endpoint — handle OAuth callback from Google
const googleCallback = async (req, res) => {
  try {
    const { code, state, error } = req.query;

    if (error) {
      console.log(`❌ Google OAuth error: ${error}`);
      const frontendUrl = process.env.FRONTEND_URL || 'http://localhost:3000';
      return res.redirect(
        `${frontendUrl}/dashboard/gmail?error=${encodeURIComponent(error)}`
      );
    }

    if (!code || !state) {
      console.log('❌ Missing code or state in callback');
      const frontendUrl = process.env.FRONTEND_URL || 'http://localhost:3000';
      return res.redirect(
        `${frontendUrl}/dashboard/gmail?error=${encodeURIComponent('Missing authorization code')}`
      );
    }

    console.log('🔄 Processing OAuth callback...');
    await exchangeCodeForTokens(code, state);

    const frontendUrl = process.env.FRONTEND_URL || 'http://localhost:3000';
    console.log(`✅ OAuth callback successful, redirecting to success page`);
    res.redirect(`${frontendUrl}/dashboard/gmail/success`);
  } catch (err) {
    console.error('❌ Error in OAuth callback:', err.message);
    const frontendUrl = process.env.FRONTEND_URL || 'http://localhost:3000';
    res.redirect(
      `${frontendUrl}/dashboard/gmail?error=${encodeURIComponent(err.message)}`
    );
  }
};

module.exports = {
  saveConfig,
  getGmailAuthUrl,
  getStatus,
  send,
  deleteIntegration,
  googleCallback,
};
