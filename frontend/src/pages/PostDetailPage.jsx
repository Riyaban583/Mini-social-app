import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, AlertCircle } from 'lucide-react';
import { postsApi } from '../api/client';
import PostCard from '../components/PostCard';
import FeedSkeleton from '../components/FeedSkeleton';

export default function PostDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [post, setPost] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;

    async function loadPost() {
      setLoading(true);
      setError('');
      try {
        const res = await postsApi.getById(id);
        if (active) setPost(res.post);
      } catch (err) {
        if (active) setError(err.message || 'Post not found.');
      } finally {
        if (active) setLoading(false);
      }
    }

    loadPost();
    return () => {
      active = false;
    };
  }, [id]);

  return (
    <div className="detail-container">
      <div>
        <Link to="/" className="btn btn-secondary btn-sm">
          <ArrowLeft size={15} />
          <span>Back to Feed</span>
        </Link>
      </div>

      {loading ? (
        <FeedSkeleton count={1} />
      ) : error || !post ? (
        <div className="card state-card">
          <div className="state-icon">
            <AlertCircle size={22} />
          </div>
          <h3>Post unavailable</h3>
          <p>{error || 'This post may have been deleted.'}</p>
          <Link to="/" className="btn btn-primary btn-sm">
            Return to Feed
          </Link>
        </div>
      ) : (
        <PostCard
          post={post}
          defaultCommentsOpen
          onPostUpdated={(updated) => setPost(updated)}
          onPostDeleted={() => navigate('/')}
        />
      )}
    </div>
  );
}
