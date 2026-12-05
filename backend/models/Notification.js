const mongoose = require('mongoose');

const notificationSchema = new mongoose.Schema({
  recipient: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: [true, 'Recipient is required']
  },
  type: {
    type: String,
    required: [true, 'Notification type is required'],
    enum: [
      'proposal_submitted',
      'offer_accepted',
      'work_submitted',
      'revision_requested',
      'work_approved',
      'change_request_created',
      'change_request_responded',
      'dispute_raised',
      'dispute_resolved',
      'review_received',
      'message_received',
      'system'
    ]
  },
  message: {
    type: String,
    required: [true, 'Notification message is required'],
    trim: true,
    maxlength: [500, 'Message cannot exceed 500 characters']
  },
  link: {
    type: String,
    default: '',
    trim: true
  },
  isRead: {
    type: Boolean,
    default: false
  }
}, {
  timestamps: true
});

// Index for high-performance notification feeds and unread count filtering
notificationSchema.index({ recipient: 1, isRead: 1, createdAt: -1 });

module.exports = mongoose.model('Notification', notificationSchema);
