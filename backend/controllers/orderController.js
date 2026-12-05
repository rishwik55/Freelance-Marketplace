const Order = require('../models/Order');
const Agreement = require('../models/Agreement');
const Payment = require('../models/Payment');
const WorkSubmission = require('../models/WorkSubmission');
const createNotification = require('../utils/createNotification');

// Helper: sanitize ObjectId string
const isValidObjectId = (id) => /^[0-9a-fA-F]{24}$/.test(String(id));

/**
 * POST /api/orders
 * Client creates an Order from an active Agreement.
 */
const createOrder = async (req, res) => {
  try {
    const { agreementId } = req.body;

    if (!agreementId || !isValidObjectId(agreementId)) {
      return res.status(400).json({ message: 'Invalid or missing agreement ID.' });
    }

    const agreement = await Agreement.findById(String(agreementId));
    if (!agreement) {
      return res.status(404).json({ message: 'Agreement not found.' });
    }

    // Only the agreement's client can create the order
    if (agreement.client.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: 'Forbidden: You do not own this agreement.' });
    }

    // Agreement must be active
    if (agreement.status !== 'active') {
      return res.status(400).json({ message: `Cannot create an order from an agreement with status "${agreement.status}".` });
    }

    // Prevent duplicate orders for the same agreement
    const existingOrder = await Order.findOne({ agreement: agreement._id });
    if (existingOrder) {
      return res.status(409).json({ message: 'An order already exists for this agreement.', order: existingOrder });
    }

    // Create order from agreement's agreed terms
    const order = new Order({
      agreement: agreement._id,
      project: agreement.project,
      client: agreement.client,
      freelancer: agreement.freelancer,
      amount: agreement.agreedPrice,
      deliveryTime: agreement.agreedDeliveryTime,
      status: 'pending'
    });

    await order.save();

    await order.populate('project', 'title');
    await order.populate('client', 'name email');
    await order.populate('freelancer', 'name email');

    return res.status(201).json({
      message: 'Order created successfully from agreement.',
      order
    });
  } catch (error) {
    console.error('createOrder Error:', error);
    if (error.code === 11000) {
      return res.status(409).json({ message: 'An order already exists for this agreement.' });
    }
    return res.status(500).json({ message: 'Server error while creating order.' });
  }
};

/**
 * GET /api/orders/my
 * Return orders where the authenticated user is either client or freelancer.
 */
const getMyOrders = async (req, res) => {
  try {
    const userId = req.user._id;

    const orders = await Order.find({
      $or: [{ client: userId }, { freelancer: userId }]
    })
      .populate('project', 'title category budget status')
      .populate('client', 'name email')
      .populate('freelancer', 'name email')
      .populate('agreement', 'agreedPrice agreedDeliveryTime status')
      .sort({ createdAt: -1 });

    return res.status(200).json({ orders, count: orders.length });
  } catch (error) {
    console.error('getMyOrders Error:', error);
    return res.status(500).json({ message: 'Server error while fetching orders.' });
  }
};

/**
 * GET /api/orders/:id
 * Only the order's client, freelancer, or admin can access.
 */
const getOrderById = async (req, res) => {
  try {
    const orderId = String(req.params.id);
    if (!isValidObjectId(orderId)) {
      return res.status(400).json({ message: 'Invalid order ID format.' });
    }

    const order = await Order.findById(orderId)
      .populate('project', 'title category budget status deadline')
      .populate('client', 'name email')
      .populate('freelancer', 'name email')
      .populate('agreement', 'agreedPrice agreedDeliveryTime title description status');

    if (!order) {
      return res.status(404).json({ message: 'Order not found.' });
    }

    const userId = req.user._id.toString();
    const isClient = order.client._id.toString() === userId;
    const isFreelancer = order.freelancer._id.toString() === userId;
    const isAdmin = req.user.role === 'admin';

    if (!isClient && !isFreelancer && !isAdmin) {
      return res.status(403).json({ message: 'Forbidden: You do not have access to this order.' });
    }

    return res.status(200).json({ order });
  } catch (error) {
    console.error('getOrderById Error:', error);
    return res.status(500).json({ message: 'Server error while fetching order.' });
  }
};

/**
 * PATCH /api/orders/:id/start
 * Freelancer starts a pending order → in_progress.
 */
