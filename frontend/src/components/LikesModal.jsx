import { useEffect } from 'react';
import { Heart, X } from 'lucide-react';
import Avatar from './Avatar';
import { formatRelativeTime } from '../utils/formatters';

export default function LikesModal({ likes = [], onClose }) {
  useEffect(() => {
    const onKeyDown = (e) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  return (
    <div
      className="modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-label="People who liked this post"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="modal-card">
        <div className="modal-header">
          <h2 className="modal-title" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <Heart size={19} color="#ef4444" fill="#ef4444" />
            <span>Liked by ({likes.length})</span>
          </h2>
          <button type="button" className="modal-close" onClick={onClose} aria-label="Close">
            <X size={18} />
          </button>
        </div>

        {likes.length === 0 ? (
          <p className="comments-empty">No likes yet.</p>
        ) : (
          <div className="likes-modal-list">
            {likes.map((like) => (
              <div key={`${like.userId}-${like.username}`} className="likes-modal-item">
                <div className="likes-modal-user">
                  <Avatar
                    username={like.username}
                    color={like.avatarColor || '#2563EB'}
                    size="sm"
                  />
                  <span>@{like.username}</span>
                </div>
                <span className="post-time">{formatRelativeTime(like.createdAt)}</span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
