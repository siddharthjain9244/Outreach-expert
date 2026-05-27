const axios = require('axios');
const jwt = require('jsonwebtoken');
const pool = require('../config/db');
const https = require('https');
const { encrypt, decrypt } = require('./encryptionService');

const GOOGLE_TOKEN_URL = 'https://oauth2.googleapis.com/token';
const GOOGLE_USERINFO_URL = 'https://www.googleapis.com/oauth2/v3/userinfo';
const GMAIL_SEND_URL = 'https://gmail.googleapis.com/gmail/v1/users/me/messages/send';
const SCOPES = 'https://www.googleapis.com/auth/gmail.compose https://www.googleapis.com/auth/gmail.modify https://www.googleapis.com/auth/userinfo.email';

// Generate Google OAuth URL with signed state
async function getAuthUrl(userId) {
  try {
    const [integrations] = await pool.query(
      'SELECT client_id FROM gmail_integrations WHERE user_id = ? AND client_id IS NOT NULL',
      [userId]
    );

    if (integrations.length === 0) {
      throw new Error('No Gmail credentials saved. Please complete step 5 first.');
    }

    const clientId = integrations[0].client_id;
    const redirectUri = process.env.GOOGLE_REDIRECT_URI || 'http://localhost:5000/auth/google/callback';

    // Create signed state token (10 min expiry)
    const state = jwt.sign({ userId }, process.env.JWT_SECRET, { expiresIn: '10m' });

    const params = new URLSearchParams({
      client_id: clientId,
      redirect_uri: redirectUri,
      response_type: 'code',
      scope: SCOPES,
      access_type: 'offline',
      prompt: 'consent', // Force refresh token on every authorization
      state: state,
    });

    const authUrl = `https://accounts.google.com/o/oauth2/v2/auth?${params.toString()}`;
    return authUrl;
  } catch (err) {
    console.error('❌ Error generating auth URL:', err.message);
    throw err;
  }
}

// Exchange authorization code for tokens
async function exchangeCodeForTokens(code, state) {
  try {
    // Verify state JWT
    let userId;
    try {
      const decoded = jwt.verify(state, process.env.JWT_SECRET);
      userId = decoded.userId;
    } catch (err) {
      throw new Error('Invalid or expired state. Please try again.');
    }

    // Get client credentials from DB
    const [integrations] = await pool.query(
      'SELECT client_id, client_secret FROM gmail_integrations WHERE user_id = ?',
      [userId]
    );

    if (integrations.length === 0) {
      throw new Error('No credentials found for this user.');
    }

    const clientId = integrations[0].client_id;
    const clientSecret = decrypt(integrations[0].client_secret);
    const redirectUri = process.env.GOOGLE_REDIRECT_URI || 'http://localhost:5000/auth/google/callback';

    // Exchange code for tokens
    console.log('🔄 Exchanging authorization code for tokens...');
    const tokenResponse = await axios.post(GOOGLE_TOKEN_URL, {
      code,
      client_id: clientId,
      client_secret: clientSecret,
      redirect_uri: redirectUri,
      grant_type: 'authorization_code',
    });

    const { access_token, refresh_token, expires_in, scope, token_type,refresh_token_expires_in } = tokenResponse.data;

    // Get user email from Google
    console.log('📧 Fetching Gmail user info...');
    const userInfoResponse = await axios.get(GOOGLE_USERINFO_URL, {
      headers: { Authorization: `Bearer ${access_token}` },
    });
    const gmailEmail = userInfoResponse.data.email;

    // Calculate expiry times
    const accessTokenExpiresAt = new Date(Date.now() + expires_in * 1000);
    const refreshTokenExpiresAt = new Date(Date.now() + refresh_token_expires_in * 1000); // 6 months

    // Store encrypted tokens in DB (UPSERT)
    console.log('💾 Storing tokens in database...');
    await pool.query(
      `INSERT INTO gmail_integrations
       (user_id, client_id, client_secret, access_token, refresh_token,
        access_token_expires_at, refresh_token_expires_at, scope, token_type, gmail_email, is_active, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, TRUE, NOW())
       ON DUPLICATE KEY UPDATE
       access_token = VALUES(access_token),
       refresh_token = VALUES(refresh_token),
       access_token_expires_at = VALUES(access_token_expires_at),
       refresh_token_expires_at = VALUES(refresh_token_expires_at),
       scope = VALUES(scope),
       token_type = VALUES(token_type),
       gmail_email = VALUES(gmail_email),
       is_active = TRUE,
       updated_at = NOW()`,
      [
        userId,
        clientId,
        integrations[0].client_secret, // Keep existing encrypted secret
        encrypt(access_token),
        encrypt(refresh_token),
        accessTokenExpiresAt,
        refreshTokenExpiresAt,
        scope,
        token_type,
        gmailEmail,
      ]
    );

    console.log(`✅ Gmail OAuth successful for ${gmailEmail}`);
    return { gmailEmail };
  } catch (err) {
    console.error('❌ Error exchanging code for tokens:', err.message);
    throw err;
  }
}

