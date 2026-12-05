const mongoose = require('mongoose');
const crypto = require('crypto');

const paymentSchema = new mongoose.Schema({
  order: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Order',
    required: [true, 'Order reference is required']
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
    required: [true, 'Payment amount is required'],
    min: [1, 'Amount must be a positive number']
  },
  status: {
    type: String,
    required: true,
    enum: {
      values: ['pending', 'held', 'released', 'refunded'],
      message: 'Status must be pending, held, released, or refunded'
    },
    default: 'pending'
  },
  paymentMethod: {
    type: String,
    default: 'simulated',
    trim: true
  },
  transactionId: {
    type: String,
    unique: true,
    required: true
  }
}, {
  timestamps: true
});

// One payment per order
paymentSchema.index({ order: 1 }, { unique: true });

// Generate a simulated transaction ID
paymentSchema.statics.generateTransactionId = function () {
  const hex = crypto.randomBytes(4).toString('hex').toUpperCase();
  return `SIM-${hex}`;
};

module.exports = mongoose.model('Payment', paymentSchema);
