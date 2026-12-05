const mongoose = require('mongoose');

const workSubmissionSchema = new mongoose.Schema({
  order: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Order',
    required: [true, 'Order reference is required']
  },
  freelancer: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: [true, 'Freelancer reference is required']
  },
  submissionMessage: {
    type: String,
    required: [true, 'Submission message is required'],
    trim: true,
    minlength: [10, 'Submission message must be at least 10 characters long']
  },
  files: {
    type: [String],
    default: []
  },
  status: {
    type: String,
    required: true,
    enum: {
      values: ['pending', 'approved', 'revision_requested'],
      message: 'Status must be pending, approved, or revision_requested'
    },
    default: 'pending'
  },
  submittedAt: {
    type: Date,
    default: Date.now
  },
  reviewedAt: {
    type: Date
  },
  reviewMessage: {
    type: String,
    trim: true
  }
}, {
  timestamps: true
});

module.exports = mongoose.model('WorkSubmission', workSubmissionSchema);
