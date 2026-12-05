const express = require('express');
const router = express.Router();
const {
  createOrder,
  getMyOrders,
  getOrderById,
  startOrder,
  submitWork,
  getSubmission,
  approveWork,
  requestRevision
} = require('../controllers/orderController');
const { verifyToken, requireRole } = require('../middleware/authMiddleware');

// Get my orders (must be before :id to prevent matching 'my' as an ID)
router.get('/my', verifyToken, getMyOrders);

// Get work submission
router.get('/:orderId/submission', verifyToken, getSubmission);

// Get order by ID
router.get('/:id', verifyToken, getOrderById);

// Create order (Client only)
router.post('/', verifyToken, requireRole(['client']), createOrder);

// Start work on order (Freelancer only)
router.patch('/:id/start', verifyToken, requireRole(['freelancer']), startOrder);

// Submit work (Freelancer only)
router.post('/:orderId/submit', verifyToken, requireRole(['freelancer']), submitWork);

// Approve work (Client only)
router.patch('/:orderId/approve', verifyToken, requireRole(['client']), approveWork);

// Request revision (Client only)
router.patch('/:orderId/request-revision', verifyToken, requireRole(['client']), requestRevision);

module.exports = router;
