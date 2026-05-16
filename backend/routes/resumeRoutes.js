const express = require('express');
const authMiddleware = require('../middleware/authMiddleware');
const uploadToS3 = require('../middleware/uploadToS3');
const {
  uploadUserResume,
  getMyResume,
  deleteUserResume,
  viewUserResume
} = require('../controllers/resumeController');
const {
  getProfile,
  getProfileStatus,
  updateProfile,
  reparseResume,
  uploadNewResume
} = require('../controllers/resumeProfileController');

const router = express.Router();

// Resume upload/download endpoints
router.post('/upload', authMiddleware, uploadToS3.single('resume'), uploadUserResume);
router.get('/my-resume', authMiddleware, getMyResume);
router.delete('/delete', authMiddleware, deleteUserResume);
router.get('/view/:userId', viewUserResume);

// Resume profile endpoints (parsing and management)
// NOTE: /profile/status must come before /profile since Express matches in order
router.get('/profile/status', authMiddleware, getProfileStatus);
router.get('/profile', authMiddleware, getProfile);
router.put('/profile', authMiddleware, updateProfile);
router.post('/reparse', authMiddleware, reparseResume);
router.post('/upload-new', authMiddleware, uploadToS3.single('resume'), uploadNewResume);

module.exports = router;
