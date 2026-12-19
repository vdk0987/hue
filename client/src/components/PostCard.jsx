import { MOODS, moodGradient } from '../moods';
import { timeAgo } from '../utils';

// Deterministic avatar color: the username's character-code sum picks one of the six mood gradients.
function avatarGradient(username) {
  const sum = [...username].reduce((total, ch) => total + ch.charCodeAt(0), 0);
  return moodGradient(MOODS[sum % MOODS.length].key);
}

// onChange(updatedPost) is wired to the like/comment actions in a later step.
export default function PostCard({ post }) {
  const { author } = post;
  const mood = MOODS.find((m) => m.key === post.mood) || MOODS[0];
  // Signature gradient block: text-only posts are painted in their mood's gradient.
  const gradientStyle = {
    background: moodGradient(post.mood),
    color: post.mood === 'moody' ? '#FFFFFF' : 'var(--ink)',
  };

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
        {/* Placeholder buttons: real like/comment actions arrive later. */}
        <button type="button" className="post-action" disabled aria-label="Likes">
          ♥ {post.likeCount}
        </button>
        <button type="button" className="post-action" disabled aria-label="Comments">
          💬 {post.commentCount}
        </button>
      </footer>
    </article>
  );
}
