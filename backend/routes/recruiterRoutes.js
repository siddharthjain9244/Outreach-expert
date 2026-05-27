const express = require('express');
const router = express.Router();
const authMiddleware = require('../middleware/authMiddleware');
const recruiterController = require('../controllers/recruiterController');

router.get('/', authMiddleware, recruiterController.listRecruiters);
router.post('/', authMiddleware, recruiterController.createRecruiter);
router.post('/link', authMiddleware, recruiterController.linkRecruiter);
router.delete('/unlink', authMiddleware, recruiterController.unlinkRecruiter);
router.get('/:recruiterId/outreach/:outreachId/history', authMiddleware, recruiterController.getRecruiterHistory);
router.put('/:id', authMiddleware, recruiterController.updateRecruiter);
router.delete('/:id', authMiddleware, recruiterController.deleteRecruiter);

module.exports = router;
