const mongoose = require('mongoose');
const Review = require('../models/Review');
const Order = require('../models/Order');
const User = require('../models/User');
const Gig = require('../models/Gig');
const createNotification = require('../utils/createNotification');

const isValidObjectId = (id) => /^[0-9a-fA-F]{24}$/.test(String(id));

/**
 * Helper to recalculate and persist rating & reviewCount aggregates
 * for a user and any gig listings they own.
 */
const updateRatingAggregates = async (revieweeId) => {
  const objectId = new mongoose.Types.ObjectId(revieweeId);
  const stats = await Review.aggregate([
    { $match: { reviewee: objectId } },
    {
      $group: {
        _id: '$reviewee',
        avgRating: { $avg: '$rating' },
        reviewCount: { $sum: 1 }
      }
    }
  ]);

  const avgRating = stats.length > 0 ? Math.round(stats[0].avgRating * 10) / 10 : 0;
  const count = stats.length > 0 ? stats[0].reviewCount : 0;

  // Atomically update user document
  await User.findByIdAndUpdate(revieweeId, {
    rating: avgRating,
    reviewCount: count
  });

  // Atomically sync all gig listings owned by this freelancer
  await Gig.updateMany(
    { freelancer: revieweeId },
    { rating: avgRating, reviewCount: count }
  );

  return { avgRating, reviewCount: count };
};

/**
 * POST /api/reviews
 * Submit a review for a completed order.
 */
const createReview = async (req, res) => {
  try {
    const { orderId, rating, comment } = req.body;

    // 1. Validate orderId
    if (!orderId || !isValidObjectId(orderId)) {
      return res.status(400).json({ message: 'Invalid or missing order ID.' });
    }

    // 2. Validate rating (integer 1-5)
    const numRating = Number(rating);
    if (!rating || !Number.isInteger(numRating) || numRating < 1 || numRating > 5) {
      return res.status(400).json({ message: 'Rating is required and must be an integer between 1 and 5.' });
    }

    // 3. Validate comment length
    if (!comment || typeof comment !== 'string' || comment.trim().length < 5) {
      return res.status(400).json({ message: 'Review comment is required and must be at least 5 characters long.' });
    }
    const trimmedComment = comment.trim();
    if (trimmedComment.length > 1000) {
      return res.status(400).json({ message: 'Review comment cannot exceed 1000 characters.' });
    }

    // 4. Find order
    const order = await Order.findById(orderId);
    if (!order) {
      return res.status(404).json({ message: 'Order not found.' });
    }

    // 5. Order eligibility: Must be completed
    if (order.status !== 'completed') {
      return res.status(400).json({
        message: `Cannot review an order that is not completed. Current order status: "${order.status}".`
      });
    }

    // 6. Security: Reviewer must be client or freelancer assigned to this order
    const userId = req.user._id.toString();
    const isClient = order.client.toString() === userId;
    const isFreelancer = order.freelancer.toString() === userId;

    if (!isClient && !isFreelancer) {
      return res.status(403).json({ message: 'Forbidden: You are not a participant in this order.' });
    }

    // 7. Determine reviewee (the other participant)
    const revieweeId = isClient ? order.freelancer : order.client;

    // 8. Prevent self-review
    if (userId === revieweeId.toString()) {
      return res.status(400).json({ message: 'You cannot submit a review for yourself.' });
    }

    // 9. Pre-check for duplicate review
    const existingReview = await Review.findOne({
      order: order._id,
      reviewer: req.user._id
    });
    if (existingReview) {
      return res.status(409).json({ message: 'You have already submitted a review for this order.' });
    }

    // 10. Persist review
    const review = new Review({
      order: order._id,
      reviewer: req.user._id,
      reviewee: revieweeId,
      rating: numRating,
      comment: trimmedComment
    });

    await review.save();

    // 11. Recalculate aggregates atomically
    await updateRatingAggregates(revieweeId);

    // 12. Notify reviewee
    await createNotification({
      recipient: revieweeId,
      type: 'review_received',
      message: `${req.user.name || 'A user'} gave you a ${numRating}-star review for Order #${order._id.toString().slice(-6)}.`,
      link: `/orders/${order._id}`
    });

    const populatedReview = await Review.findById(review._id)
      .populate('reviewer', 'name role')
      .populate('reviewee', 'name role');

    return res.status(201).json({
      status: 'success',
      message: 'Review submitted successfully.',
      review: populatedReview
    });
  } catch (error) {
    console.error('createReview Error:', error);
    if (error.code === 11000) {
      return res.status(409).json({ message: 'Duplicate review. You have already reviewed this order.' });
    }
    return res.status(500).json({ message: 'Server error while submitting review.' });
  }
};

