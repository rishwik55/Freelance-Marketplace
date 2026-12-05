const express = require('express');
const router = express.Router();
const {
  fundPayment,
  getPayment
} = require('../controllers/paymentController');
const { verifyToken, requireRole } = require('../middleware/authMiddleware');

// Fund payment (Client only)
router.post('/:orderId/fund', verifyToken, requireRole(['client']), fundPayment);

// Get payment for order
router.get('/:orderId', verifyToken, getPayment);

module.exports = router;
