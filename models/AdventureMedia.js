const mongoose = require('mongoose');

const adventureMediaSchema = new mongoose.Schema({
  title: {
    type: String,
    required: [true, 'Please add a title'],
    trim: true,
    maxlength: [100, 'Title cannot be more than 100 characters']
  },
  type: {
    type: String,
    required: [true, 'Please specify type (image/video)'],
    enum: ['image', 'video'],
    lowercase: true
  },
  fileId: {
    type: mongoose.Schema.Types.ObjectId,
    required: true,
    ref: 'fs.files'
  },
  filename: {
    type: String,
    required: true
  },
  contentType: {
    type: String,
    required: true
  },
  size: {
    type: Number,
    required: true
  },
  url: {
    type: String,
    get: function() {
      return `/api/media/file/${this.fileId}`;
    }
  },
  createdAt: {
    type: Date,
    default: Date.now
  }
}, {
  toJSON: { getters: true },
  toObject: { getters: true }
});

module.exports = mongoose.model('AdventureMedia', adventureMediaSchema);