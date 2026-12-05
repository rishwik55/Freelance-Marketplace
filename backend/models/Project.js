const mongoose = require('mongoose');

const projectSchema = new mongoose.Schema({
  client: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: [true, 'Client reference is required']
  },
  title: {
    type: String,
    required: [true, 'Project title is required'],
    trim: true,
    minlength: [5, 'Title must be at least 5 characters long']
  },
  description: {
    type: String,
    required: [true, 'Project description is required'],
    minlength: [20, 'Description must be at least 20 characters long']
  },
  category: {
    type: String,
    required: [true, 'Category is required'],
    trim: true
  },
  requiredSkills: {
    type: [String],
    default: [],
    validate: {
      validator: function(v) {
        return Array.isArray(v) && v.every(skill => typeof skill === 'string');
      },
      message: 'Skills must be an array of strings'
    }
  },
  requirements: {
    type: [String],
    default: [],
    validate: {
      validator: function(v) {
        return Array.isArray(v) && v.every(req => typeof req === 'string');
      },
      message: 'Requirements must be an array of strings'
    }
  },
  budget: {
    type: Number,
    required: [true, 'Budget is required'],
    min: [1, 'Budget must be a positive number greater than 0']
  },
  deadline: {
    type: Date,
    required: [true, 'Deadline is required'],
    validate: {
      validator: function(value) {
        return value > new Date();
      },
      message: 'Deadline must be in the future'
    }
  },
  status: {
    type: String,
    required: true,
    enum: {
      values: ['open', 'closed'],
      message: 'Status must be open or closed'
    },
    default: 'open'
  }
}, {
  timestamps: true
});

module.exports = mongoose.model('Project', projectSchema);
