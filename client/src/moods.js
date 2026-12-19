// Mood palette from the design spec: [from, to] gradient stops per mood key.
const GRADIENT_STOPS = {
  happy: ['#FFD36E', '#FF9A5A'],
  calm: ['#7FD6D0', '#5B8DEF'],
  hyped: ['#FF6B8A', '#FF3D3D'],
  moody: ['#6C5CE7', '#2D1E5F'],
  grateful: ['#A8E063', '#56AB2F'],
  sleepy: ['#C3B8FF', '#8E9AAF'],
};

export const MOODS = [
  { key: 'happy', emoji: '😄', label: 'Happy' },
  { key: 'calm', emoji: '😌', label: 'Calm' },
  { key: 'hyped', emoji: '🔥', label: 'Hyped' },
  { key: 'moody', emoji: '🌙', label: 'Moody' },
  { key: 'grateful', emoji: '🌿', label: 'Grateful' },
  { key: 'sleepy', emoji: '😴', label: 'Sleepy' },
];

// CSS gradient for a mood; unknown keys fall back to the default 'happy' stops.
export function moodGradient(key) {
  const [from, to] = GRADIENT_STOPS[key] || GRADIENT_STOPS.happy;
  return `linear-gradient(135deg, ${from}, ${to})`;
}
