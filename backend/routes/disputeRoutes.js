const express = require('express');
const router = express.Router();
const {
  raiseDispute,
  getDisputes,
  getDisputeForOrder,
  resolveDispute
} = require('../controllers/disputeController');
const { verifyToken, requireRole } = require('../middleware/authMiddleware');

router.post('/', verifyToken, raiseDispute);
router.get('/', verifyToken, requireRole(['admin']), getDisputes);
router.get('/order/:orderId', verifyToken, getDisputeForOrder);
router.patch('/:id/resolve', verifyToken, requireRole(['admin']), resolveDispute);

module.exports = router;
