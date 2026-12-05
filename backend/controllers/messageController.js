const Message = require('../models/Message');
const Order = require('../models/Order');
const createNotification = require('../utils/createNotification');

const isValidObjectId = (id) => /^[0-9a-fA-F]{24}$/.test(String(id));

/**
 * POST /api/messages
 * Send a message within an order conversation
 */
const sendMessage = async (req, res) => {
  try {
    const { orderId, text } = req.body;

    if (!orderId || !isValidObjectId(orderId)) {
      return res.status(400).json({ message: 'Invalid or missing order ID.' });
    }

    if (!text || typeof text !== 'string' || !text.trim()) {
      return res.status(400).json({ message: 'Message text cannot be empty.' });
    }

    const trimmedText = text.trim();
    if (trimmedText.length > 2000) {
      return res.status(400).json({ message: 'Message text cannot exceed 2000 characters.' });
    }

    const order = await Order.findById(orderId).populate('project', 'title');
    if (!order) {
      return res.status(404).json({ message: 'Order not found.' });
    }

    // Verify order participation
    const userId = req.user._id.toString();
    const isClient = order.client.toString() === userId;
    const isFreelancer = order.freelancer.toString() === userId;

    if (!isClient && !isFreelancer) {
      return res.status(403).json({ message: 'Forbidden: You are not authorized to message in this order.' });
    }

    // Determine receiver
    const receiverId = isClient ? order.freelancer : order.client;

    const message = new Message({
      sender: req.user._id,
      receiver: receiverId,
      order: order._id,
      text: trimmedText
    });

    await message.save();

    const populatedMessage = await Message.findById(message._id)
      .populate('sender', 'name email role')
      .populate('receiver', 'name email role');

    // Notify counterpart via real-time and persistent notification
    try {
      const { getIO } = require('../utils/socketHandler');
      const io = getIO();
      if (io) {
        io.to(`order_${order._id}`).emit('receive_order_message', populatedMessage);
        io.to(`user_${receiverId.toString()}`).emit('new_message_alert', {
          orderId: order._id,
          message: populatedMessage
        });
      }
    } catch (e) {
      // non-fatal
    }

    const senderName = req.user.name || (isClient ? 'Client' : 'Freelancer');
    await createNotification({
      recipient: receiverId,
      type: 'message_received',
      message: `${senderName}: ${trimmedText.slice(0, 75)}${trimmedText.length > 75 ? '...' : ''}`,
      link: `/orders/${order._id}`
    });

    return res.status(201).json({
      message: populatedMessage
    });
  } catch (error) {
    console.error('sendMessage Error:', error);
    return res.status(500).json({ message: 'Server error while sending message.' });
  }
};

/**
 * GET /api/messages/order/:orderId
 * Retrieve message history for an order
 */
const getOrderMessages = async (req, res) => {
  try {
    const orderId = String(req.params.orderId);
    if (!isValidObjectId(orderId)) {
      return res.status(400).json({ message: 'Invalid order ID format.' });
    }

    const order = await Order.findById(orderId);
    if (!order) {
      return res.status(404).json({ message: 'Order not found.' });
    }

    // Verify order participation
    const userId = req.user._id.toString();
    const isClient = order.client.toString() === userId;
    const isFreelancer = order.freelancer.toString() === userId;
    const isAdmin = req.user.role === 'admin';

    if (!isClient && !isFreelancer && !isAdmin) {
      return res.status(403).json({ message: 'Forbidden: You do not have access to this conversation.' });
    }

    const messages = await Message.find({ order: order._id })
      .populate('sender', 'name email role')
      .populate('receiver', 'name email role')
      .sort({ createdAt: 1 });

    // Mark unread messages received by current user in this order as read
    await Message.updateMany(
      { order: order._id, receiver: req.user._id, isRead: false },
      { $set: { isRead: true } }
    );

    return res.status(200).json({ messages });
  } catch (error) {
    console.error('getOrderMessages Error:', error);
    return res.status(500).json({ message: 'Server error while fetching messages.' });
  }
};

/**
 * GET /api/messages/conversations
 * Retrieve all conversation threads for current user
 */
const getUserConversations = async (req, res) => {
  try {
    const userId = req.user._id;

    // Find all orders where user is participant
    const orders = await Order.find({
      $or: [{ client: userId }, { freelancer: userId }]
    })
      .populate('project', 'title category budget')
      .populate('client', 'name email role')
      .populate('freelancer', 'name email role')
      .sort({ updatedAt: -1 });

    const conversations = await Promise.all(
      orders.map(async (order) => {
        const latestMessage = await Message.findOne({ order: order._id })
          .populate('sender', 'name email role')
          .sort({ createdAt: -1 });

        const unreadCount = await Message.countDocuments({
          order: order._id,
          receiver: userId,
          isRead: false
        });

        const isClient = order.client._id.toString() === userId.toString();
        const counterpart = isClient ? order.freelancer : order.client;

        return {
          order: {
            _id: order._id,
            status: order.status,
            amount: order.amount,
            project: order.project
          },
          counterpart,
          latestMessage,
          unreadCount
        };
      })
    );

    return res.status(200).json({ conversations });
  } catch (error) {
    console.error('getUserConversations Error:', error);
    return res.status(500).json({ message: 'Server error while fetching conversations.' });
  }
};

module.exports = {
  sendMessage,
  getOrderMessages,
  getUserConversations
};