/**
 * GET /api/reviews/order/:orderId
 * Retrieve reviews for a specific order.
 */
const getOrderReviews = async (req, res) => {
  try {
    const { orderId } = req.params;
    if (!orderId || !isValidObjectId(orderId)) {
      return res.status(400).json({ message: 'Invalid order ID format.' });
    }

    const order = await Order.findById(orderId);
    if (!order) {
      return res.status(404).json({ message: 'Order not found.' });
    }

    const currentUserId = req.user._id.toString();
    const isClient = order.client.toString() === currentUserId;
    const isFreelancer = order.freelancer.toString() === currentUserId;
    const isAdmin = req.user.role === 'admin';

    if (!isClient && !isFreelancer && !isAdmin) {
      return res.status(403).json({ message: 'Forbidden: You do not have access to this order\'s reviews.' });
    }

    const reviews = await Review.find({ order: order._id })
      .populate('reviewer', 'name role')
      .populate('reviewee', 'name role')
      .sort({ createdAt: -1 });

    const hasReviewed = reviews.some(r => r.reviewer?._id?.toString() === currentUserId || r.reviewer?.toString() === currentUserId);

    return res.status(200).json({
      status: 'success',
      reviews,
      count: reviews.length,
      hasReviewed
    });
  } catch (error) {
    console.error('getOrderReviews Error:', error);
    return res.status(500).json({ message: 'Server error while retrieving order reviews.' });
  }
};

/**
 * GET /api/reviews/user/:userId
 * Retrieve reviews for a specific user / freelancer.
 */
const getUserReviews = async (req, res) => {
  try {
    const { userId } = req.params;
    if (!userId || !isValidObjectId(userId)) {
      return res.status(400).json({ message: 'Invalid user ID format.' });
    }

    const targetUser = await User.findById(userId).select('name role rating reviewCount');
    if (!targetUser) {
      return res.status(404).json({ message: 'User not found.' });
    }

    const reviews = await Review.find({ reviewee: targetUser._id })
      .populate('reviewer', 'name role')
      .populate('order', 'title amount deliveryTime')
      .sort({ createdAt: -1 });

    return res.status(200).json({
      status: 'success',
      user: targetUser,
      reviews,
      count: reviews.length,
      rating: targetUser.rating || 0,
      reviewCount: targetUser.reviewCount || 0
    });
  } catch (error) {
    console.error('getUserReviews Error:', error);
    return res.status(500).json({ message: 'Server error while retrieving user reviews.' });
  }
};

/**
 * GET /api/reviews/gig/:gigId
 * Retrieve reviews for a gig listing (reviews received by the gig's freelancer).
 */
const getGigReviews = async (req, res) => {
  try {
    const { gigId } = req.params;
    if (!gigId || !isValidObjectId(gigId)) {
      return res.status(400).json({ message: 'Invalid gig ID format.' });
    }

    const gig = await Gig.findById(gigId).populate('freelancer', 'name role rating reviewCount');
    if (!gig) {
      return res.status(404).json({ message: 'Gig not found.' });
    }

    const reviews = await Review.find({ reviewee: gig.freelancer._id || gig.freelancer })
      .populate('reviewer', 'name role')
      .populate('order', 'title amount')
      .sort({ createdAt: -1 });

    return res.status(200).json({
      status: 'success',
      gig: {
        _id: gig._id,
        title: gig.title,
        rating: gig.rating || 0,
        reviewCount: gig.reviewCount || 0
      },
      freelancer: gig.freelancer,
      reviews,
      count: reviews.length
    });
  } catch (error) {
    console.error('getGigReviews Error:', error);
    return res.status(500).json({ message: 'Server error while retrieving gig reviews.' });
  }
};

module.exports = {
  createReview,
  getOrderReviews,
  getUserReviews,
  getGigReviews
};
