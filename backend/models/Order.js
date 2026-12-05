const mongoose = require('mongoose');

const orderSchema = new mongoose.Schema({
  agreement: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Agreement',
    required: [true, 'Agreement reference is required']
  },
  project: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Project',
    required: [true, 'Project reference is required']
  },
  client: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: [true, 'Client reference is required']
  },
  freelancer: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: [true, 'Freelancer reference is required']
  },
  amount: {
    type: Number,
    required: [true, 'Order amount is required'],
    min: [1, 'Amount must be a positive number']
  },
  deliveryTime: {
    type: Number,
    required: [true, 'Delivery time is required'],
    min: [1, 'Delivery time must be at least 1 day']
  },
  status: {
    type: String,
    required: true,
    enum: {
      values: ['pending', 'in_progress', 'submitted', 'completed', 'cancelled', 'disputed'],
      message: 'Status must be pending, in_progress, submitted, completed, cancelled, or disputed'
    },
    default: 'pending'
  }
}, {
  timestamps: true
});

// One order per agreement
orderSchema.index({ agreement: 1 }, { unique: true });

module.exports = mongoose.model('Order', orderSchema);
