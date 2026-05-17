const pool = require('../config/db');
const { refreshToken } = require('./gmailService');

// Batch refresh tokens expiring within 15 minutes
async function refreshExpiringTokens() {
  try {
    const [expiringIntegrations] = await pool.query(
      `SELECT user_id FROM gmail_integrations
       WHERE is_active = TRUE
       AND access_token_expires_at IS NOT NULL
       AND access_token_expires_at < DATE_ADD(NOW(), INTERVAL 15 MINUTE)`
    );

    if (expiringIntegrations.length === 0) {
      console.log('[TokenRefresh] No tokens expiring soon');
      return;
    }

    console.log(`[TokenRefresh] Found ${expiringIntegrations.length} tokens expiring soon`);

    let refreshed = 0;
    let failed = 0;

    for (const row of expiringIntegrations) {
      try {
        await refreshToken(row.user_id);
        refreshed++;
      } catch (err) {
        console.error(`[TokenRefresh] Failed to refresh user ${row.user_id}:`, err.message);
        failed++;
        // Continue with next user — one failure should not block others
      }
    }

    console.log(`[TokenRefresh] Complete: ${refreshed} refreshed, ${failed} failed`);
  } catch (err) {
    console.error('[TokenRefresh] Unexpected error in refreshExpiringTokens:', err.message);
  }
}

module.exports = { refreshExpiringTokens };
