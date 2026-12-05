const express = require('express');
const router = express.Router();
const { verifyToken } = require('../middleware/authMiddleware');
const {
  createReview,
  getOrderReviews,
  getUserReviews,
  getGigReviews
} = require('../controllers/reviewController');

// All review routes require authentication
router.use(verifyToken);

router.post('/', createReview);
router.get('/order/:orderId', getOrderReviews);
router.get('/user/:userId', getUserReviews);
router.get('/gig/:gigId', getGigReviews);

module.exports = router;
