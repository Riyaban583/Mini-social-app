import { Navigate, useNavigate } from 'react-router-dom';
import { Sparkles } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { AuthForm } from '../components/AuthModal';

export default function AuthPage({ defaultMode = 'login' }) {
  const { isAuthenticated, loading } = useAuth();
  const navigate = useNavigate();

  if (!loading && isAuthenticated) {
    return <Navigate to="/" replace />;
  }

  return (
    <div className="auth-page-wrap">
      <div className="card auth-page-card">
        <div style={{ textAlign: 'center', marginBottom: 18 }}>
          <div
            className="brand-icon"
            style={{ margin: '0 auto 12px', width: 46, height: 46, borderRadius: 14 }}
          >
            <Sparkles size={24} />
          </div>
          <h1 style={{ margin: '0 0 4px', fontSize: 22, fontWeight: 800 }}>
            {defaultMode === 'signup' ? 'Create your account' : 'Sign in to SocialPlanet'}
          </h1>
          <p style={{ margin: 0, fontSize: 13.5, color: 'var(--text-muted)' }}>
            Share posts, like updates, and join the community conversation.
          </p>
        </div>

        <AuthForm initialMode={defaultMode} onSuccess={() => navigate('/')} />
      </div>
    </div>
  );
}
