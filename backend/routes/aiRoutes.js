const express = require('express');
const router = express.Router();
const { generateDescription } = require('../controllers/aiController');
const { verifyToken, requireRole } = require('../middleware/authMiddleware');

// Protected route: Client role required
router.post('/generate-job-description', verifyToken, requireRole(['client']), generateDescription);

module.exports = router;
