import { useRef, useState } from 'react';
import api from '../api';
import { useAuth } from '../AuthContext';
import { MOODS, moodGradient } from '../moods';
import { compressImage } from '../utils/compressImage';

const MAX_TEXT = 500;
const MAX_IMAGE_CHARS = 450000;

export default function Composer({ onCreated }) {
  const { user, setUser } = useAuth();
  const fileInputRef = useRef(null);
  const [text, setText] = useState('');
  const [mood, setMood] = useState('happy');
  const [image, setImage] = useState('');
  const [error, setError] = useState('');
  const [posting, setPosting] = useState(false);

  // Signature live preview: with text and no image, the textarea area takes the mood gradient.
  const previewing = text.trim().length > 0 && !image;
  const previewStyle = previewing
    ? { background: moodGradient(mood), color: mood === 'moody' ? '#FFFFFF' : 'var(--ink)' }
    : undefined;

  const canPost = (text.trim().length > 0 || Boolean(image)) && !posting;

  async function handleFileChange(e) {
    const file = e.target.files?.[0];
    // Clear the input so picking the same file again still fires onChange.
    e.target.value = '';
    if (!file) return;

    if (!file.type.startsWith('image/')) {
      setError('Only images are allowed');
      return;
    }

    setError('');
    try {
      let dataUrl = await compressImage(file);
      // One retry at a smaller size/quality before giving up.
      if (dataUrl.length > MAX_IMAGE_CHARS) {
        dataUrl = await compressImage(file, 560, 0.55);
      }
      if (dataUrl.length > MAX_IMAGE_CHARS) {
        setError('Image too large, try another');
        return;
      }
      setImage(dataUrl);
    } catch (err) {
      setError(err.message || 'Something went wrong');
    }
  }

  async function handleSubmit(e) {
    e.preventDefault();
    if (!canPost) return;

    setError('');
    setPosting(true);
    try {
      const res = await api.post('/posts', { text: text.trim(), image, mood });
      // Reset the form to its defaults after a successful post.
      setText('');
      setImage('');
      setMood('happy');
      setUser(res.data.user); // refresh the streak shown in the top bar
      onCreated(res.data.post);
    } catch (err) {
      setError(err.response?.data?.message || 'Something went wrong');
    } finally {
      setPosting(false);
    }
  }

  return (
    <form className="composer" onSubmit={handleSubmit}>
      <div className="composer-text" style={previewStyle}>
        <textarea
          name="text"
          placeholder={`How are you feeling, ${user?.username}?`}
          maxLength={MAX_TEXT}
          value={text}
          onChange={(e) => setText(e.target.value)}
        />
        <span className="composer-count">
          {text.length}/{MAX_TEXT}
        </span>
      </div>

      <div className="mood-row">
        {MOODS.map((m) => (
          <button
            key={m.key}
            type="button"
            className={`mood-btn${mood === m.key ? ' selected' : ''}`}
            style={mood === m.key ? { background: moodGradient(m.key) } : undefined}
            title={m.label}
            aria-label={m.label}
            aria-pressed={mood === m.key}
            onClick={() => setMood(m.key)}
          >
            <span>{m.emoji}</span>
          </button>
        ))}
      </div>

      {image && (
        <div className="composer-preview">
          <img src={image} alt="Selected preview" />
          <button type="button" className="remove-img" aria-label="Remove image" onClick={() => setImage('')}>
            ✕
          </button>
        </div>
      )}

      {error && (
        <p className="error" role="alert">
          {error}
        </p>
      )}

      <div className="composer-actions">
        <button type="button" className="photo-btn" onClick={() => fileInputRef.current?.click()}>
          Add photo
        </button>
        <input ref={fileInputRef} type="file" accept="image/*" hidden onChange={handleFileChange} />
        <button type="submit" className="btn btn-primary post-btn" disabled={!canPost}>
          Post
        </button>
      </div>
    </form>
  );
}
