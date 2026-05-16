const express = require('express');
const { signup, login, getMe, completeOnboarding } = require('../controllers/authController');
const authMiddleware = require('../middleware/authMiddleware');
const uploadToS3 = require('../middleware/uploadToS3');

const router = express.Router();

router.post('/signup', uploadToS3.single('resume'), signup);
router.post('/login', login);
router.get('/me', authMiddleware, getMe);
router.post('/complete-onboarding', authMiddleware, completeOnboarding);

module.exports = router;
