import mongoose from 'mongoose';

const resourceSchema = new mongoose.Schema({
  name: {
    type: String,
    required: true
  },
  type: {
    type: String,
    required: true
  },
  size: {
    type: String,
    default: '0 MB'
  },
  category: {
    type: String,
    required: true
  },
  uploadDate: {
    type: String,
    default: new Date().toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' })
  },
  uploadedBy: {
    type: String,
    default: 'Admin'
  },
  downloads: {
    type: Number,
    default: 0
  },
  description: {
    type: String,
    default: ''
  },
  fileUrl: {
    type: String,
    default: ''
  }
}, {
  timestamps: true
});

export default mongoose.model('Resource', resourceSchema);