// Get active Gmail integration for user (decrypt tokens)
async function getActiveIntegration(userId) {
  try {
    const [integrations] = await pool.query(
      `SELECT id, client_id, client_secret, access_token, refresh_token,
              access_token_expires_at, refresh_token_expires_at, gmail_email, token_type
       FROM gmail_integrations
       WHERE user_id = ? AND is_active = TRUE`,
      [userId]
    );

    if (integrations.length === 0) {
      const err = new Error('Gmail not connected for this user.');
      err.code = 'NOT_CONNECTED';
      throw err;
    }

    const integration = integrations[0];
    return {
      id: integration.id,
      userId,
      clientId: integration.client_id,
      clientSecret: decrypt(integration.client_secret),
      accessToken: decrypt(integration.access_token),
      refreshToken: decrypt(integration.refresh_token),
      accessTokenExpiresAt: integration.access_token_expires_at,
      refreshTokenExpiresAt: integration.refresh_token_expires_at,
      gmailEmail: integration.gmail_email,
      tokenType: integration.token_type,
    };
  } catch (err) {
    console.error('❌ Error getting active integration:', err.message);
    throw err;
  }
}

// Refresh an expired access token
async function refreshToken(userId) {
  try {
    const integration = await getActiveIntegration(userId);

    if (!integration.refreshToken) {
      // Mark as inactive and throw
      await pool.query(
        'UPDATE gmail_integrations SET is_active = FALSE, updated_at = NOW() WHERE user_id = ?',
        [userId]
      );
      const err = new Error('Refresh token missing or expired. Please reconnect Gmail.');
      err.code = 'REFRESH_EXPIRED';
      throw err;
    }

    console.log(`🔄 Refreshing access token for user ${userId}...`);
    const tokenResponse = await axios.post(GOOGLE_TOKEN_URL, {
      client_id: integration.clientId,
      client_secret: integration.clientSecret,
      refresh_token: integration.refreshToken,
      grant_type: 'refresh_token',
    });

    const { access_token, expires_in } = tokenResponse.data;
    const newAccessTokenExpiresAt = new Date(Date.now() + expires_in * 1000);

    // Update DB with new access token
    console.log(`✅ Access token refreshed for user ${userId}`);
    await pool.query(
      `UPDATE gmail_integrations
       SET access_token = ?, access_token_expires_at = ?, updated_at = NOW()
       WHERE user_id = ?`,
      [encrypt(access_token), newAccessTokenExpiresAt, userId]
    );

    return access_token; // Return raw token for immediate use
  } catch (err) {
    if (err.response?.data?.error === 'invalid_grant') {
      console.log(`❌ Refresh token revoked for user ${userId} — marking as inactive`);
      await pool.query(
        'UPDATE gmail_integrations SET is_active = FALSE, updated_at = NOW() WHERE user_id = ?',
        [userId]
      );
      const error = new Error('Refresh token expired or revoked. Please reconnect Gmail.');
      error.code = 'REFRESH_EXPIRED';
      throw error;
    }
    console.error('❌ Error refreshing token:', err.message);
    throw err;
  }
}

