// Compact relative time: 'just now', '5m', '3h', '2d', or a short date after 7 days.
export function timeAgo(dateString) {
  const seconds = Math.floor((Date.now() - new Date(dateString).getTime()) / 1000);

  if (seconds < 60) return 'just now';
  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return `${minutes}m`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h`;
  const days = Math.floor(hours / 24);
  if (days < 7) return `${days}d`;

  // After a week, a short date like 'Jan 5' is easier to read than a day count.
  return new Date(dateString).toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
}
