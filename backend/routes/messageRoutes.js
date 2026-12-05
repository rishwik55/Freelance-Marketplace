const express = require('express');
const router = express.Router();
const {
  sendMessage,
  getOrderMessages,
  getUserConversations
} = require('../controllers/messageController');
const { verifyToken } = require('../middleware/authMiddleware');

router.post('/', verifyToken, sendMessage);
router.get('/conversations', verifyToken, getUserConversations);
router.get('/order/:orderId', verifyToken, getOrderMessages);

module.exports = router;
