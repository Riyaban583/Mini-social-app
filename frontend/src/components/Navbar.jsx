import { Link, useLocation, useNavigate } from 'react-router-dom';
import { LogOut, Search, Sparkles, X } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useToast } from './Toast';
import Avatar from './Avatar';

export default function Navbar({ searchQuery = '', onSearchChange }) {
  const { user, isAuthenticated, logout, openAuthModal } = useAuth();
  const { showToast } = useToast();
  const location = useLocation();
  const navigate = useNavigate();

  const showSearch = location.pathname === '/' && typeof onSearchChange === 'function';

  function handleLogout() {
    logout();
    showToast('Logged out successfully.', 'info');
    if (location.pathname !== '/') {
      navigate('/');
    }
  }

  return (
    <header className="navbar">
      <div className="navbar-inner">
        <Link to="/" className="brand" aria-label="SocialPlanet home">
          <span className="brand-icon">
            <Sparkles size={19} />
          </span>
          <span>
            Social<span className="brand-highlight">Planet</span>
          </span>
        </Link>

        {showSearch && (
          <div className="nav-search" role="search">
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
        )}

        <div className="nav-actions">
          {isAuthenticated ? (
            <>
              <div className="nav-user-pill" title={`Signed in as ${user.username}`}>
                <Avatar username={user.username} color={user.avatarColor} size="xs" />
                <span className="nav-user-name">@{user.username}</span>
              </div>
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={handleLogout}
                title="Log out"
              >
                <LogOut size={15} />
                <span>Logout</span>
              </button>
            </>
          ) : (
            <>
              <button
                type="button"
                className="btn btn-ghost btn-sm"
                onClick={() => openAuthModal('login')}
              >
                Log in
              </button>
              <button
                type="button"
                className="btn btn-primary btn-sm"
                onClick={() => openAuthModal('signup')}
              >
                Sign up
              </button>
            </>
          )}
        </div>
      </div>
    </header>
  );
}
