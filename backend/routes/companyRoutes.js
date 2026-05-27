const express = require('express');
const router = express.Router();
const authMiddleware = require('../middleware/authMiddleware');
const companyController = require('../controllers/companyController');

router.get('/', authMiddleware, companyController.getCompanies);
router.get('/:id', authMiddleware, companyController.getCompany);
router.get('/:id/jobs', authMiddleware, companyController.getCompanyJobs);
router.get('/:id/jobs/:jobId/workspace', authMiddleware, companyController.getJobWorkspace);

module.exports = router;
