import mongoose from 'mongoose';

const projectSectionSchema = new mongoose.Schema({
  title: {
    type: String,
    required: true
  },
  content: {
    type: mongoose.Schema.Types.Mixed, // Can be String or Array
    required: true
  }
}, { _id: false });

const projectSchema = new mongoose.Schema({
  title: {
    type: String,
    required: true
  },
  subtitle: {
    type: String,
    default: ''
  },
  imageUrl: {
    type: String,
    default: ''
  },
  sections: {
    type: [projectSectionSchema],
    default: []
  }
}, {
  timestamps: true
});

export default mongoose.model('Project', projectSchema);

