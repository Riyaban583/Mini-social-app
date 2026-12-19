/**
 * Formats an ISO timestamp into a concise relative string (e.g. "2m ago", "3d ago").
 */
export function formatRelativeTime(dateInput) {
  if (!dateInput) return 'just now';
  const date = new Date(dateInput);
  const diffSeconds = Math.floor((Date.now() - date.getTime()) / 1000);

  if (diffSeconds < 10) return 'just now';
  if (diffSeconds < 60) return `${diffSeconds}s ago`;

  const diffMinutes = Math.floor(diffSeconds / 60);
  if (diffMinutes < 60) return `${diffMinutes}m ago`;

  const diffHours = Math.floor(diffMinutes / 60);
  if (diffHours < 24) return `${diffHours}h ago`;

  const diffDays = Math.floor(diffHours / 24);
  if (diffDays < 7) return `${diffDays}d ago`;

  return date.toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: date.getFullYear() !== new Date().getFullYear() ? 'numeric' : undefined,
  });
}

/**
 * Extracts up to two uppercase initials for user avatar circles.
 */
export function getInitials(username = '') {
  const cleaned = username.trim();
  if (!cleaned) return 'U';
  const parts = cleaned.split(/[._\-\s]+/).filter(Boolean);
  if (parts.length >= 2) {
    return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
  }
  return cleaned.slice(0, 2).toUpperCase();
}

/**
 * Compresses an uploaded image file client-side via Canvas into a crisp data URI.
 * Keeps payloads small (~150-350 KB) for fast feed loads and MongoDB efficiency.
 */
export function compressImageToDataUrl(file, { maxDimension = 1280, quality = 0.8 } = {}) {
  return new Promise((resolve, reject) => {
    if (!file || !file.type.startsWith('image/')) {
      reject(new Error('Please select a valid image file (JPG, PNG, WEBP, GIF).'));
      return;
    }

    const allowed = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp', 'image/gif'];
    if (!allowed.includes(file.type)) {
      reject(new Error('Only JPG, PNG, WEBP, and GIF images are supported.'));
      return;
    }

    // Preserve animated GIFs directly (with size guard)
    if (file.type === 'image/gif') {
      if (file.size > 2 * 1024 * 1024) {
        reject(new Error('GIF size must be 2 MB or less.'));
        return;
      }
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result);
      reader.onerror = () => reject(new Error('Failed to read GIF file.'));
      reader.readAsDataURL(file);
      return;
    }

    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Failed to read image file.'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('Could not decode image file.'));
      img.onload = () => {
        let { width, height } = img;
        if (width > maxDimension || height > maxDimension) {
          const ratio = Math.min(maxDimension / width, maxDimension / height);
          width = Math.round(width * ratio);
          height = Math.round(height * ratio);
        }

        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        ctx.drawImage(img, 0, 0, width, height);

        const outputMime = file.type === 'image/png' ? 'image/jpeg' : file.type;
        const dataUrl = canvas.toDataURL(outputMime, quality);

        // Guard against oversized result
        if (dataUrl.length > 3.5 * 1024 * 1024) {
          resolve(canvas.toDataURL('image/jpeg', 0.65));
        } else {
          resolve(dataUrl);
        }
      };
      img.src = reader.result;
    };
    reader.readAsDataURL(file);
  });
}

/**
 * Formats a concise "Liked by" summary line showing usernames directly on cards.
 */
export function formatLikedBySummary(likes = []) {
  if (!likes.length) return '';
  if (likes.length === 1) return `Liked by ${likes[0].username}`;
  if (likes.length === 2) return `Liked by ${likes[0].username} and ${likes[1].username}`;
  const remaining = likes.length - 2;
  return `Liked by ${likes[0].username}, ${likes[1].username} and ${remaining} ${
    remaining === 1 ? 'other' : 'others'
  }`;
}
