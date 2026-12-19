import { useEffect, useState } from 'react';
import { Eye, EyeOff, Loader2, X } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useToast } from './Toast';

/**
 * Reusable login / signup form used inside both AuthModal and AuthPage.
 */
export function AuthForm({ initialMode = 'login', hint = '', onSuccess }) {
  const { login, signup } = useAuth();
  const { showToast } = useToast();

  const [mode, setMode] = useState(initialMode);
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    setMode(initialMode);
    setError('');
  }, [initialMode]);

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');

    if (mode === 'signup') {
      if (username.trim().length < 3) {
        setError('Username must be at least 3 characters.');
        return;
      }
      if (!/^[a-zA-Z0-9_.-]+$/.test(username.trim())) {
        setError('Username can only use letters, numbers, _, ., or -.');
        return;
      }
    }

    if (!email.trim()) {
      setError('Please enter your email address.');
      return;
    }

    if (password.length < 6) {
      setError('Password must be at least 6 characters.');
      return;
    }

    setSubmitting(true);
    try {
      if (mode === 'signup') {
        const res = await signup({ username: username.trim(), email: email.trim(), password });
        showToast(`Welcome to SocialPlanet, @${res.user.username}!`, 'success');
      } else {
        const res = await login({ email: email.trim(), password });
        showToast(`Welcome back, @${res.user.username}!`, 'success');
      }
      onSuccess?.();
    } catch (err) {
      setError(err.message || 'Authentication failed. Please try again.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div>
      {hint && <div className="auth-hint">{hint}</div>}

      <div className="auth-tabs" role="tablist">
        <button
          type="button"
          role="tab"
          aria-selected={mode === 'login'}
          className={`auth-tab ${mode === 'login' ? 'active' : ''}`}
          onClick={() => {
            setMode('login');
            setError('');
          }}
        >
          Log in
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={mode === 'signup'}
          className={`auth-tab ${mode === 'signup' ? 'active' : ''}`}
          onClick={() => {
            setMode('signup');
            setError('');
          }}
        >
          Create account
        </button>
      </div>

      <form onSubmit={handleSubmit} noValidate>
        {mode === 'signup' && (
          <div className="form-group">
            <label className="form-label" htmlFor={`username-${mode}`}>
              Username
            </label>
            <input
              id={`username-${mode}`}
              className="form-input"
              type="text"
              placeholder="e.g. aarav_dev"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              autoComplete="username"
              maxLength={30}
              required
            />
          </div>
        )}

        <div className="form-group">
          <label className="form-label" htmlFor={`email-${mode}`}>
            Email address
          </label>
          <input
            id={`email-${mode}`}
            className="form-input"
            type="email"
            placeholder="you@example.com"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            autoComplete="email"
            required
          />
        </div>

        <div className="form-group">
          <label className="form-label" htmlFor={`password-${mode}`}>
            Password
          </label>
          <div className="form-input-wrap">
            <input
              id={`password-${mode}`}
              className="form-input with-toggle"
              type={showPassword ? 'text' : 'password'}
              placeholder="At least 6 characters"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              autoComplete={mode === 'signup' ? 'new-password' : 'current-password'}
              required
            />
            <button
              type="button"
              className="password-toggle"
              onClick={() => setShowPassword((prev) => !prev)}
              aria-label={showPassword ? 'Hide password' : 'Show password'}
            >
              {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
            </button>
          </div>
        </div>

        {error && <div className="composer-error" style={{ marginBottom: 14 }}>{error}</div>}

        <button type="submit" className="btn btn-primary btn-block" disabled={submitting}>
          {submitting && <Loader2 size={16} className="spin" />}
          <span>{mode === 'signup' ? 'Sign up & Join Feed' : 'Log in'}</span>
        </button>
      </form>

      <p className="auth-footer-text">
        {mode === 'signup' ? 'Already have an account? ' : "Don't have an account? "}
        <button
          type="button"
          className="auth-link-btn"
          onClick={() => {
            setMode(mode === 'signup' ? 'login' : 'signup');
            setError('');
          }}
        >
          {mode === 'signup' ? 'Log in' : 'Sign up'}
        </button>
      </p>
    </div>
  );
}

export default function AuthModal() {
  const { authModalState, closeAuthModal } = useAuth();

  useEffect(() => {
    if (!authModalState.open) return undefined;
    const onKeyDown = (e) => {
      if (e.key === 'Escape') closeAuthModal();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [authModalState.open, closeAuthModal]);

  if (!authModalState.open) return null;

  return (
    <div
      className="modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-label="Account authentication"
      onClick={(e) => {
        if (e.target === e.currentTarget) closeAuthModal();
      }}
    >
      <div className="modal-card">
        <div className="modal-header">
          <h2 className="modal-title">
            {authModalState.mode === 'signup' ? 'Join SocialPlanet' : 'Welcome back'}
          </h2>
          <button
            type="button"
            className="modal-close"
            onClick={closeAuthModal}
            aria-label="Close modal"
          >
            <X size={18} />
          </button>
        </div>

        <AuthForm
          initialMode={authModalState.mode}
          hint={authModalState.hint}
          onSuccess={closeAuthModal}
        />
      </div>
    </div>
  );
}
