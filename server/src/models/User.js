const mongoose = require('mongoose');

const userSchema = new mongoose.Schema(
  {
    username: {
      type: String,
      required: true,
      unique: true,
      trim: true,
      minlength: 3,
      maxlength: 20,
      match: /^[a-zA-Z0-9_]+$/,
    },
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
    },
    // Stores the bcrypt hash; hashing happens in the auth route.
    password: { type: String },
    streak: { type: Number, default: 0 },
    // Last UTC day the user posted, as 'YYYY-MM-DD'; '' means never posted.
    lastPostDay: { type: String, default: '' },
  },
  { timestamps: true }
);

module.exports = mongoose.model('User', userSchema);
