import React, { useState } from 'react';
import { X } from 'lucide-react';
import { apiFetch } from '../lib/api.js';
import { useAuthStore } from '../store/useAuthStore.js';

export function AuthModal() {
  const { authModalOpen, closeAuthModal, setAuth } = useAuthStore();
  const [mode, setMode] = useState('login'); // 'login' | 'signup'
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  if (!authModalOpen) return null;

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const path = mode === 'login' ? '/api/auth/login' : '/api/auth/signup';
      const body = mode === 'login' ? { email, password } : { name, email, password };
      const res = await apiFetch(path, { method: 'POST', body });
      setAuth(res.token, res.user);
      setName('');
      setEmail('');
      setPassword('');
    } catch (err) {
      setError(err.message || 'Authentication failed');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="auth-modal-title"
    >
      <div className="w-full max-w-sm rounded-2xl border border-kb-border bg-kb-card p-6 shadow-2xl">
        <div className="flex items-center justify-between mb-4">
          <h2 id="auth-modal-title" className="text-lg font-bold text-kb-text">
            {mode === 'login' ? 'Sign in to Krikbuzz' : 'Create fan account'}
          </h2>
          <button
            type="button"
            onClick={closeAuthModal}
            className="rounded-full p-1 text-kb-muted hover:text-kb-text"
            aria-label="Close sign in dialog"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="mb-4 grid grid-cols-2 gap-1 rounded-xl bg-kb-bg p-1 border border-kb-border">
          <button
            type="button"
            onClick={() => {
              setMode('login');
              setError('');
            }}
            className={`rounded-lg py-1.5 text-xs font-bold transition ${
              mode === 'login' ? 'bg-kb-amber text-kb-amberFg' : 'text-kb-muted'
            }`}
          >
            Sign in
          </button>
          <button
            type="button"
            onClick={() => {
              setMode('signup');
              setError('');
            }}
            className={`rounded-lg py-1.5 text-xs font-bold transition ${
              mode === 'signup' ? 'bg-kb-amber text-kb-amberFg' : 'text-kb-muted'
            }`}
          >
            Sign up
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-3">
          {mode === 'signup' && (
            <div>
              <label className="mb-1 block text-xs font-medium text-kb-muted" htmlFor="auth-name">
                Display name
              </label>
              <input
                id="auth-name"
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Virat fan"
                className="w-full rounded-xl border border-kb-border bg-kb-bg px-3 py-2 text-sm text-kb-text focus:border-kb-amber focus:outline-none"
              />
            </div>
          )}

          <div>
            <label className="mb-1 block text-xs font-medium text-kb-muted" htmlFor="auth-email">
              Email
            </label>
            <input
              id="auth-email"
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="fan@example.com"
              className="w-full rounded-xl border border-kb-border bg-kb-bg px-3 py-2 text-sm text-kb-text focus:border-kb-amber focus:outline-none"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-kb-muted" htmlFor="auth-password">
              Password
            </label>
            <input
              id="auth-password"
              type="password"
              required
              minLength={6}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••"
              className="w-full rounded-xl border border-kb-border bg-kb-bg px-3 py-2 text-sm text-kb-text focus:border-kb-amber focus:outline-none"
            />
          </div>

          {error && (
            <div className="rounded-lg bg-kb-wicket/15 px-3 py-2 text-xs text-kb-wicket" role="alert">
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full rounded-xl bg-kb-primary py-2.5 text-sm font-bold text-kb-primaryFg hover:opacity-90 disabled:opacity-60 transition"
          >
            {loading ? 'Please wait...' : mode === 'login' ? 'Sign in' : 'Join live match'}
          </button>
        </form>
      </div>
    </div>
  );
}
