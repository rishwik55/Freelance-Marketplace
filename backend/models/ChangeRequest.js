const mongoose = require('mongoose');

const changeRequestSchema = new mongoose.Schema({
  order: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Order',
    required: [true, 'Order reference is required']
  },
  requestedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: [true, 'User reference who requested the change is required']
  },
  description: {
    type: String,
    required: [true, 'Description of the requested change is required'],
    trim: true
  },
  reason: {
    type: String,
    required: [true, 'Reason for the change is required'],
    trim: true
  },
  previousAmount: {
    type: Number,
    required: [true, 'Previous order amount is required']
  },
  proposedAmount: {
    type: Number,
    required: [true, 'Proposed order amount is required'],
    min: [1, 'Proposed amount must be a positive number']
  },
  previousDeliveryTime: {
    type: Number,
    required: [true, 'Previous delivery time is required']
  },
  proposedDeliveryTime: {
    type: Number,
    required: [true, 'Proposed delivery time is required'],
    min: [1, 'Proposed delivery time must be at least 1 day']
  },
  status: {
    type: String,
    required: true,
    enum: {
      values: ['pending', 'accepted', 'rejected'],
      message: 'Status must be pending, accepted, or rejected'
    },
    default: 'pending'
  }
}, {
  timestamps: true
});

module.exports = mongoose.model('ChangeRequest', changeRequestSchema);
