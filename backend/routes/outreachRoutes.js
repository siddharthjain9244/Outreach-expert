const express = require('express');
const { generateOutreach, getOutreachHistory, getOutreachDetail, deleteOutreach } = require('../controllers/outreachController');
const authMiddleware = require('../middleware/authMiddleware');

const router = express.Router();

router.post('/generate', authMiddleware, generateOutreach);
router.get('/history', authMiddleware, getOutreachHistory);
router.get('/history/:id', authMiddleware, getOutreachDetail);
router.delete('/history/:id', authMiddleware, deleteOutreach);

module.exports = router;
