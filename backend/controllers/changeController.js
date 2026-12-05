const ChangeRequest = require('../models/ChangeRequest');
const Order = require('../models/Order');
const Payment = require('../models/Payment');
const createNotification = require('../utils/createNotification');

const isValidObjectId = (id) => /^[0-9a-fA-F]{24}$/.test(String(id));

/**
 * POST /api/changes
 * Create a Change Request for an Order.
 */
const createChangeRequest = async (req, res) => {
  try {
    const { orderId, description, reason, proposedAmount, proposedDeliveryTime } = req.body;

    if (!orderId || !isValidObjectId(orderId)) {
      return res.status(400).json({ message: 'Invalid or missing order ID.' });
    }

    if (!description || description.trim().length < 5) {
      return res.status(400).json({ message: 'Description must be at least 5 characters long.' });
    }

    if (!reason || reason.trim().length < 5) {
      return res.status(400).json({ message: 'Reason must be at least 5 characters long.' });
    }

    if (!proposedAmount || Number(proposedAmount) <= 0) {
      return res.status(400).json({ message: 'Proposed amount must be a positive number.' });
    }

    if (!proposedDeliveryTime || Number(proposedDeliveryTime) <= 0) {
      return res.status(400).json({ message: 'Proposed delivery time must be at least 1 day.' });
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

    // Order must be in progress
    if (order.status !== 'in_progress') {
      return res.status(400).json({ message: `Cannot propose change request when order is "${order.status}". Only active orders can be modified.` });
    }

    // Check for existing pending change request
    const pendingChange = await ChangeRequest.findOne({ order: order._id, status: 'pending' });
    if (pendingChange) {
      return res.status(409).json({ message: 'A pending change request already exists for this order.' });
    }

    const changeRequest = new ChangeRequest({
      order: order._id,
      requestedBy: req.user._id,
      description: description.trim(),
      reason: reason.trim(),
      previousAmount: order.amount,
      proposedAmount: Number(proposedAmount),
      previousDeliveryTime: order.deliveryTime,
      proposedDeliveryTime: Number(proposedDeliveryTime),
      status: 'pending'
    });

    await changeRequest.save();

    // Notify the counterpart about the proposed change request
    const counterpartId = isClient ? order.freelancer : order.client;
    await createNotification({
      recipient: counterpartId,
      type: 'change_request_created',
      message: `A terms adjustment was proposed for Order #${order._id.toString().slice(-6)} by ${req.user.name || 'the other party'}.`,
      link: `/orders/${order._id}`
    });

    return res.status(201).json({
      message: 'Change request submitted successfully.',
      changeRequest
    });
  } catch (error) {
    console.error('createChangeRequest Error:', error);
    return res.status(500).json({ message: 'Server error while creating change request.' });
  }
};

/**
 * GET /api/changes/order/:orderId
 * Get change requests for an order.
 */
const getChangeRequestsForOrder = async (req, res) => {
  try {
    const orderId = String(req.params.orderId);
    if (!isValidObjectId(orderId)) {
      return res.status(400).json({ message: 'Invalid order ID format.' });
    }

    const order = await Order.findById(orderId);
    if (!order) {
      return res.status(404).json({ message: 'Order not found.' });
    }

    // Access control
    const userId = req.user._id.toString();
    if (order.client.toString() !== userId && order.freelancer.toString() !== userId && req.user.role !== 'admin') {
      return res.status(403).json({ message: 'Forbidden: You do not have access to this order\'s change requests.' });
    }

    const changeRequests = await ChangeRequest.find({ order: order._id })
      .populate('requestedBy', 'name email')
      .sort({ createdAt: -1 });

    return res.status(200).json({ changeRequests });
  } catch (error) {
    console.error('getChangeRequestsForOrder Error:', error);
    return res.status(500).json({ message: 'Server error while fetching change requests.' });
  }
};

/**
 * PATCH /api/changes/:id/respond
 * Respond (accept/reject) to a change request.
 */
const respondToChangeRequest = async (req, res) => {
  try {
    const changeId = String(req.params.id);
    if (!isValidObjectId(changeId)) {
      return res.status(400).json({ message: 'Invalid change request ID.' });
    }

    const { status } = req.body;
    if (!status || !['accepted', 'rejected'].includes(status)) {
      return res.status(400).json({ message: 'Status must be either accepted or rejected.' });
    }

    const changeRequest = await ChangeRequest.findById(changeId);
    if (!changeRequest) {
      return res.status(404).json({ message: 'Change request not found.' });
    }

    if (changeRequest.status !== 'pending') {
      return res.status(400).json({ message: `This change request has already been ${changeRequest.status}.` });
    }

    const order = await Order.findById(changeRequest.order);
    if (!order) {
      return res.status(404).json({ message: 'Linked order not found.' });
    }

    // Only the OTHER party can respond
    const userId = req.user._id.toString();
    const requesterId = changeRequest.requestedBy.toString();
    if (requesterId === userId) {
      return res.status(403).json({ message: 'Forbidden: You cannot respond to your own change request.' });
    }

    const isClient = order.client.toString() === userId;
    const isFreelancer = order.freelancer.toString() === userId;
    if (!isClient && !isFreelancer) {
      return res.status(403).json({ message: 'Forbidden: You are not authorized for this order.' });
    }

    if (status === 'accepted') {
      // Order must still be in_progress
      if (order.status !== 'in_progress') {
        return res.status(400).json({ message: `Cannot accept changes. Order is currently "${order.status}".` });
      }

      // Update Order amount and delivery time
      order.amount = changeRequest.proposedAmount;
      order.deliveryTime = changeRequest.proposedDeliveryTime;
      await order.save();

      // Update active Payment amount to keep it in sync with updated escrow terms
      const payment = await Payment.findOne({ order: order._id });
      if (payment) {
        payment.amount = changeRequest.proposedAmount;
        await payment.save();
      }
    }

    changeRequest.status = status;
    await changeRequest.save();

    // Notify the user who proposed the change request about acceptance/rejection
    await createNotification({
      recipient: changeRequest.requestedBy,
      type: 'change_request_responded',
      message: `Your proposed terms adjustment for Order #${order._id.toString().slice(-6)} was ${status}.`,
      link: `/orders/${order._id}`
    });

    return res.status(200).json({
      message: `Change request successfully ${status}.`,
      changeRequest,
      order
    });
  } catch (error) {
    console.error('respondToChangeRequest Error:', error);
    return res.status(500).json({ message: 'Server error while responding to change request.' });
  }
};

module.exports = {
  createChangeRequest,
  getChangeRequestsForOrder,
  respondToChangeRequest
};
