import { useEffect } from 'react';
import { X } from 'lucide-react';

export default function ImageLightbox({ src, alt = 'Post attachment', onClose }) {
  useEffect(() => {
    const onKeyDown = (e) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  if (!src) return null;

  return (
    <div
      className="lightbox-backdrop"
      role="dialog"
      aria-modal="true"
      aria-label="Image preview"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <button type="button" className="lightbox-close" onClick={onClose} aria-label="Close preview">
        <X size={22} />
      </button>
      <img src={src} alt={alt} className="lightbox-img" />
    </div>
  );
}
