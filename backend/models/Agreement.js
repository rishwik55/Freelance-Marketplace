const mongoose = require('mongoose');

const agreementSchema = new mongoose.Schema({
  project: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Project',
    required: [true, 'Project reference is required']
  },
  offer: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Offer',
    required: [true, 'Offer reference is required']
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

  // Frozen agreed terms (snapshot at acceptance time)
  agreedPrice: {
    type: Number,
    required: [true, 'Agreed price is required'],
    min: [1, 'Agreed price must be a positive number']
  },
  agreedDeliveryTime: {
    type: Number,
    required: [true, 'Agreed delivery time is required'],
    min: [1, 'Delivery time must be at least 1 day']
  },
  title: {
    type: String,
    required: [true, 'Title is required'],
    trim: true
  },
  description: {
    type: String,
    required: [true, 'Description is required']
  },
  category: {
    type: String,
    required: [true, 'Category is required'],
    trim: true
  },
  requiredSkills: {
    type: [String],
    default: []
  },
  requirements: {
    type: [String],
    default: []
  },

  // Agreement lifecycle
  status: {
    type: String,
    required: true,
    enum: {
      values: ['active', 'completed', 'cancelled'],
      message: 'Status must be active, completed, or cancelled'
    },
    default: 'active'
  }
}, {
  timestamps: true
});

// Unique constraint: one agreement per project
agreementSchema.index({ project: 1 }, { unique: true });

// Unique constraint: one agreement per offer
agreementSchema.index({ offer: 1 }, { unique: true });

module.exports = mongoose.model('Agreement', agreementSchema);
