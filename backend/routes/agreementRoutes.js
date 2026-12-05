const express = require('express');
const router = express.Router();
const {
  getAgreementByProject,
  getAgreementById,
  getMyAgreements
} = require('../controllers/agreementController');
const { verifyToken } = require('../middleware/authMiddleware');

// /my must come before /:id to avoid matching "my" as an ObjectId
router.get('/my', verifyToken, getMyAgreements);
router.get('/project/:projectId', verifyToken, getAgreementByProject);
router.get('/:id', verifyToken, getAgreementById);

module.exports = router;
