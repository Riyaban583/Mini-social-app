import { useRef, useState } from 'react';
import { ImagePlus, Link2, Loader2, Send, X } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { postsApi } from '../api/client';
import { compressImageToDataUrl } from '../utils/formatters';
import { useToast } from './Toast';
import Avatar from './Avatar';

const MAX_TEXT = 2000;

export default function CreatePostCard({ onPostCreated, inputRef }) {
  const { user, isAuthenticated, openAuthModal } = useAuth();
  const { showToast } = useToast();

  const fileInputRef = useRef(null);
  const [text, setText] = useState('');
  const [imageDataUrl, setImageDataUrl] = useState('');
  const [imageUrlInput, setImageUrlInput] = useState('');
  const [showUrlField, setShowUrlField] = useState(false);
  const [processingImage, setProcessingImage] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  if (!isAuthenticated) {
    return (
      <section className="card composer-guest" aria-label="Create post prompt">
        <Avatar username="?" color="#94a3b8" size="md" />
        <button
          type="button"
          className="composer-guest-trigger"
          onClick={() =>
            openAuthModal('signup', 'Create an account or log in to share posts with the community.')
          }
        >
          Share an update, thought, or photo...
        </button>
        <button
          type="button"
          className="btn btn-primary btn-sm"
          onClick={() => openAuthModal('login', 'Log in to publish your first post.')}
        >
          Post
        </button>
      </section>
    );
  }

  const activePreview = imageDataUrl || (isLikelyHttpUrl(imageUrlInput) ? imageUrlInput.trim() : '');
  const hasContent = Boolean(text.trim() || activePreview);

  function isLikelyHttpUrl(value) {
    try {
      const parsed = new URL(value.trim());
      return parsed.protocol === 'https:' || parsed.protocol === 'http:';
    } catch {
      return false;
    }
  }

  async function handleFileSelect(e) {
    const file = e.target.files?.[0];
    if (!file) return;

    setError('');
    setProcessingImage(true);
    try {
      const compressed = await compressImageToDataUrl(file);
      setImageDataUrl(compressed);
      setImageUrlInput('');
      setShowUrlField(false);
    } catch (err) {
      setError(err.message || 'Could not process image.');
    } finally {
      setProcessingImage(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  }

  function clearImage() {
    setImageDataUrl('');
    setImageUrlInput('');
    setError('');
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');

    const trimmedText = text.trim();
    const finalImage = imageDataUrl || imageUrlInput.trim();

    if (!trimmedText && !finalImage) {
      setError('Please write some text or attach an image (at least one is required).');
      return;
    }

    if (!imageDataUrl && imageUrlInput.trim() && !isLikelyHttpUrl(imageUrlInput)) {
      setError('Image URL must start with http:// or https://');
      return;
    }

    setSubmitting(true);
    try {
      const res = await postsApi.create({ text: trimmedText, image: finalImage });
      setText('');
      setImageDataUrl('');
      setImageUrlInput('');
      setShowUrlField(false);
      onPostCreated?.(res.post);
      showToast('Your post is live!', 'success');
    } catch (err) {
      setError(err.message || 'Failed to publish post.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <section className="card composer-card" aria-label="Create a post">
      <form onSubmit={handleSubmit}>
        <div className="composer-top">
          <Avatar username={user.username} color={user.avatarColor} size="md" />
          <div className="composer-input-wrap">
            <textarea
              ref={inputRef}
              className="composer-textarea"
              placeholder={`What's on your mind, ${user.username}? (Text, image, or both)`}
              value={text}
              onChange={(e) => {
                setText(e.target.value);
                if (error) setError('');
              }}
              maxLength={MAX_TEXT}
              rows={3}
            />
            <div className="composer-char-row">
              <span>Tip: Post text, an image, or both.</span>
              <span>
                {text.length}/{MAX_TEXT}
              </span>
            </div>
          </div>
        </div>

        {showUrlField && !imageDataUrl && (
          <div className="composer-url-row">
            <input
              type="url"
              className="composer-url-input"
              placeholder="Paste image URL (https://...)"
              value={imageUrlInput}
              onChange={(e) => {
                setImageUrlInput(e.target.value);
                if (error) setError('');
              }}
            />
            <button
              type="button"
              className="btn btn-ghost btn-sm"
              onClick={() => {
                setImageUrlInput('');
                setShowUrlField(false);
              }}
              aria-label="Hide URL input"
            >
              <X size={15} />
            </button>
          </div>
        )}

        {activePreview && (
          <div className="composer-preview">
            <img src={activePreview} alt="Upload preview" />
            <button
              type="button"
              className="composer-preview-remove"
              onClick={clearImage}
              aria-label="Remove image"
            >
              <X size={16} />
            </button>
          </div>
        )}

        {error && <div className="composer-error">{error}</div>}

        <div className="composer-actions">
          <div className="composer-tools">
            <input
              ref={fileInputRef}
              type="file"
              accept="image/jpeg,image/png,image/webp,image/gif"
              onChange={handleFileSelect}
              className="sr-only"
              id="post-image-upload"
            />
            <button
              type="button"
              className="tool-btn"
              onClick={() => fileInputRef.current?.click()}
              disabled={processingImage}
            >
              {processingImage ? (
                <Loader2 size={16} className="spin" />
              ) : (
                <ImagePlus size={16} />
              )}
              <span>{processingImage ? 'Optimizing...' : 'Upload Photo'}</span>
            </button>

            <button
              type="button"
              className={`tool-btn ${showUrlField ? 'active' : ''}`}
              onClick={() => {
                if (imageDataUrl) setImageDataUrl('');
                setShowUrlField((prev) => !prev);
              }}
            >
              <Link2 size={16} />
              <span>Image URL</span>
            </button>
          </div>

          <button
            type="submit"
            className="btn btn-primary btn-sm"
            disabled={!hasContent || submitting || processingImage}
          >
            {submitting ? <Loader2 size={15} className="spin" /> : <Send size={15} />}
            <span>{submitting ? 'Posting...' : 'Publish'}</span>
          </button>
        </div>
      </form>
    </section>
  );
}
