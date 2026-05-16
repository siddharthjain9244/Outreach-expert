const express = require('express');
const authMiddleware = require('../middleware/authMiddleware');
const uploadToS3 = require('../middleware/uploadToS3');
const {
  getProfile,
  getProfileStatus,
  updateProfile,
  reparseResume,
  uploadNewResume
} = require('../controllers/resumeProfileController');

const router = express.Router();

// Protected routes (require authentication)
router.get('/profile', authMiddleware, getProfile);
router.get('/profile/status', authMiddleware, getProfileStatus);
router.put('/profile', authMiddleware, updateProfile);
router.post('/reparse', authMiddleware, reparseResume);
router.post('/upload-new', authMiddleware, uploadToS3.single('resume'), uploadNewResume);

module.exports = router;
