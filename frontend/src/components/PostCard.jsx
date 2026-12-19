import { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Clock,
  Heart,
  Loader2,
  MessageCircle,
  Send,
  Share2,
  Trash2,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { postsApi } from '../api/client';
import { formatLikedBySummary, formatRelativeTime } from '../utils/formatters';
import { useToast } from './Toast';
import Avatar from './Avatar';
import LikesModal from './LikesModal';
import ImageLightbox from './ImageLightbox';

export default function PostCard({
  post,
  onPostUpdated,
  onPostDeleted,
  defaultCommentsOpen = false,
}) {
  const { user, isAuthenticated, openAuthModal } = useAuth();
  const { showToast } = useToast();

  const [commentsOpen, setCommentsOpen] = useState(defaultCommentsOpen);
  const [commentText, setCommentText] = useState('');
  const [submittingComment, setSubmittingComment] = useState(false);
  const [liking, setLiking] = useState(false);
  const [popHeart, setPopHeart] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [likesModalOpen, setLikesModalOpen] = useState(false);
  const [lightboxOpen, setLightboxOpen] = useState(false);

  const isOwner = isAuthenticated && String(user.id) === String(post.authorId);

  /**
   * Optimistically updates like state & username list immediately in the UI,
   * then syncs with the authoritative server response (rolls back on error).
   */
  async function handleToggleLike() {
    if (!isAuthenticated) {
      openAuthModal('login', 'Log in to like posts and show support.');
      return;
    }
    if (liking) return;

    const previousPost = post;
    const willLike = !post.isLiked;

    const nextLikes = willLike
      ? [
          ...post.likes,
          {
            userId: user.id,
            username: user.username,
            avatarColor: user.avatarColor,
            createdAt: new Date().toISOString(),
          },
        ]
      : post.likes.filter((like) => String(like.userId) !== String(user.id));

    const optimisticPost = {
      ...post,
      isLiked: willLike,
      likes: nextLikes,
      likesCount: nextLikes.length,
    };

    onPostUpdated?.(optimisticPost);
    if (willLike) {
      setPopHeart(true);
      setTimeout(() => setPopHeart(false), 300);
    }

    setLiking(true);
    try {
      const res = await postsApi.toggleLike(post.id);
      onPostUpdated?.(res.post);
    } catch (err) {
      onPostUpdated?.(previousPost);
      showToast(err.message || 'Could not update like.', 'error');
    } finally {
      setLiking(false);
    }
  }

  /**
   * Optimistically appends the comment with the user's username so updates
   * reflect instantly in the UI, then replaces with the saved MongoDB record.
   */
  async function handleAddComment(e) {
    e.preventDefault();
    if (!isAuthenticated) {
      openAuthModal('login', 'Log in to comment on posts.');
      return;
    }

    const trimmed = commentText.trim();
    if (!trimmed) return;

    const previousPost = post;
    const tempId = `temp-${Date.now()}`;
    const optimisticComment = {
      id: tempId,
      userId: user.id,
      username: user.username,
      avatarColor: user.avatarColor,
      text: trimmed,
      createdAt: new Date().toISOString(),
      pending: true,
    };

    setCommentText('');
    setCommentsOpen(true);
    onPostUpdated?.({
      ...post,
      comments: [...post.comments, optimisticComment],
      commentsCount: post.comments.length + 1,
    });

    setSubmittingComment(true);
    try {
      const res = await postsApi.addComment(post.id, trimmed);
      onPostUpdated?.(res.post);
    } catch (err) {
      onPostUpdated?.(previousPost);
      setCommentText(trimmed);
      showToast(err.message || 'Could not post comment.', 'error');
    } finally {
      setSubmittingComment(false);
    }
  }

  async function handleDeleteComment(commentId) {
    try {
      const res = await postsApi.deleteComment(post.id, commentId);
      onPostUpdated?.(res.post);
      showToast('Comment removed.', 'info');
    } catch (err) {
      showToast(err.message || 'Could not remove comment.', 'error');
    }
  }

  async function handleDeletePost() {
    const confirmed = window.confirm('Delete this post permanently?');
    if (!confirmed) return;

    setDeleting(true);
    try {
      await postsApi.remove(post.id);
      onPostDeleted?.(post.id);
      showToast('Post deleted.', 'info');
    } catch (err) {
      showToast(err.message || 'Failed to delete post.', 'error');
      setDeleting(false);
    }
  }

  async function handleShare() {
    const url = `${window.location.origin}/posts/${post.id}`;
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(url);
        showToast('Post link copied to clipboard!', 'success');
      } else {
        showToast(url, 'info');
      }
    } catch {
      showToast('Copy this link: ' + url, 'info');
    }
  }

  const likedSummary = formatLikedBySummary(post.likes);

  return (
    <article className="card post-card">
      <header className="post-header">
        <div className="post-author">
          <Avatar username={post.username} color={post.avatarColor} size="md" />
          <div className="post-author-meta">
            <span className="post-username">@{post.username}</span>
            <Link to={`/posts/${post.id}`} className="post-time" title="Open post link">
              <Clock size={11} />
              <span>{formatRelativeTime(post.createdAt)}</span>
            </Link>
          </div>
        </div>

        {isOwner && (
          <button
            type="button"
            className="btn-danger-ghost"
            onClick={handleDeletePost}
            disabled={deleting}
            aria-label="Delete post"
            title="Delete post"
          >
            {deleting ? <Loader2 size={16} className="spin" /> : <Trash2 size={16} />}
          </button>
        )}
      </header>

      {post.text && <p className="post-text">{post.text}</p>}

      {post.image && (
        <button
          type="button"
          className="post-image-btn"
          onClick={() => setLightboxOpen(true)}
          aria-label="View full image"
        >
          <img src={post.image} alt={`Post by ${post.username}`} className="post-image" loading="lazy" />
        </button>
      )}

      {(post.likesCount > 0 || post.commentsCount > 0) && (
        <div className="post-stats">
          {post.likesCount > 0 ? (
            <button
              type="button"
              className="post-likes-summary"
              onClick={() => setLikesModalOpen(true)}
              title="See everyone who liked this post"
            >
              <span className="like-badge">
                <Heart size={11} fill="currentColor" />
              </span>
              <span>{likedSummary}</span>
            </button>
          ) : (
            <span />
          )}

          {post.commentsCount > 0 && (
            <button
              type="button"
              className="post-comments-count-btn"
              onClick={() => setCommentsOpen((prev) => !prev)}
            >
              {post.commentsCount} {post.commentsCount === 1 ? 'comment' : 'comments'}
            </button>
          )}
        </div>
      )}

      <div className="post-actions">
        <button
          type="button"
          className={`action-btn ${post.isLiked ? 'liked' : ''}`}
          onClick={handleToggleLike}
          aria-pressed={post.isLiked}
        >
          <Heart
            size={18}
            className={popHeart ? 'heart-pop' : ''}
            fill={post.isLiked ? 'currentColor' : 'none'}
          />
          <span>
            {post.isLiked ? 'Liked' : 'Like'}
            {post.likesCount > 0 ? ` (${post.likesCount})` : ''}
          </span>
        </button>

        <button
          type="button"
          className="action-btn"
          onClick={() => setCommentsOpen((prev) => !prev)}
          aria-expanded={commentsOpen}
        >
          <MessageCircle size={18} />
          <span>
            Comment{post.commentsCount > 0 ? ` (${post.commentsCount})` : ''}
          </span>
        </button>

        <button type="button" className="action-btn" onClick={handleShare}>
          <Share2 size={17} />
          <span>Share</span>
        </button>
      </div>

      {commentsOpen && (
        <section className="comments-section" aria-label="Comments">
          <form className="comment-form" onSubmit={handleAddComment}>
            <Avatar
              username={isAuthenticated ? user.username : '?'}
              color={isAuthenticated ? user.avatarColor : '#94a3b8'}
              size="xs"
            />
            <input
              type="text"
              className="comment-input"
              placeholder={
                isAuthenticated
                  ? 'Write a comment...'
                  : 'Log in to write a comment...'
              }
              value={commentText}
              onChange={(e) => setCommentText(e.target.value)}
              onFocus={() => {
                if (!isAuthenticated) {
                  openAuthModal('login', 'Log in to join the conversation.');
                }
              }}
              maxLength={500}
            />
            <button
              type="submit"
              className="comment-send-btn"
              disabled={!commentText.trim() || submittingComment}
              aria-label="Send comment"
            >
              {submittingComment ? (
                <Loader2 size={15} className="spin" />
              ) : (
                <Send size={15} />
              )}
            </button>
          </form>

          {post.comments.length === 0 ? (
            <p className="comments-empty">No comments yet. Be the first to reply!</p>
          ) : (
            <div className="comment-list">
              {post.comments.map((comment) => {
                const canDeleteComment =
                  isAuthenticated &&
                  !comment.pending &&
                  (String(comment.userId) === String(user.id) || isOwner);

                return (
                  <div key={comment.id} className="comment-item">
                    <Avatar
                      username={comment.username}
                      color={comment.avatarColor || '#2563EB'}
                      size="xs"
                    />
                    <div className="comment-bubble">
                      <div className="comment-bubble-top">
                        <span className="comment-author">@{comment.username}</span>
                        <span className="comment-meta">
                          <span>{formatRelativeTime(comment.createdAt)}</span>
                          {canDeleteComment && (
                            <button
                              type="button"
                              className="btn-danger-ghost"
                              style={{ padding: 3 }}
                              onClick={() => handleDeleteComment(comment.id)}
                              aria-label="Delete comment"
                              title="Delete comment"
                            >
                              <Trash2 size={12} />
                            </button>
                          )}
                        </span>
                      </div>
                      <p className="comment-text">{comment.text}</p>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      )}

      {likesModalOpen && (
        <LikesModal likes={post.likes} onClose={() => setLikesModalOpen(false)} />
      )}

      {lightboxOpen && (
        <ImageLightbox
          src={post.image}
          alt={`Post by ${post.username}`}
          onClose={() => setLightboxOpen(false)}
        />
      )}
    </article>
  );
}
