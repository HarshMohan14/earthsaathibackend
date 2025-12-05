import mongoose from 'mongoose';

const userSchema = new mongoose.Schema({
  name: {
    type: String,
    required: true
  },
  email: {
    type: String,
    required: true,
    unique: true,
    lowercase: true,
    trim: true
  },
  password: {
    type: String,
    required: true,
    minlength: 6
  },
  role: {
    type: String,
    enum: ['Admin', 'Moderator', 'User'],
    default: 'User'
  },
  status: {
    type: String,
    enum: ['Active', 'Inactive', 'Pending'],
    default: 'Active'
  },
  phone: {
    type: String,
    default: ''
  },
  lastLogin: {
    type: Date,
    default: null
  },
  joinDate: {
    type: Date,
    default: Date.now
  }
}, {
  timestamps: true
});

// Generate avatar initials
userSchema.virtual('avatar').get(function() {
  const names = this.name.split(' ');
  if (names.length >= 2) {
    return (names[0][0] + names[1][0]).toUpperCase();
  }
  return this.name.substring(0, 2).toUpperCase();
});

// Ensure virtuals are included in JSON
userSchema.set('toJSON', { virtuals: true });

export default mongoose.model('User', userSchema);

