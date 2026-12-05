const { Server } = require('socket.io');
const jwt = require('jsonwebtoken');
const Message = require('../models/Message');
const Order = require('../models/Order');
const User = require('../models/User');

const isValidObjectId = (id) => /^[0-9a-fA-F]{24}$/.test(String(id));

let ioInstance = null;

/**
 * Verify that an authenticated socket user is an order participant or admin.
 */
const authorizeOrderAccess = async (orderId, user) => {
  if (!orderId || !isValidObjectId(orderId)) {
    return { ok: false, message: 'Invalid order ID' };
  }

  const order = await Order.findById(orderId);
  if (!order) {
    return { ok: false, message: 'Order not found' };
  }

  const userId = user._id.toString();
  const isClient = order.client.toString() === userId;
  const isFreelancer = order.freelancer.toString() === userId;
  const isAdmin = user.role === 'admin';

  if (!isClient && !isFreelancer && !isAdmin) {
    return { ok: false, message: 'Unauthorized for this order chat' };
  }

  return { ok: true, order };
};

const initSocket = (httpServer) => {
  const io = new Server(httpServer, {
    cors: {
      origin: 'http://localhost:5173',
      credentials: true
    }
  });
  ioInstance = io;

  // JWT Authentication Middleware for Socket.IO
  io.use(async (socket, next) => {
    const token = socket.handshake.auth?.token || socket.handshake.headers?.authorization?.replace('Bearer ', '');

    if (!token) {
      return next(new Error('Authentication error: No token provided'));
    }

    try {
      const decoded = jwt.verify(token, process.env.JWT_SECRET);
      const tokenUserId = decoded.userId || decoded.id || decoded._id;
      if (!tokenUserId) {
        return next(new Error('Authentication error: Token payload missing userId'));
      }

      const user = await User.findById(tokenUserId).select('name role');
      if (!user) {
        return next(new Error('Authentication error: User does not exist'));
      }

      socket.user = {
        _id: user._id.toString(),
        name: user.name,
        role: user.role
      };
      next();
    } catch (err) {
      return next(new Error('Authentication error: Invalid or expired token'));
    }
  });

  io.on('connection', (socket) => {
    const userId = socket.user._id.toString();
    // Join personal room for user-targeted notifications
    socket.join(`user_${userId}`);

    /**
     * Join an order-specific chat room
     */
    socket.on('join_order_room', async ({ orderId } = {}, callback) => {
      try {
        const access = await authorizeOrderAccess(orderId, socket.user);
        if (!access.ok) {
          if (callback) callback({ status: 'error', message: access.message });
          return socket.emit('error', { message: access.message });
        }

        socket.join(`order_${orderId}`);
        if (callback) callback({ status: 'success', orderId });
      } catch (err) {
        console.error('join_order_room error:', err);
        if (callback) callback({ status: 'error', message: 'Server error joining room' });
      }
    });

    /**
     * Leave an order-specific chat room
     */
    socket.on('leave_order_room', ({ orderId } = {}) => {
      if (orderId) {
        socket.leave(`order_${orderId}`);
      }
    });

    /**
     * Send message within an order room
     */
    socket.on('send_order_message', async ({ orderId, text } = {}, callback) => {
      try {
        if (!orderId || !isValidObjectId(orderId)) {
          if (callback) callback({ status: 'error', message: 'Invalid order ID' });
          return socket.emit('error', { message: 'Invalid order ID' });
        }

        if (!text || typeof text !== 'string' || !text.trim()) {
          if (callback) callback({ status: 'error', message: 'Message text cannot be empty' });
          return socket.emit('error', { message: 'Message text cannot be empty' });
        }

        const trimmedText = text.trim();
        if (trimmedText.length > 2000) {
          if (callback) callback({ status: 'error', message: 'Message text cannot exceed 2000 characters' });
          return socket.emit('error', { message: 'Message text cannot exceed 2000 characters' });
        }

        const order = await Order.findById(orderId).populate('project', 'title');
        if (!order) {
          if (callback) callback({ status: 'error', message: 'Order not found' });
          return socket.emit('error', { message: 'Order not found' });
        }

        const isClient = order.client.toString() === userId;
        const isFreelancer = order.freelancer.toString() === userId;

        if (!isClient && !isFreelancer) {
          if (callback) callback({ status: 'error', message: 'Unauthorized to message in this order' });
          return socket.emit('error', { message: 'Unauthorized to message in this order' });
        }

        const receiverId = isClient ? order.freelancer : order.client;

        // Persist message to MongoDB first
        const message = new Message({
          sender: socket.user._id,
          receiver: receiverId,
          order: order._id,
          text: trimmedText
        });

        await message.save();

        const populatedMessage = await Message.findById(message._id)
          .populate('sender', 'name email role')
          .populate('receiver', 'name email role');

        // Broadcast to order room
        io.to(`order_${orderId}`).emit('receive_order_message', populatedMessage);

        // Notify counterpart directly
        io.to(`user_${receiverId.toString()}`).emit('new_message_alert', {
          orderId,
          message: populatedMessage
        });

        // Trigger persistent notification and live socket notification for counterpart
        try {
          const Notification = require('../models/Notification');
          const senderName = populatedMessage.sender?.name || socket.user.name || (isClient ? 'Client' : 'Freelancer');
          const notif = new Notification({
            recipient: receiverId,
            type: 'message_received',
            message: `${senderName}: ${trimmedText.slice(0, 75)}${trimmedText.length > 75 ? '...' : ''}`,
            link: `/orders/${order._id}`,
            isRead: false
          });
          await notif.save();

          emitNotification(receiverId, {
            _id: notif._id,
            recipient: notif.recipient,
            type: notif.type,
            message: notif.message,
            link: notif.link,
            isRead: notif.isRead,
            createdAt: notif.createdAt
          });
        } catch (notifErr) {
          console.error('Error creating message notification:', notifErr);
        }

        if (callback) callback({ status: 'success', message: populatedMessage });
      } catch (err) {
        console.error('send_order_message error:', err);
        if (callback) callback({ status: 'error', message: 'Server error sending message' });
      }
    });

    const handleTypingEvent = async (orderId, eventName, payload, callback) => {
      if (!orderId || !isValidObjectId(orderId)) {
        if (callback) callback({ status: 'error', message: 'Invalid order ID' });
        return socket.emit('error', { message: 'Invalid order ID' });
      }

      if (!socket.rooms.has(`order_${orderId}`)) {
        if (callback) callback({ status: 'error', message: 'Unauthorized for this order chat' });
        return socket.emit('error', { message: 'Unauthorized for this order chat' });
      }

      const access = await authorizeOrderAccess(orderId, socket.user);
      if (!access.ok) {
        socket.leave(`order_${orderId}`);
        if (callback) callback({ status: 'error', message: access.message });
        return socket.emit('error', { message: access.message });
      }

      socket.to(`order_${orderId}`).emit(eventName, payload);
      if (callback) callback({ status: 'success', orderId });
    };

    /**
     * Typing indicators (require active membership in the authorized order room)
     */
    socket.on('typing', async ({ orderId } = {}, callback) => {
      try {
        await handleTypingEvent(
          orderId,
          'user_typing',
          { orderId, user: { _id: socket.user._id, name: socket.user.name } },
          callback
        );
      } catch (err) {
        console.error('typing error:', err);
        if (callback) callback({ status: 'error', message: 'Server error broadcasting typing indicator' });
      }
    });

    socket.on('stop_typing', async ({ orderId } = {}, callback) => {
      try {
        await handleTypingEvent(
          orderId,
          'user_stop_typing',
          { orderId, user: { _id: socket.user._id } },
          callback
        );
      } catch (err) {
        console.error('stop_typing error:', err);
        if (callback) callback({ status: 'error', message: 'Server error stopping typing indicator' });
      }
    });

    socket.on('disconnect', () => {
      // Clean up on disconnect
    });
  });

  return io;
};

const emitNotification = (recipientId, notificationData) => {
  if (ioInstance && recipientId) {
    ioInstance.to(`user_${recipientId.toString()}`).emit('new_notification', notificationData);
  }
};

const getIO = () => ioInstance;

module.exports = initSocket;
module.exports.initSocket = initSocket;
module.exports.emitNotification = emitNotification;
module.exports.getIO = getIO;
