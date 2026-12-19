import { useCallback, useEffect, useRef, useState } from 'react';
import {
  Clock,
  Flame,
  Loader2,
  MessageSquareHeart,
  RefreshCw,
  Search,
  Sparkles,
  User,
  Users,
  X,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { postsApi } from '../api/client';
import Avatar from '../components/Avatar';
import CreatePostCard from '../components/CreatePostCard';
import PostCard from '../components/PostCard';
import FeedSkeleton from '../components/FeedSkeleton';
import BottomNav from '../components/BottomNav';

const PAGE_SIZE = 8;

const FILTER_OPTIONS = [
  { id: 'latest', label: 'All Posts', icon: Clock },
  { id: 'mostLiked', label: 'Most Liked', icon: Flame },
  { id: 'mostCommented', label: 'Most Commented', icon: MessageSquareHeart },
  { id: 'mine', label: 'My Posts', icon: User, requiresAuth: true },
];

export default function FeedPage({ searchQuery = '', onSearchChange }) {
  const { user, isAuthenticated, openAuthModal } = useAuth();
  const composerInputRef = useRef(null);

  const [activeFilter, setActiveFilter] = useState('latest');
  const [debouncedSearch, setDebouncedSearch] = useState(searchQuery);
  const [posts, setPosts] = useState([]);
  const [stats, setStats] = useState({ totalUsers: 0, totalPosts: 0 });
  const [pagination, setPagination] = useState({
    page: 1,
    totalPosts: 0,
    totalPages: 1,
    hasMore: false,
  });
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState('');

  // Debounce search input so we don't fire API calls on every keystroke
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(searchQuery.trim());
    }, 300);
    return () => clearTimeout(timer);
  }, [searchQuery]);

  // If user logs out while on "My Posts", bounce back to public "All Posts"
  useEffect(() => {
    if (!isAuthenticated && activeFilter === 'mine') {
      setActiveFilter('latest');
    }
  }, [isAuthenticated, activeFilter]);

  const fetchFeed = useCallback(
    async ({ page = 1, append = false } = {}) => {
      if (append) {
        setLoadingMore(true);
      } else {
        setLoading(true);
      }
      setError('');

      try {
        const sort = activeFilter === 'mine' ? 'latest' : activeFilter;
        const res = await postsApi.list({
          page,
          limit: PAGE_SIZE,
          sort,
          search: debouncedSearch,
          mine: activeFilter === 'mine',
        });

        setPosts((prev) => (append ? [...prev, ...res.posts] : res.posts));
        setPagination(res.pagination);
        if (res.stats) setStats(res.stats);
      } catch (err) {
        setError(err.message || 'Could not load the feed. Please try again.');
      } finally {
        setLoading(false);
        setLoadingMore(false);
      }
    },
    [activeFilter, debouncedSearch]
  );

  // Refetch page 1 whenever filter, search, or auth identity changes
  useEffect(() => {
    fetchFeed({ page: 1, append: false });
  }, [fetchFeed, user?.id]);

  function handleSelectFilter(filterId) {
    if (filterId === 'mine' && !isAuthenticated) {
      openAuthModal('login', 'Log in to view your own posts.');
      return;
    }
    setActiveFilter(filterId);
  }

  function handlePostCreated(newPost) {
    setPosts((prev) => [newPost, ...prev]);
    setPagination((prev) => ({ ...prev, totalPosts: prev.totalPosts + 1 }));
    setStats((prev) => ({ ...prev, totalPosts: prev.totalPosts + 1 }));
  }

  function handlePostUpdated(updatedPost) {
    setPosts((prev) => prev.map((item) => (item.id === updatedPost.id ? updatedPost : item)));
  }

  function handlePostDeleted(postId) {
    setPosts((prev) => prev.filter((item) => item.id !== postId));
    setPagination((prev) => ({ ...prev, totalPosts: Math.max(prev.totalPosts - 1, 0) }));
    setStats((prev) => ({ ...prev, totalPosts: Math.max(prev.totalPosts - 1, 0) }));
  }

  function handleFocusComposer() {
    if (!isAuthenticated) {
      openAuthModal('signup', 'Sign up or log in to create a post.');
      return;
    }
    composerInputRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    setTimeout(() => composerInputRef.current?.focus(), 350);
  }

  return (
    <>
      <div className="feed-layout">
        {/* Left Sidebar (Desktop) */}
        <aside className="left-sidebar">
          <div className="sidebar-sticky">
            <div className="card profile-card">
              <div className="profile-banner" />
              <div className="profile-card-content">
                <div className="profile-avatar-ring">
                  <Avatar
                    username={isAuthenticated ? user.username : 'SP'}
                    color={isAuthenticated ? user.avatarColor : '#1a6dff'}
                    size="lg"
                  />
                </div>
                {isAuthenticated ? (
                  <>
                    <h2 className="profile-name">@{user.username}</h2>
                    <p className="profile-email">{user.email}</p>
                    <button
                      type="button"
                      className="btn btn-primary btn-sm btn-block"
                      style={{ marginTop: 6 }}
                      onClick={handleFocusComposer}
                    >
                      Create Post
                    </button>
                  </>
                ) : (
                  <>
                    <h2 className="profile-name">Welcome, Guest!</h2>
                    <p className="profile-email">
                      Join the community to post updates, like, and comment.
                    </p>
                    <div style={{ display: 'flex', gap: 8, width: '100%', marginTop: 6 }}>
                      <button
                        type="button"
                        className="btn btn-primary btn-sm"
                        style={{ flex: 1 }}
                        onClick={() => openAuthModal('signup')}
                      >
                        Sign up
                      </button>
                      <button
                        type="button"
                        className="btn btn-secondary btn-sm"
                        style={{ flex: 1 }}
                        onClick={() => openAuthModal('login')}
                      >
                        Log in
                      </button>
                    </div>
                  </>
                )}
              </div>
            </div>

            <nav className="card side-nav" aria-label="Feed filters">
              {FILTER_OPTIONS.map((option) => {
                const Icon = option.icon;
                return (
                  <button
                    key={option.id}
                    type="button"
                    className={`side-nav-item ${activeFilter === option.id ? 'active' : ''}`}
                    onClick={() => handleSelectFilter(option.id)}
                  >
                    <Icon size={17} />
                    <span>{option.label}</span>
                  </button>
                );
              })}
            </nav>
          </div>
        </aside>

        {/* Center Social Feed */}
        <main className="feed-column">
          {/* Mobile search bar */}
          <div className="mobile-search-wrap" role="search">
            <Search size={16} className="nav-search-icon" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => onSearchChange(e.target.value)}
              placeholder="Search posts or usernames..."
              aria-label="Search posts or usernames"
            />
            {searchQuery && (
              <button
                type="button"
                className="nav-search-clear"
                onClick={() => onSearchChange('')}
                aria-label="Clear search"
              >
                <X size={15} />
              </button>
            )}
          </div>

          {/* TaskPlanet-inspired top header banner */}
          <section className="social-hero">
            <div>
              <h1>Social Feed</h1>
              <p>Share text or photos, discover posts, and connect instantly.</p>
            </div>
            <button
              type="button"
              className="btn btn-sm social-hero-btn"
              onClick={handleFocusComposer}
            >
              <Sparkles size={15} />
              <span>New Post</span>
            </button>
          </section>

          {/* Create Post Composer */}
          <CreatePostCard onPostCreated={handlePostCreated} inputRef={composerInputRef} />

          {/* Filter Chips */}
          <div className="filter-bar" role="tablist" aria-label="Sort posts">
            {FILTER_OPTIONS.map((option) => {
              const Icon = option.icon;
              return (
                <button
                  key={option.id}
                  type="button"
                  role="tab"
                  aria-selected={activeFilter === option.id}
                  className={`chip ${activeFilter === option.id ? 'active' : ''}`}
                  onClick={() => handleSelectFilter(option.id)}
                >
                  <Icon size={14} />
                  <span>{option.label}</span>
                </button>
              );
            })}
          </div>

          {/* Feed States */}
          {loading ? (
            <FeedSkeleton count={3} />
          ) : error ? (
            <div className="card state-card">
              <div className="state-icon">
                <RefreshCw size={22} />
              </div>
              <h3>Unable to load feed</h3>
              <p>{error}</p>
              <button
                type="button"
                className="btn btn-primary btn-sm"
                onClick={() => fetchFeed({ page: 1, append: false })}
              >
                Try Again
              </button>
            </div>
          ) : posts.length === 0 ? (
            <div className="card state-card">
              <div className="state-icon">
                <Sparkles size={22} />
              </div>
              <h3>
                {debouncedSearch
                  ? 'No matching posts found'
                  : activeFilter === 'mine'
                    ? "You haven't posted yet"
                    : 'Be the first to post!'}
              </h3>
              <p>
                {debouncedSearch
                  ? `Nothing matched "${debouncedSearch}". Try another keyword or clear search.`
                  : 'Share a quick update, an image, or both with the community.'}
              </p>
              {debouncedSearch ? (
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  onClick={() => onSearchChange('')}
                >
                  Clear Search
                </button>
              ) : (
                <button
                  type="button"
                  className="btn btn-primary btn-sm"
                  onClick={handleFocusComposer}
                >
                  Create First Post
                </button>
              )}
            </div>
          ) : (
            <>
              {posts.map((post) => (
                <PostCard
                  key={post.id}
                  post={post}
                  onPostUpdated={handlePostUpdated}
                  onPostDeleted={handlePostDeleted}
                />
              ))}

              <div className="pagination-wrap">
                {pagination.hasMore ? (
                  <button
                    type="button"
                    className="btn btn-secondary"
                    onClick={() => fetchFeed({ page: pagination.page + 1, append: true })}
                    disabled={loadingMore}
                  >
                    {loadingMore && <Loader2 size={15} className="spin" />}
                    <span>{loadingMore ? 'Loading more...' : 'Load more posts'}</span>
                  </button>
                ) : (
                  <span className="pagination-info">You have reached the end of the feed.</span>
                )}
                <span className="pagination-info">
                  Showing {posts.length} of {pagination.totalPosts}{' '}
                  {pagination.totalPosts === 1 ? 'post' : 'posts'}
                </span>
              </div>
            </>
          )}
        </main>

        {/* Right Sidebar (Desktop) */}
        <aside className="right-sidebar">
          <div className="sidebar-sticky">
            <div className="card info-card">
              <h3 className="info-card-title">
                <Users size={16} color="#1a6dff" />
                <span>Community Pulse</span>
              </h3>
              <div className="stats-grid">
                <div className="stat-tile">
                  <span className="stat-value">{stats.totalPosts}</span>
                  <span className="stat-label">Posts</span>
                </div>
                <div className="stat-tile">
                  <span className="stat-value">{stats.totalUsers}</span>
                  <span className="stat-label">Members</span>
                </div>
              </div>
            </div>

            <div className="card info-card">
              <h3 className="info-card-title">
                <Sparkles size={16} color="#1a6dff" />
                <span>Quick Guide</span>
              </h3>
              <ul className="tips-list">
                <li>Post text, an image (upload or URL), or both.</li>
                <li>Tap <strong>Like</strong> for instant updates and click the summary to see everyone who liked.</li>
                <li>Open <strong>Comment</strong> to reply with your username saved on the post.</li>
                <li>Filter by <strong>Most Liked</strong> or <strong>Most Commented</strong> anytime.</li>
              </ul>
            </div>
          </div>
        </aside>
      </div>

      <BottomNav
        activeFilter={activeFilter}
        onSelectFilter={handleSelectFilter}
        onFocusComposer={handleFocusComposer}
      />
    </>
  );
}
