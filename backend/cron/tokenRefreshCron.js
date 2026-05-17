const cron = require('node-cron');
const { refreshExpiringTokens } = require('../services/gmailTokenRefreshService');

function startTokenRefreshCron() {
  // Run every 10 minutes: '*/10 * * * *'
  cron.schedule('*/10 * * * *', async () => {
    console.log('[TokenRefreshCron] Running token refresh check...');
    try {
      await refreshExpiringTokens();
    } catch (err) {
      console.error('[TokenRefreshCron] Unexpected error:', err.message);
    }
  });

  console.log('[TokenRefreshCron] Started — will run every 10 minutes');
}

module.exports = { startTokenRefreshCron };
