const Notification = require('../models/Notification');

const isValidObjectId = (id) => /^[0-9a-fA-F]{24}$/.test(String(id));

/**
 * GET /api/notifications
 * Retrieve all notifications for the authenticated user.
 */
const getNotifications = async (req, res) => {
  try {
    const userId = req.user._id;

    const [notifications, unreadCount] = await Promise.all([
      Notification.find({ recipient: userId })
        .sort({ createdAt: -1 })
        .limit(50)
        .lean(),
      Notification.countDocuments({ recipient: userId, isRead: false })
    ]);

    return res.status(200).json({
      status: 'success',
      notifications,
      unreadCount,
      count: notifications.length
    });
  } catch (error) {
    console.error('getNotifications Error:', error);
    return res.status(500).json({ message: 'Server error while fetching notifications.' });
  }
};

/**
 * PATCH /api/notifications/:id/read
 * Mark a single notification as read.
 */
const markAsRead = async (req, res) => {
  try {
    const { id } = req.params;
    if (!id || !isValidObjectId(id)) {
      return res.status(400).json({ message: 'Invalid notification ID format.' });
    }

    const notification = await Notification.findById(id);
    if (!notification) {
      return res.status(404).json({ message: 'Notification not found.' });
    }

    // Security check: User can only mark their own notification as read
    if (notification.recipient.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: 'Forbidden: You cannot modify another user\'s notification.' });
    }

    if (!notification.isRead) {
      notification.isRead = true;
      await notification.save();
    }

    const unreadCount = await Notification.countDocuments({ recipient: req.user._id, isRead: false });

    return res.status(200).json({
      status: 'success',
      message: 'Notification marked as read.',
      notification,
      unreadCount
    });
  } catch (error) {
    console.error('markAsRead Error:', error);
    return res.status(500).json({ message: 'Server error while updating notification.' });
  }
};

/**
 * PATCH /api/notifications/read-all
 * Mark all notifications for the authenticated user as read.
 */
const markAllAsRead = async (req, res) => {
  try {
    const userId = req.user._id;

    const result = await Notification.updateMany(
      { recipient: userId, isRead: false },
      { $set: { isRead: true } }
    );

    return res.status(200).json({
      status: 'success',
      message: 'All notifications marked as read.',
      updatedCount: result.modifiedCount || 0,
      unreadCount: 0
    });
  } catch (error) {
    console.error('markAllAsRead Error:', error);
    return res.status(500).json({ message: 'Server error while updating notifications.' });
  }
};

module.exports = {
  getNotifications,
  markAsRead,
  markAllAsRead
};
