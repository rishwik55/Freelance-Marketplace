const Notification = require('../models/Notification');
const { emitNotification } = require('./socketHandler');

/**
 * Creates and persists a notification, then broadcasts it to the recipient's live socket.
 * 
 * @param {Object} params
 * @param {string|mongoose.Types.ObjectId} params.recipient - User ID of notification recipient
 * @param {string} params.type - Notification type enum
 * @param {string} params.message - Human-readable notification message
 * @param {string} [params.link] - Target frontend navigation link
 * @returns {Promise<Notification|null>}
 */
const createNotification = async ({ recipient, type, message, link = '' }) => {
  try {
    if (!recipient || !type || !message) {
      console.warn('createNotification missing required fields:', { recipient, type, message });
      return null;
    }

    const notification = new Notification({
      recipient,
      type,
      message: String(message).trim(),
      link: link ? String(link).trim() : '',
      isRead: false
    });

    await notification.save();

    // Broadcast over WebSocket if recipient is online
    emitNotification(recipient, {
      _id: notification._id,
      recipient: notification.recipient,
      type: notification.type,
      message: notification.message,
      link: notification.link,
      isRead: notification.isRead,
      createdAt: notification.createdAt
    });

    return notification;
  } catch (error) {
    console.error('createNotification Error:', error);
    return null;
  }
};

module.exports = createNotification;
