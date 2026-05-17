const express = require('express');
const authMiddleware = require('../middleware/authMiddleware');
const {
  saveConfig,
  getGmailAuthUrl,
  getStatus,
  send,
  deleteIntegration,
} = require('../controllers/gmailController');

const router = express.Router();

// All routes are protected with authMiddleware
router.post('/save-config', authMiddleware, saveConfig);
router.get('/auth-url', authMiddleware, getGmailAuthUrl);
router.get('/status', authMiddleware, getStatus);
router.post('/send', authMiddleware, send);
router.post('/delete', authMiddleware, deleteIntegration);

module.exports = router;
