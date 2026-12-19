const mongoose = require('mongoose');

// Connect to MongoDB using MONGO_URI; throws on failure so the caller can exit.
async function connectDB() {
  await mongoose.connect(process.env.MONGO_URI);
  console.log('MongoDB connected');
}

module.exports = connectDB;