const startOrder = async (req, res) => {
  try {
    const orderId = String(req.params.id);
    if (!isValidObjectId(orderId)) {
      return res.status(400).json({ message: 'Invalid order ID format.' });
    }

    const order = await Order.findById(orderId);
    if (!order) {
      return res.status(404).json({ message: 'Order not found.' });
    }

    // Only the freelancer assigned to this order can start it
    if (order.freelancer.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: 'Forbidden: Only the assigned freelancer can start this order.' });
    }

    if (order.status !== 'pending') {
      return res.status(400).json({ message: `Cannot start an order with status "${order.status}". Only pending orders can be started.` });
    }

    order.status = 'in_progress';
    await order.save();

    await order.populate('project', 'title');
    await order.populate('client', 'name email');
    await order.populate('freelancer', 'name email');

    return res.status(200).json({
      message: 'Order started. Status is now in_progress.',
      order
    });
  } catch (error) {
    console.error('startOrder Error:', error);
    return res.status(500).json({ message: 'Server error while starting order.' });
  }
};

/**
 * POST /api/orders/:orderId/submit
 * Freelancer submits work for an order.
 */
const submitWork = async (req, res) => {
  try {
    const orderId = String(req.params.orderId);
    if (!isValidObjectId(orderId)) {
      return res.status(400).json({ message: 'Invalid order ID format.' });
    }

    const order = await Order.findById(orderId);
    if (!order) {
      return res.status(404).json({ message: 'Order not found.' });
    }

    // Only assigned freelancer can submit
    if (order.freelancer.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: 'Forbidden: Only the assigned freelancer can submit work.' });
    }

    // Order status must be in_progress
    if (order.status !== 'in_progress') {
      return res.status(400).json({ message: `Cannot submit work when order status is "${order.status}".` });
    }

    // Payment must be held
    const payment = await Payment.findOne({ order: order._id });
    if (!payment || payment.status !== 'held') {
      return res.status(400).json({ message: 'Cannot submit work. Escrow payment must be funded and held.' });
    }

    const { submissionMessage, files } = req.body;
    if (!submissionMessage || submissionMessage.trim().length < 10) {
      return res.status(400).json({ message: 'Submission message is required and must be at least 10 characters long.' });
    }

    // Create submission record
    const submission = new WorkSubmission({
      order: order._id,
      freelancer: order.freelancer,
      submissionMessage: submissionMessage.trim(),
      files: Array.isArray(files) ? files : [],
      status: 'pending',
      submittedAt: Date.now()
    });

    await submission.save();

    // Transition Order status: in_progress -> submitted
    order.status = 'submitted';
    await order.save();

    // Notify client about work submission
    await createNotification({
      recipient: order.client,
      type: 'work_submitted',
      message: `The freelancer has submitted work for Order #${order._id.toString().slice(-6)}. Please review the submission.`,
      link: `/orders/${order._id}`
    });

    return res.status(201).json({
      message: 'Work submitted successfully. Order status is now submitted.',
      submission,
      order
    });
  } catch (error) {
    console.error('submitWork Error:', error);
    return res.status(500).json({ message: 'Server error while submitting work.' });
  }
};

/**
 * GET /api/orders/:orderId/submission
 * View work submission for an order.
 * Only the order's client, freelancer, or admin can access.
 */
const getSubmission = async (req, res) => {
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
    const isClient = order.client.toString() === userId;
    const isFreelancer = order.freelancer.toString() === userId;
    const isAdmin = req.user.role === 'admin';

    if (!isClient && !isFreelancer && !isAdmin) {
      return res.status(403).json({ message: 'Forbidden: You do not have access to this order\'s submission.' });
    }

    // Find the latest submission for this order
    const submission = await WorkSubmission.findOne({ order: order._id })
      .sort({ createdAt: -1 });

    if (!submission) {
      return res.status(200).json({ submission: null });
    }

    return res.status(200).json({ submission });
  } catch (error) {
    console.error('getSubmission Error:', error);
    return res.status(500).json({ message: 'Server error while retrieving work submission.' });
  }
};

/**
 * PATCH /api/orders/:orderId/approve
 * Client approves work. Releases escrow payment and completes order.
 */
