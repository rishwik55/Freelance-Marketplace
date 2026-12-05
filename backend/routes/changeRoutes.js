const express = require('express');
const router = express.Router();
const {
  createChangeRequest,
  getChangeRequestsForOrder,
  respondToChangeRequest
} = require('../controllers/changeController');
const { verifyToken } = require('../middleware/authMiddleware');

router.post('/', verifyToken, createChangeRequest);
router.get('/order/:orderId', verifyToken, getChangeRequestsForOrder);
router.patch('/:id/respond', verifyToken, respondToChangeRequest);

module.exports = router;
