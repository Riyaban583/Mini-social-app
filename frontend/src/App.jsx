import { useState } from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { ToastProvider } from './components/Toast';
import Navbar from './components/Navbar';
import AuthModal from './components/AuthModal';
import FeedPage from './pages/FeedPage';
import AuthPage from './pages/AuthPage';
import PostDetailPage from './pages/PostDetailPage';

export default function App() {
  const [searchQuery, setSearchQuery] = useState('');

  return (
    <BrowserRouter>
      <AuthProvider>
        <ToastProvider>
          <Navbar searchQuery={searchQuery} onSearchChange={setSearchQuery} />
          <div className="app-shell">
            <Routes>
              <Route
                path="/"
                element={
                  <FeedPage searchQuery={searchQuery} onSearchChange={setSearchQuery} />
                }
              />
              <Route path="/login" element={<AuthPage defaultMode="login" />} />
              <Route path="/signup" element={<AuthPage defaultMode="signup" />} />
              <Route path="/posts/:id" element={<PostDetailPage />} />
              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          </div>
          <AuthModal />
        </ToastProvider>
      </AuthProvider>
    </BrowserRouter>
  );
}
