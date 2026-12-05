const express = require('express');
const router = express.Router();
const { verifyToken, requireRole } = require('../middleware/authMiddleware');

// Client-only test endpoint
router.get('/client', verifyToken, requireRole(['client']), (req, res) => {
  res.status(200).json({
    status: 'success',
    message: 'Access granted: Welcome Client!',
    user: req.user
  });
});

// Freelancer-only test endpoint
router.get('/freelancer', verifyToken, requireRole(['freelancer']), (req, res) => {
  res.status(200).json({
    status: 'success',
    message: 'Access granted: Welcome Freelancer!',
    user: req.user
  });
});

// Admin-only test endpoint
router.get('/admin', verifyToken, requireRole(['admin']), (req, res) => {
  res.status(200).json({
    status: 'success',
    message: 'Access granted: Welcome Admin!',
    user: req.user
  });
});

module.exports = router;
