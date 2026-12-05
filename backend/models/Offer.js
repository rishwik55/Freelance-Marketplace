const mongoose = require('mongoose');

const offerSchema = new mongoose.Schema({
  project: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Project',
    required: [true, 'Project reference is required']
  },
  freelancer: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: [true, 'Freelancer reference is required']
  },
  proposedPrice: {
    type: Number,
    required: [true, 'Proposed price is required'],
    min: [1, 'Proposed price must be a positive number']
  },
  proposedDeliveryTime: {
    type: Number,
    required: [true, 'Proposed delivery time is required'],
    min: [1, 'Delivery time must be at least 1 day']
  },
  proposalMessage: {
    type: String,
    required: [true, 'Proposal message is required'],
    trim: true,
    minlength: [10, 'Proposal message must be at least 10 characters']
  },
  status: {
    type: String,
    required: true,
    enum: {
      values: ['pending', 'accepted', 'rejected', 'withdrawn'],
      message: 'Status must be pending, accepted, rejected, or withdrawn'
    },
    default: 'pending'
  }
}, {
  timestamps: true
});

// Compound index: Freelancer can only have one pending offer per project
offerSchema.index({ project: 1, freelancer: 1 });

module.exports = mongoose.model('Offer', offerSchema);
