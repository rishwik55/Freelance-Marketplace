const mongoose = require('mongoose');

const gigSchema = new mongoose.Schema({
  freelancer: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: [true, 'Freelancer reference is required']
  },
  title: {
    type: String,
    required: [true, 'Gig title is required'],
    trim: true,
    minlength: [5, 'Title must be at least 5 characters long']
  },
  description: {
    type: String,
    required: [true, 'Description is required'],
    minlength: [15, 'Description must be at least 15 characters long']
  },
  category: {
    type: String,
    required: [true, 'Category is required'],
    trim: true
  },
  skills: {
    type: [String],
    default: [],
    validate: {
      validator: function(v) {
        return Array.isArray(v) && v.every(s => typeof s === 'string');
      },
      message: 'Skills must be an array of strings'
    }
  },
  price: {
    type: Number,
    required: [true, 'Starting price is required'],
    min: [1, 'Price must be a positive number']
  },
  deliveryTime: {
    type: Number,
    required: [true, 'Delivery time (days) is required'],
    min: [1, 'Delivery time must be at least 1 day']
  },
  images: {
    type: [String],
    default: []
  },
  status: {
    type: String,
    required: true,
    enum: {
      values: ['active', 'inactive'],
      message: 'Status must be active or inactive'
    },
    default: 'active'
  },
  rating: {
    type: Number,
    default: 0
  },
  reviewCount: {
    type: Number,
    default: 0
  }
}, {
  timestamps: true
});

module.exports = mongoose.model('Gig', gigSchema);