const approveWork = async (req, res) => {
  try {
    const orderId = String(req.params.orderId);
    if (!isValidObjectId(orderId)) {
      return res.status(400).json({ message: 'Invalid order ID format.' });
    }

    const order = await Order.findById(orderId);
    if (!order) {
      return res.status(404).json({ message: 'Order not found.' });
    }

    // Only order client can approve
    if (order.client.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: 'Forbidden: Only the client can approve this submission.' });
    }

    // Order status must be submitted
    if (order.status !== 'submitted') {
      return res.status(400).json({ message: `Cannot approve order when status is "${order.status}".` });
    }

    // Payment must be held
    const payment = await Payment.findOne({ order: order._id });
    if (!payment || payment.status !== 'held') {
      return res.status(400).json({ message: 'Cannot approve. Payment is not in held status.' });
    }

    // Find the pending work submission
    const submission = await WorkSubmission.findOne({ order: order._id, status: 'pending' })
      .sort({ createdAt: -1 });

    if (!submission) {
      return res.status(404).json({ message: 'No pending work submission found to approve.' });
    }

    const { reviewMessage } = req.body;

    // 1. Mark WorkSubmission as approved
    submission.status = 'approved';
    submission.reviewedAt = Date.now();
    if (reviewMessage) submission.reviewMessage = reviewMessage.trim();
    await submission.save();

    // 2. Change Payment: held -> released
    payment.status = 'released';
    await payment.save();

    // 3. Change Order: submitted -> completed
    order.status = 'completed';
    await order.save();

    // Notify freelancer that work was approved and funds released
    await createNotification({
      recipient: order.freelancer,
      type: 'work_approved',
      message: `Your work for Order #${order._id.toString().slice(-6)} was approved by the client! Escrow payment has been released.`,
      link: `/orders/${order._id}`
    });

    return res.status(200).json({
      message: 'Work approved successfully. Payment released and order completed.',
      submission,
      payment,
      order
    });
  } catch (error) {
    console.error('approveWork Error:', error);
    return res.status(500).json({ message: 'Server error while approving work.' });
  }
};

/**
 * PATCH /api/orders/:orderId/request-revision
 * Client requests revision for the work.
 */
const requestRevision = async (req, res) => {
  try {
    const orderId = String(req.params.orderId);
    if (!isValidObjectId(orderId)) {
      return res.status(400).json({ message: 'Invalid order ID format.' });
    }

    const order = await Order.findById(orderId);
    if (!order) {
      return res.status(404).json({ message: 'Order not found.' });
    }

    // Only order client can request revision
    if (order.client.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: 'Forbidden: Only the client can request revision.' });
    }

    // Order status must be submitted
    if (order.status !== 'submitted') {
      return res.status(400).json({ message: `Cannot request revision when order status is "${order.status}".` });
    }

    // Payment must be held
    const payment = await Payment.findOne({ order: order._id });
    if (!payment || payment.status !== 'held') {
      return res.status(400).json({ message: 'Cannot request revision. Escrow payment must be held.' });
    }

    // Find the pending work submission
    const submission = await WorkSubmission.findOne({ order: order._id, status: 'pending' })
      .sort({ createdAt: -1 });

    if (!submission) {
      return res.status(404).json({ message: 'No pending work submission found.' });
    }

    const { reviewMessage } = req.body;
    if (!reviewMessage || reviewMessage.trim().length < 10) {
      return res.status(400).json({ message: 'Review / Revision message is required and must be at least 10 characters long.' });
    }

    // 1. Mark WorkSubmission as revision_requested
    submission.status = 'revision_requested';
    submission.reviewedAt = Date.now();
    submission.reviewMessage = reviewMessage.trim();
    await submission.save();

    // 2. Change Order: submitted -> in_progress (payment remains held)
    order.status = 'in_progress';
    await order.save();

    // Notify freelancer that revision was requested
    await createNotification({
      recipient: order.freelancer,
      type: 'revision_requested',
      message: `The client requested revisions for Order #${order._id.toString().slice(-6)}: "${reviewMessage.trim()}".`,
      link: `/orders/${order._id}`
    });

    return res.status(200).json({
      message: 'Revision requested. Order returned to in_progress status.',
      submission,
      order
    });
  } catch (error) {
    console.error('requestRevision Error:', error);
    return res.status(500).json({ message: 'Server error while requesting revision.' });
  }
};

module.exports = {
  createOrder,
  getMyOrders,
  getOrderById,
  startOrder,
  submitWork,
  getSubmission,
  approveWork,
  requestRevision
};

