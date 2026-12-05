const Payment = require('../models/Payment');
const Order = require('../models/Order');

// Helper: sanitize ObjectId string
const isValidObjectId = (id) => /^[0-9a-fA-F]{24}$/.test(String(id));

/**
 * POST /api/payments/:orderId/fund
 * Client funds an order — creates payment with status "held".
 * Amount is always sourced from Order.amount (never from request body).
 */
const fundPayment = async (req, res) => {
  try {
    const orderId = String(req.params.orderId);
    if (!isValidObjectId(orderId)) {
      return res.status(400).json({ message: 'Invalid order ID format.' });
    }

    const order = await Order.findById(orderId);
    if (!order) {
      return res.status(404).json({ message: 'Order not found.' });
    }

    // Only the order's client can fund
    if (order.client.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: 'Forbidden: Only the order\'s client can fund this payment.' });
    }

    // Disallow funding cancelled or already completed orders
    if (['cancelled', 'completed'].includes(order.status)) {
      return res.status(400).json({
        message: `Cannot fund payment for an order with status "${order.status}".`
      });
    }

    // Prevent duplicate funding
    const existingPayment = await Payment.findOne({ order: order._id });
    if (existingPayment) {
      if (existingPayment.status === 'held') {
        return res.status(409).json({ message: 'Payment is already held in escrow.', payment: existingPayment });
      }
      if (existingPayment.status === 'released') {
        return res.status(409).json({ message: 'Payment has already been released.', payment: existingPayment });
      }
      if (existingPayment.status === 'refunded') {
        return res.status(409).json({ message: 'Payment has already been refunded.', payment: existingPayment });
      }

      // Atomically transition an existing pending payment to held
      const updatedPayment = await Payment.findOneAndUpdate(
        { _id: existingPayment._id, status: 'pending' },
        {
          $set: {
            status: 'held',
            transactionId: Payment.generateTransactionId()
          }
        },
        { new: true }
      )
        .populate('client', 'name email')
        .populate('freelancer', 'name email');

      if (!updatedPayment) {
        const latestPayment = await Payment.findById(existingPayment._id);
        return res.status(409).json({
          message: 'Payment has already been funded or processed.',
          payment: latestPayment
        });
      }

      return res.status(200).json({
        message: 'Payment funded. Funds are now held in escrow.',
        payment: updatedPayment
      });
    }

    // Create new payment — amount comes from Order.amount only
    const payment = new Payment({
      order: order._id,
      client: order.client,
      freelancer: order.freelancer,
      amount: order.amount,
      status: 'held',
      paymentMethod: 'simulated',
      transactionId: Payment.generateTransactionId()
    });

    await payment.save();

    await payment.populate('client', 'name email');
    await payment.populate('freelancer', 'name email');

    return res.status(201).json({
      message: 'Payment funded successfully. Funds are held in escrow.',
      payment
    });
  } catch (error) {
    console.error('fundPayment Error:', error);
    if (error.code === 11000) {
      return res.status(409).json({ message: 'A payment already exists for this order.' });
    }
    return res.status(500).json({ message: 'Server error while funding payment.' });
  }
};

/**
 * GET /api/payments/:orderId
 * Retrieve the payment for an order.
 * Only the order's client, freelancer, or admin can view it.
 */
const getPayment = async (req, res) => {
  try {
    const orderId = String(req.params.orderId);
    if (!isValidObjectId(orderId)) {
      return res.status(400).json({ message: 'Invalid order ID format.' });
    }

    const order = await Order.findById(orderId);
    if (!order) {
      return res.status(404).json({ message: 'Order not found.' });
    }

    const userId = req.user._id.toString();
    const isClient = order.client.toString() === userId;
    const isFreelancer = order.freelancer.toString() === userId;
    const isAdmin = req.user.role === 'admin';

    if (!isClient && !isFreelancer && !isAdmin) {
      return res.status(403).json({ message: 'Forbidden: You do not have access to this payment.' });
    }

    const payment = await Payment.findOne({ order: orderId })
      .populate('client', 'name email')
      .populate('freelancer', 'name email')
      .populate('order', 'amount deliveryTime status');

    if (!payment) {
      return res.status(200).json({ payment: null });
    }

    return res.status(200).json({ payment });
  } catch (error) {
    console.error('getPayment Error:', error);
    return res.status(500).json({ message: 'Server error while fetching payment.' });
  }
};

module.exports = {
  fundPayment,
  getPayment
};
