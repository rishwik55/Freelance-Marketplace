const Dispute = require('../models/Dispute');
const Order = require('../models/Order');
const Payment = require('../models/Payment');
const User = require('../models/User');
const createNotification = require('../utils/createNotification');

const isValidObjectId = (id) => /^[0-9a-fA-F]{24}$/.test(String(id));

/**
 * POST /api/disputes
 * Raise a dispute on an Order.
 */
const raiseDispute = async (req, res) => {
  try {
    const { orderId, reason } = req.body;
    const rawRepoUrl = req.body.gitRepoUrl || req.body.repoUrl;

    if (!orderId || !isValidObjectId(orderId)) {
      return res.status(400).json({ message: 'Invalid or missing order ID.' });
    }

    if (!reason || reason.trim().length < 10) {
      return res.status(400).json({ message: 'Reason for dispute is required and must be at least 10 characters long.' });
    }

    if (!rawRepoUrl || !String(rawRepoUrl).trim()) {
      return res.status(400).json({ message: 'Git repository URL is required.' });
    }

    const trimmedRepoUrl = String(rawRepoUrl).trim();
    const urlPattern = /^https?:\/\/[^\s/$.?#].[^\s]*$/i;
    if (!urlPattern.test(trimmedRepoUrl)) {
      return res.status(400).json({ message: 'A valid HTTP or HTTPS Git repository URL is required.' });
    }

    const order = await Order.findById(orderId);
    if (!order) {
      return res.status(404).json({ message: 'Order not found.' });
    }

    // Must be assigned client or freelancer
    const userId = req.user._id.toString();
    const isClient = order.client.toString() === userId;
    const isFreelancer = order.freelancer.toString() === userId;
    if (!isClient && !isFreelancer) {
      return res.status(403).json({ message: 'Forbidden: You are not authorized for this order.' });
    }

    // Cannot raise dispute if already completed, cancelled, or disputed
    if (['completed', 'cancelled', 'disputed'].includes(order.status)) {
      return res.status(400).json({ message: `Cannot dispute an order with status "${order.status}".` });
    }

    // Payment must be held in escrow to dispute
    const payment = await Payment.findOne({ order: order._id });
    if (!payment || payment.status !== 'held') {
      return res.status(400).json({ message: 'Cannot dispute this order. Funds must be funded and held in escrow.' });
    }

    const dispute = new Dispute({
      order: order._id,
      raisedBy: req.user._id,
      reason: reason.trim(),
      gitRepoUrl: trimmedRepoUrl,
      status: 'open'
    });

    await dispute.save();

    order.status = 'disputed';
    await order.save();

    // 1. Notify the other order participant about the dispute
    const counterpartId = isClient ? order.freelancer : order.client;
    const counterpartPromise = createNotification({
      recipient: counterpartId,
      type: 'dispute_raised',
      message: `A dispute was filed on Order #${order._id.toString().slice(-6)} by ${req.user.name || 'the other party'}. Admin review initiated.`,
      link: `/orders/${order._id}`
    });

    // 2. Notify all admin accounts that dispute requires review
    const admins = await User.find({ role: 'admin' });
    const adminPromises = admins.map((admin) =>
      createNotification({
        recipient: admin._id,
        type: 'dispute_raised',
        message: `A new dispute was filed on Order #${order._id.toString().slice(-6)} by ${req.user.name || 'a user'} and requires review.`,
        link: '/admin/dashboard'
      })
    );

    await Promise.all([counterpartPromise, ...adminPromises]);

    return res.status(201).json({
      message: 'Dispute filed successfully. The order is now under admin audit review.',
      dispute,
      order
    });
  } catch (error) {
    console.error('raiseDispute Error:', error);
    return res.status(500).json({ message: 'Server error while filing dispute.' });
  }
};

/**
 * GET /api/disputes
 * Admin-only view to fetch all reported disputes.
 */
const getDisputes = async (req, res) => {
  try {
    const disputes = await Dispute.find()
      .populate('raisedBy', 'name email role')
      .populate({
        path: 'order',
        populate: [
          { path: 'project', select: 'title category budget' },
          { path: 'client', select: 'name email' },
          { path: 'freelancer', select: 'name email' }
        ]
      })
      .sort({ createdAt: -1 });

    return res.status(200).json({ disputes, count: disputes.length });
  } catch (error) {
    console.error('getDisputes Error:', error);
    return res.status(500).json({ message: 'Server error while fetching disputes.' });
  }
};

/**
 * GET /api/disputes/order/:orderId
 * Fetch dispute details for a specific order.
 */
const getDisputeForOrder = async (req, res) => {
  try {
    const orderId = String(req.params.orderId);
    if (!isValidObjectId(orderId)) {
      return res.status(400).json({ message: 'Invalid order ID format.' });
    }

    const order = await Order.findById(orderId);
    if (!order) {
      return res.status(404).json({ message: 'Order not found.' });
    }

    // Access control: client, freelancer, or admin
    const userId = req.user._id.toString();
    if (order.client.toString() !== userId && order.freelancer.toString() !== userId && req.user.role !== 'admin') {
      return res.status(403).json({ message: 'Forbidden: You do not have access to this dispute.' });
    }

    const dispute = await Dispute.findOne({ order: order._id })
      .populate('raisedBy', 'name email role')
      .sort({ createdAt: -1 });

    if (!dispute) {
      if (req.query.optional === 'true') {
        return res.status(200).json({ dispute: null });
      }
      return res.status(404).json({ message: 'No dispute found for this order.' });
    }

    return res.status(200).json({ dispute });
  } catch (error) {
    console.error('getDisputeForOrder Error:', error);
    return res.status(500).json({ message: 'Server error while fetching dispute details.' });
  }
};

/**
 * PATCH /api/disputes/:id/resolve
 * Admin-only resolution. Releases funds to freelancer or refunds client.
 */
const resolveDispute = async (req, res) => {
  try {
    const disputeId = String(req.params.id);
    if (!isValidObjectId(disputeId)) {
      return res.status(400).json({ message: 'Invalid dispute ID.' });
    }

    const { status, adminNotes } = req.body;
    if (!status || !['resolved_released', 'resolved_refunded'].includes(status)) {
      return res.status(400).json({ message: 'Status must be resolved_released or resolved_refunded.' });
    }

    if (!adminNotes || adminNotes.trim().length < 10) {
      return res.status(400).json({ message: 'Admin resolution notes are required and must be at least 10 characters long.' });
    }

    const dispute = await Dispute.findById(disputeId);
    if (!dispute) {
      return res.status(404).json({ message: 'Dispute not found.' });
    }

    if (dispute.status !== 'open') {
      return res.status(400).json({ message: `This dispute is already resolved with status "${dispute.status}".` });
    }

    const order = await Order.findById(dispute.order);
    if (!order) {
      return res.status(404).json({ message: 'Linked order not found.' });
    }

    const payment = await Payment.findOne({ order: order._id });
    if (!payment || payment.status !== 'held') {
      return res.status(400).json({ message: 'Cannot resolve dispute. Escrow payment must be held.' });
    }

    if (status === 'resolved_released') {
      // Release escrow to freelancer
      payment.status = 'released';
      order.status = 'completed';
    } else {
      // Refund escrow to client
      payment.status = 'refunded';
      order.status = 'cancelled';
    }

    await payment.save();
    await order.save();

    dispute.status = status;
    dispute.adminNotes = adminNotes.trim();
    dispute.resolvedAt = Date.now();
    await dispute.save();

    // Notify both client and freelancer about dispute resolution
    const outcomeText = status === 'resolved_released' ? 'Funds released to freelancer' : 'Funds refunded to client';
    await Promise.all([
      createNotification({
        recipient: order.client,
        type: 'dispute_resolved',
        message: `Dispute on Order #${order._id.toString().slice(-6)} has been resolved by Admin (${outcomeText}).`,
        link: `/orders/${order._id}`
      }),
      createNotification({
        recipient: order.freelancer,
        type: 'dispute_resolved',
        message: `Dispute on Order #${order._id.toString().slice(-6)} has been resolved by Admin (${outcomeText}).`,
        link: `/orders/${order._id}`
      })
    ]);

    return res.status(200).json({
      message: 'Dispute resolved successfully.',
      dispute,
      order,
      payment
    });
  } catch (error) {
    console.error('resolveDispute Error:', error);
    return res.status(500).json({ message: 'Server error while resolving dispute.' });
  }
};

module.exports = {
  raiseDispute,
  getDisputes,
  getDisputeForOrder,
  resolveDispute
};
