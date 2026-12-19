import { Flame, Home, LogIn, Plus, User, MessageSquareHeart } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export default function BottomNav({ activeFilter, onSelectFilter, onFocusComposer }) {
  const { isAuthenticated, openAuthModal } = useAuth();

  function handleMyPosts() {
    if (!isAuthenticated) {
      openAuthModal('login', 'Log in to view and manage your posts.');
      return;
    }
    onSelectFilter('mine');
  }

  return (
    <nav className="bottom-nav" aria-label="Mobile navigation">
      <div className="bottom-nav-inner">
        <button
          type="button"
          className={`bottom-nav-item ${activeFilter === 'latest' ? 'active' : ''}`}
          onClick={() => onSelectFilter('latest')}
        >
          <Home size={20} />
          <span>Feed</span>
        </button>

        <button
          type="button"
          className={`bottom-nav-item ${activeFilter === 'mostLiked' ? 'active' : ''}`}
          onClick={() => onSelectFilter('mostLiked')}
        >
          <Flame size={20} />
          <span>Popular</span>
        </button>

        <button
          type="button"
          className="bottom-nav-create"
          onClick={onFocusComposer}
          aria-label="Create post"
        >
          <Plus size={22} />
        </button>

        <button
          type="button"
          className={`bottom-nav-item ${activeFilter === 'mostCommented' ? 'active' : ''}`}
          onClick={() => onSelectFilter('mostCommented')}
        >
          <MessageSquareHeart size={20} />
          <span>Active</span>
        </button>

        {isAuthenticated ? (
          <button
            type="button"
            className={`bottom-nav-item ${activeFilter === 'mine' ? 'active' : ''}`}
            onClick={handleMyPosts}
          >
            <User size={20} />
            <span>My Posts</span>
          </button>
        ) : (
          <button
            type="button"
            className="bottom-nav-item"
            onClick={() => openAuthModal('login')}
          >
            <LogIn size={20} />
            <span>Log in</span>
          </button>
        )}
      </div>
    </nav>
  );
}
