import mongoose from 'mongoose';

const teamSchema = new mongoose.Schema({
  name: {
    type: String,
    required: true
  },
  designation: {
    type: String,
    required: true
  },
  quote: {
    type: String,
    required: true
  },
  src: {
    type: String,
    default: ''
  }
}, {
  timestamps: true
});

export default mongoose.model('Team', teamSchema);

