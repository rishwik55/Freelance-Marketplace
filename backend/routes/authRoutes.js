const express = require('express');
const router = express.Router();
const { register, login, getMe, refresh, logout } = require('../controllers/authController');
const { verifyToken } = require('../middleware/authMiddleware');

// Public routes
router.post('/register', register);
router.post('/login', login);
router.post('/refresh', refresh);
router.post('/logout', logout);

// Protected routes
router.get('/me', verifyToken, getMe);

module.exports = router;