// Send email via Gmail API
async function sendEmail(userId, { to, subject, body, outreachId, recruiterId, resumeUrl }) {
  try {
    let integration = await getActiveIntegration(userId);

    // Check if access token is expiring soon (< 2 minutes), refresh if needed
    const now = new Date();
    const expiresAt = new Date(integration.accessTokenExpiresAt);
    const timeUntilExpiry = expiresAt - now;

    if (timeUntilExpiry < 2 * 60 * 1000) {
      console.log(`⚠️ Access token expiring soon, refreshing...`);
      integration.accessToken = await refreshToken(userId);
    }

    // Build email with optional attachment
    let encodedMessage;

    if (resumeUrl) {
      console.log(`📎 Fetching resume for attachment: ${resumeUrl.substring(0, 50)}...`);
      try {
        // Extract S3 key from resume URL (remove query string if present)
        let s3Key = null;
        if (resumeUrl.includes('amazonaws')) {
          // Split by ? to remove query parameters, then extract key
          const urlWithoutQuery = resumeUrl.split('?')[0];
          s3Key = decodeURIComponent(urlWithoutQuery.split('.amazonaws.com/')[1]);
          console.log(`🔑 Extracted S3 Key: ${s3Key}`);
        }

        if (!s3Key) {
          throw new Error('Invalid S3 URL format - could not extract S3 key');
        }

        // Generate fresh signed URL and download using axios
        const { getResumeUrl } = require('./s3Service');
        const signedUrl = await getResumeUrl(s3Key, 3600);
        console.log(`✅ Generated signed URL for download`);

        // Download resume using signed URL (valid for 1 hour)
        const resumeResponse = await axios.get(signedUrl, {
          responseType: 'arraybuffer',
          timeout: 30000
        });

        const resumeBuffer = Buffer.from(resumeResponse.data);
        console.log(`✅ Resume downloaded successfully (${resumeBuffer.length} bytes)`);
        const resumeBase64 = resumeBuffer.toString('base64');

        // Build multipart MIME message using array join (proven working format)
        const boundary = 'coldreach_boundary_pdf';

        const emailParts = [
          `To: ${to}`,
          `Subject: ${subject}`,
          'MIME-Version: 1.0',
          `Content-Type: multipart/mixed; boundary="${boundary}"`,
          '',
          `--${boundary}`,
          'Content-Type: text/plain; charset="UTF-8"',
          '',
          body,
          '',
          `--${boundary}`,
          'Content-Type: application/pdf; name="resume.pdf"',
          'Content-Disposition: attachment; filename="resume.pdf"',
          'Content-Transfer-Encoding: base64',
          '',
          resumeBase64,
          '',
          `--${boundary}--`
        ];

        const mimeMessage = emailParts.join('\r\n');

        // Encode as base64url (manually to match working script)
        const base64Encoded = Buffer.from(mimeMessage).toString('base64')
          .replace(/\+/g, '-')
          .replace(/\//g, '_')
          .replace(/=+$/, '');

        encodedMessage = base64Encoded;
        console.log(`✅ Resume attached to email (${resumeBuffer.length} bytes)`);
      } catch (err) {
        console.error(`❌ Failed to download resume from S3:`);
        console.error(`   Error Message: ${err.message}`);
        console.error(`   Resume URL: ${resumeUrl}`);
        console.error(`   Possible causes:`);
        console.error(`   - AWS credentials not configured (AWS_ACCESS_KEY_ID, AWS_SECRET_ACCESS_KEY)`);
        console.error(`   - S3 bucket name mismatch (AWS_S3_BUCKET)`);
        console.error(`   - Resume file no longer exists in S3`);
        console.error(`   - IAM permissions insufficient`);
        console.warn(`⚠️ Falling back to sending email without attachment.`);
        // Fall back to sending without attachment
        const message = `From: ${integration.gmailEmail}\r\nTo: ${to}\r\nSubject: ${subject}\r\n\r\n${body}`;
        encodedMessage = Buffer.from(message).toString('base64url');
      }
    } else {
      // Build simple text message (no attachment)
      const message = `From: ${integration.gmailEmail}\r\nTo: ${to}\r\nSubject: ${subject}\r\n\r\n${body}`;
      encodedMessage = Buffer.from(message).toString('base64url');
    }

    // Send via Gmail API
    console.log(`📧 Sending email via Gmail API...`);
    const response = await axios.post(
      GMAIL_SEND_URL,
      { raw: encodedMessage },
      {
        headers: {
          Authorization: `Bearer ${integration.accessToken}`,
          'Content-Type': 'application/json',
        },
      }
    );

    const { id: messageId, threadId } = response.data;

    // Store in gmail_threads and gmail_messages for tracking
    if (outreachId && recruiterId) {
      console.log(`💾 Recording send in gmail_threads...`);

      // Insert into gmail_threads
      const [threadResult] = await pool.query(
        `INSERT INTO gmail_threads (user_id, outreach_id, recruiter_id, gmail_thread_id)
         VALUES (?, ?, ?, ?)`,
        [userId, outreachId, recruiterId, threadId]
      );

      // Insert into gmail_messages
      await pool.query(
        `INSERT INTO gmail_messages (gmail_thread_id, gmail_message_id, direction, subject, body, sent_at)
         VALUES (?, ?, 'outgoing', ?, ?, NOW())`,
        [threadResult.insertId, messageId, subject, body]
      );

      // Create 'sent' event for timeline
      await pool.query(
        `INSERT INTO outreach_events (outreach_id, user_id, event_type, metadata, created_at)
         VALUES (?, ?, 'sent', ?, NOW())`,
        [outreachId, userId, JSON.stringify({ recipient_email: to, gmail_thread_id: threadId })]
      );
    }

    console.log(`✅ Email sent successfully from ${integration.gmailEmail} to ${to}${resumeUrl ? ' with resume attachment' : ''}`);
    return {
      messageId,
      threadId,
      from: integration.gmailEmail,
      to,
      hasResume: !!resumeUrl,
    };
  } catch (err) {
    console.error('❌ Error sending email:', err.response?.data?.error || err.message);
    throw err;
  }
}

module.exports = {
  getAuthUrl,
  exchangeCodeForTokens,
  getActiveIntegration,
  refreshToken,
  sendEmail,
};
