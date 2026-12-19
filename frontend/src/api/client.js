/**
 * Lightweight fetch-based API client.
 * Uses VITE_API_URL in production (e.g. Render backend URL + /api)
 * and falls back to `/api` locally (proxied by Vite to localhost:5000).
 */
const API_BASE_URL = (import.meta.env.VITE_API_URL || '/api').replace(/\/$/, '');
const TOKEN_STORAGE_KEY = 'socialplanet_token';

export function getStoredToken() {
  return localStorage.getItem(TOKEN_STORAGE_KEY);
}

export function setStoredToken(token) {
  if (token) {
    localStorage.setItem(TOKEN_STORAGE_KEY, token);
  } else {
    localStorage.removeItem(TOKEN_STORAGE_KEY);
  }
}

async function request(endpoint, options = {}) {
  const token = getStoredToken();
  const isFormData = options.body instanceof FormData;

  const headers = {
    ...(isFormData ? {} : { 'Content-Type': 'application/json' }),
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...options.headers,
  };

  const response = await fetch(`${API_BASE_URL}${endpoint}`, {
    ...options,
    headers,
  });

  let data = null;
  try {
    data = await response.json();
  } catch {
    data = null;
  }

  if (!response.ok) {
    const error = new Error(data?.message || `Request failed (${response.status})`);
    error.status = response.status;
    error.data = data;
    throw error;
  }

  return data;
}

export const authApi = {
  signup: (payload) =>
    request('/auth/signup', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  login: (payload) =>
    request('/auth/login', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  me: () => request('/auth/me'),
};

export const postsApi = {
  list: ({ page = 1, limit = 8, sort = 'latest', search = '', mine = false } = {}) => {
    const params = new URLSearchParams();
    params.set('page', String(page));
    params.set('limit', String(limit));
    params.set('sort', sort);
    if (search.trim()) params.set('search', search.trim());
    if (mine) params.set('mine', 'true');
    return request(`/posts?${params.toString()}`);
  },
  getById: (id) => request(`/posts/${id}`),
  create: ({ text = '', image = '' }) =>
    request('/posts', {
      method: 'POST',
      body: JSON.stringify({ text, image }),
    }),
  remove: (id) =>
    request(`/posts/${id}`, {
      method: 'DELETE',
    }),
  toggleLike: (id) =>
    request(`/posts/${id}/like`, {
      method: 'POST',
    }),
  addComment: (id, text) =>
    request(`/posts/${id}/comments`, {
      method: 'POST',
      body: JSON.stringify({ text }),
    }),
  deleteComment: (postId, commentId) =>
    request(`/posts/${postId}/comments/${commentId}`, {
      method: 'DELETE',
    }),
};
