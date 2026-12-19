const express = require('express');
const mongoose = require('mongoose');
const Post = require('../models/Post');
const { MOODS } = require('../constants');
const auth = require('../middleware/auth');

const router = express.Router();

const MAX_TEXT = 500;
const MAX_COMMENT = 300;
const MAX_IMAGE_CHARS = 450000;
const MAX_COMMENTS = 100;

// Every posts route requires a valid token.
router.use(auth);

function serialize(p, meId) {
  const likes = p.likes || [];
  return {
    id: p._id,
    author: { id: p.author._id, username: p.author.username, streak: p.author.streak },
    text: p.text, image: p.image, mood: p.mood, createdAt: p.createdAt,
    likeCount: likes.length,
    likedByMe: likes.some(l => String(l.userId) === String(meId)),
    likedBy: likes.slice(0, 2).map(l => l.username),
    commentCount: p.comments.length,
    comments: p.comments.map(c => ({ id: c._id, username: c.username, text: c.text, createdAt: c.createdAt })),
  };
}

// Loads a post with its author populated the way serialize() expects.
function loadPost(id) {
  return Post.findById(id).populate('author', 'username streak');
}

// GET /api/posts?cursor=<ISO date>&limit=10&mood=<optional>
router.get('/', async (req, res, next) => {
  try {
    const { cursor, limit: rawLimit, mood } = req.query;
    const filter = {};
    if (MOODS.includes(mood)) filter.mood = mood;
    // Only a parseable ISO date becomes a cursor bound; anything else is ignored.
    if (typeof cursor === 'string' && !Number.isNaN(new Date(cursor).getTime())) {
      filter.createdAt = { $lt: new Date(cursor) };
    }

    const limit = Math.min(Number(rawLimit) || 10, 20);
    // Fetch one extra row to detect whether another page exists.
    const results = await Post.find(filter)
      .sort({ createdAt: -1 })
      .limit(limit + 1)
      .populate('author', 'username streak');

    const hasMore = results.length > limit;
    const posts = results.slice(0, limit);
    const nextCursor = hasMore ? posts[posts.length - 1].createdAt.toISOString() : null;

    return res.json({
      posts: posts.map((p) => serialize(p, req.user._id)),
      nextCursor,
    });
  } catch (err) {
    return next(err);
  }
});

// POST /api/posts  { text?, image?, mood }
router.post('/', async (req, res, next) => {
  try {
    const { text: rawText, image: rawImage, mood: rawMood } = req.body || {};
    // Non-string text/image values are treated as absent.
    const text = typeof rawText === 'string' ? rawText.trim() : '';
    const image = typeof rawImage === 'string' ? rawImage : '';

    if (!text && !image) {
      return res.status(400).json({ message: 'Post needs text or an image' });
    }
    if (text.length > MAX_TEXT) {
      return res.status(400).json({ message: `Text must be at most ${MAX_TEXT} characters` });
    }
    if (image && !image.startsWith('data:image/')) {
      return res.status(400).json({ message: 'Image must be a data URL starting with data:image/' });
    }
    if (image.length > MAX_IMAGE_CHARS) {
      return res.status(400).json({ message: `Image must be at most ${MAX_IMAGE_CHARS} characters` });
    }
    // Missing mood falls back to the schema default.
    const mood = rawMood === undefined ? 'happy' : rawMood;
    if (!MOODS.includes(mood)) {
      return res.status(400).json({ message: 'Invalid mood' });
    }

    const created = await Post.create({ author: req.user._id, text, image, mood });

    // Streak: +1 if the user also posted yesterday (UTC), else reset to 1; once per day.
    const user = req.user;
    const today = new Date().toISOString().slice(0, 10);
    const yesterday = new Date(Date.now() - 86400000).toISOString().slice(0, 10);
    if (user.lastPostDay !== today) {
      user.streak = user.lastPostDay === yesterday ? user.streak + 1 : 1;
      user.lastPostDay = today;
      await user.save();
    }

    const post = await loadPost(created._id);
    return res.status(201).json({
      post: serialize(post, user._id),
      user: { id: user._id, username: user.username, email: user.email, streak: user.streak },
    });
  } catch (err) {
    return next(err);
  }
});

// POST /api/posts/:id/like  (toggles the current user's like)
router.post('/:id/like', async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({ message: 'Invalid post id' });
    }

    // Step 1: remove the like if it exists. Step 2: otherwise add it, guarded so a
    // concurrent request cannot create a duplicate like for the same user.
    const removed = await Post.findOneAndUpdate(
      { _id: id, 'likes.userId': req.user._id },
      { $pull: { likes: { userId: req.user._id } } }
    );
    if (!removed) {
      await Post.updateOne(
        { _id: id, 'likes.userId': { $ne: req.user._id } },
        { $push: { likes: { userId: req.user._id, username: req.user.username } } }
      );
    }

    const post = await loadPost(id);
    if (!post) {
      return res.status(404).json({ message: 'Post not found' });
    }
    return res.json({ post: serialize(post, req.user._id) });
  } catch (err) {
    return next(err);
  }
});

// POST /api/posts/:id/comments  { text }
router.post('/:id/comments', async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({ message: 'Invalid post id' });
    }

    const text = typeof req.body?.text === 'string' ? req.body.text.trim() : '';
    if (!text) {
      return res.status(400).json({ message: 'Comment text is required' });
    }
    if (text.length > MAX_COMMENT) {
      return res.status(400).json({ message: `Comment must be at most ${MAX_COMMENT} characters` });
    }

    const existing = await Post.findById(id);
    if (!existing) {
      return res.status(404).json({ message: 'Post not found' });
    }
    if (existing.comments.length >= MAX_COMMENTS) {
      return res.status(400).json({ message: `A post can have at most ${MAX_COMMENTS} comments` });
    }

    await Post.updateOne(
      { _id: id },
      { $push: { comments: { userId: req.user._id, username: req.user.username, text } } }
    );

    const post = await loadPost(id);
    return res.status(201).json({ post: serialize(post, req.user._id) });
  } catch (err) {
    return next(err);
  }
});

module.exports = router;
