import { MOODS } from '../moods';

// value is the active mood key, or '' for "All".
export default function MoodFilter({ value, onChange }) {
  return (
    <div className="mood-filter">
      <button
        type="button"
        className={`chip${value === '' ? ' active' : ''}`}
        aria-pressed={value === ''}
        onClick={() => onChange('')}
      >
        All
      </button>
      {MOODS.map((m) => (
        <button
          key={m.key}
          type="button"
          className={`chip${value === m.key ? ' active' : ''}`}
          aria-pressed={value === m.key}
          onClick={() => onChange(m.key)}
        >
          {m.emoji} {m.label}
        </button>
      ))}
    </div>
  );
}
