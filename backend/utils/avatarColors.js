const AVATAR_COLORS = [
  '#2563EB', // Royal Blue (TaskPlanet vibe)
  '#0EA5E9', // Sky Blue
  '#4F46E5', // Indigo
  '#7C3AED', // Violet
  '#0D9488', // Teal
  '#059669', // Emerald
  '#D97706', // Amber
  '#E11D48', // Rose
];

/**
 * Deterministically picks a vibrant avatar background color from a username
 * so each user gets a consistent badge across the feed.
 */
function pickAvatarColor(seed = '') {
  let hash = 0;
  for (let i = 0; i < seed.length; i += 1) {
    hash = seed.charCodeAt(i) + ((hash << 5) - hash);
  }
  const index = Math.abs(hash) % AVATAR_COLORS.length;
  return AVATAR_COLORS[index];
}

module.exports = { AVATAR_COLORS, pickAvatarColor };
