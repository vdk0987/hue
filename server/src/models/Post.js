const mongoose = require('mongoose');
const { MOODS } = require('../constants');

// Comments get an implicit _id so they can be serialized with an `id`.
const commentSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId },
  username: { type: String },
  text: { type: String, required: true, maxlength: 300 },
  createdAt: { type: Date, default: Date.now },
});

const postSchema = new mongoose.Schema(
  {
    author: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    text: { type: String, trim: true, maxlength: 500, default: '' },
    // Compressed JPEG data URL (data:image/...), validated in the posts route.
    image: { type: String, default: '' },
    mood: { type: String, enum: MOODS, default: 'happy' },
    likes: [
      {
        _id: false,
        userId: { type: mongoose.Schema.Types.ObjectId },
        username: { type: String },
      },
    ],
    comments: [commentSchema],
  },
  { timestamps: true }
);

// Feed is read newest-first with cursor pagination.
postSchema.index({ createdAt: -1 });

module.exports = mongoose.model('Post', postSchema);
