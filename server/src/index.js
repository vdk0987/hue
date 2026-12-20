// quiet: suppress dotenv's startup banner so logs stay clean.
require('dotenv').config({ quiet: true });

const express = require('express');
const cors = require('cors');
const connectDB = require('./config/db');

const app = express();

// Browsers send Origin without a trailing slash, so normalize CLIENT_URL the same way.
const clientUrl = process.env.CLIENT_URL?.replace(/\/$/, '');
app.use(cors({ origin: clientUrl }));
// 2mb limit allows compressed JPEG data URLs (max 450000 chars) plus overhead.
app.use(express.json({ limit: '2mb' }));

app.get('/api/health', (req, res) => {
  res.json({ ok: true });
});

app.use('/api/auth', require('./routes/auth'));
app.use('/api/posts', require('./routes/posts'));

// Final error handler: every error is returned as { message }.
app.use((err, req, res, next) => {
  if (res.headersSent) return next(err);
  // Body-parser errors (e.g. bad JSON, payload too large) carry an HTTP status.
  const status = err.status || err.statusCode || 500;
  res.status(status).json({ message: err.message || 'Server error' });
});

const PORT = process.env.PORT || 5000;

async function start() {
  try {
    await connectDB();
    app.listen(PORT, () => console.log(`Server running on port ${PORT}`));
  } catch (err) {
    console.error('Failed to start server:', err.message);
    process.exit(1);
  }
}

start();
