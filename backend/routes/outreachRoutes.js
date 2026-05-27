const express = require('express');
const { generateOutreach, getOutreachHistory, getOutreachDetail, deleteOutreach, updateOutreach, getVersions, restoreVersion, regenerateOutreach, getOutreachEvents } = require('../controllers/outreachController');
const authMiddleware = require('../middleware/authMiddleware');

const router = express.Router();

router.post('/generate', authMiddleware, generateOutreach);
router.post('/regenerate/:id', authMiddleware, regenerateOutreach);
router.get('/history', authMiddleware, getOutreachHistory);
router.get('/history/:id', authMiddleware, getOutreachDetail);
router.delete('/history/:id', authMiddleware, deleteOutreach);
router.put('/history/:id', authMiddleware, updateOutreach);
router.get('/history/:id/versions', authMiddleware, getVersions);
router.post('/history/:id/restore/:versionId', authMiddleware, restoreVersion);
router.get('/history/:id/events', authMiddleware, getOutreachEvents);

module.exports = router;
