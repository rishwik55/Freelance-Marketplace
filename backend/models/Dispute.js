const mongoose = require('mongoose');

const disputeSchema = new mongoose.Schema({
  order: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Order',
    required: [true, 'Order reference is required']
  },
  raisedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: [true, 'User reference raising the dispute is required']
  },
  reason: {
    type: String,
    required: [true, 'Dispute reason is required'],
    trim: true,
    minlength: [10, 'Reason must be at least 10 characters long']
  },
  gitRepoUrl: {
    type: String,
    required: [true, 'Git repository URL is required'],
    trim: true,
    validate: {
      validator: function(v) {
        return /^https?:\/\/[^\s/$.?#].[^\s]*$/i.test(v);
      },
      message: 'A valid HTTP or HTTPS Git repository URL is required'
    }
  },
  status: {
    type: String,
    required: true,
    enum: {
      values: ['open', 'resolved_released', 'resolved_refunded'],
      message: 'Status must be open, resolved_released, or resolved_refunded'
    },
    default: 'open'
  },
  adminNotes: {
    type: String,
    default: '',
    trim: true
  },
  resolvedAt: {
    type: Date
  }
}, {
  timestamps: true
});

module.exports = mongoose.model('Dispute', disputeSchema);
