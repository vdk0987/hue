import { useEffect, useRef, useState } from 'react';
import api from '../api';
import { useAuth } from '../AuthContext';
import { MOODS, moodGradient } from '../moods';
import { timeAgo } from '../utils';

// Deterministic avatar color: the username's character-code sum picks one of the six mood gradients.
function avatarGradient(username) {
  const sum = [...username].reduce((total, ch) => total + ch.charCodeAt(0), 0);
  return moodGradient(MOODS[sum % MOODS.length].key);
}

export default function PostCard({ post, onChange }) {
  const { author } = post;
  const { user } = useAuth();
  const mood = MOODS.find((m) => m.key === post.mood) || MOODS[0];
  // Signature gradient block: text-only posts are painted in their mood's gradient.
  const gradientStyle = {
    background: moodGradient(post.mood),
    color: post.mood === 'moody' ? '#FFFFFF' : 'var(--ink)',
  };

  const [pop, setPop] = useState(false); // heart animation runs for 300ms after liking
  const popTimer = useRef(null);
  const likePending = useRef(false); // blocks double-clicks while the like request is in flight

  const [showComments, setShowComments] = useState(false);
  const [showAll, setShowAll] = useState(false);
  const [commentText, setCommentText] = useState('');
  const [sending, setSending] = useState(false);
  const [commentError, setCommentError] = useState('');

  useEffect(() => () => clearTimeout(popTimer.current), []);

  async function toggleLike() {
    if (likePending.current) return;
    likePending.current = true;
    const prev = post;
    // flip locally first
    onChange({ ...post, likedByMe: !post.likedByMe, likeCount: post.likeCount + (post.likedByMe ? -1 : 1) });
    if (!post.likedByMe) {
      setPop(true);
      clearTimeout(popTimer.current);
      popTimer.current = setTimeout(() => setPop(false), 300);
    }
    try {
      const { data } = await api.post(`/posts/${post.id}/like`);
      onChange(data.post);
    } catch {
      onChange(prev);
    } finally {
      likePending.current = false;
    }
  }

  async function sendComment(e) {
    e.preventDefault(); // Enter inside the input also submits the form
    const text = commentText.trim();
    if (!text || sending) return;
    setSending(true);
    setCommentError('');
    try {
      const { data } = await api.post(`/posts/${post.id}/comments`, { text });
      onChange(data.post);
      setCommentText('');
    } catch (err) {
      setCommentError(err.response?.data?.message || 'Something went wrong');
    } finally {
      setSending(false);
    }
  }

  const comments = post.comments || [];
  const visibleComments = showAll ? comments : comments.slice(-3); // newest three
  // Optimistic likes briefly leave likedBy stale, so fold the current user in or out.
  let likedNames = post.likedBy || [];
  if (user?.username) {
    if (post.likedByMe && !likedNames.includes(user.username)) likedNames = [...likedNames, user.username];
    if (!post.likedByMe) likedNames = likedNames.filter((name) => name !== user.username);
  }
  likedNames = likedNames.slice(0, 2); // the API only names the first two likers
  const otherLikes = post.likeCount - likedNames.length;

  return (
    <article className="post-card">
      <header className="post-head">
        <div className="avatar" style={{ background: avatarGradient(author.username) }}>
          {author.username[0].toUpperCase()}
        </div>
        <div className="post-meta">
          <div className="post-user">
            <span className="post-username">{author.username}</span>
            {author.streak >= 2 && <span className="streak-pill">🔥 {author.streak}</span>}
          </div>
          <span className="post-time">{timeAgo(post.createdAt)}</span>
        </div>
        <span className="mood-chip">
          {mood.emoji} {mood.label}
        </span>
      </header>

      {post.image ? (
        <>
          <img className="post-image" src={post.image} alt="" />
          {post.text && <p className="post-text">{post.text}</p>}
        </>
      ) : (
        post.text && (
          <div className="post-gradient" style={gradientStyle}>
            {post.text}
          </div>
        )
      )}

      <footer className="post-foot">
        <button
          type="button"
          className={`post-action${post.likedByMe ? ' liked' : ''}${pop ? ' pop' : ''}`}
          onClick={toggleLike}
          aria-pressed={post.likedByMe}
          aria-label={post.likedByMe ? 'Unlike' : 'Like'}
        >
          {post.likedByMe ? '♥' : '♡'} {post.likeCount}
        </button>
        <button
          type="button"
          className="post-action"
          onClick={() => setShowComments((open) => !open)}
          aria-expanded={showComments}
          aria-label="Comments"
        >
          💬 {post.commentCount}
        </button>
      </footer>

      {post.likeCount > 0 && (
        <p className="liked-by">
          Liked by {likedNames.join(', ')}
          {otherLikes > 0 && ` and ${otherLikes} others`}
        </p>
      )}

      {showComments && (
        <section className="comments" aria-label="Comments">
          {comments.length > 3 && !showAll && (
            <button type="button" className="view-comments" onClick={() => setShowAll(true)}>
              View all {comments.length} comments
            </button>
          )}
          <div className="comment-list">
            {visibleComments.map((c) => (
              <p className="comment" key={c.id}>
                <span className="comment-user">{c.username}</span>
                <span className="comment-text">{c.text}</span>
                <span className="comment-time">{timeAgo(c.createdAt)}</span>
              </p>
            ))}
          </div>
          <form className="comment-form" onSubmit={sendComment}>
            <input
              className="comment-input"
              type="text"
              placeholder="Add a comment…"
              aria-label="Add a comment"
              maxLength={300}
              value={commentText}
              onChange={(e) => setCommentText(e.target.value)}
            />
            <button type="submit" className="comment-send" disabled={sending}>
              Send
            </button>
          </form>
          {commentError && (
            <p className="error comment-error" role="alert">
              {commentError}
            </p>
          )}
        </section>
      )}
    </article>
  );
}
