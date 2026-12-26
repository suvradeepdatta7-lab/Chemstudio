import { useState } from 'react';
import { loginUser, registerUser, requestPasswordReset } from '../services/api.js';
import { XIcon } from './Icons.jsx';

export function AuthModal({ isOpen, onClose, onAuthenticated }) {
  const [mode, setMode] = useState('login'); // login | register | reset
  const [email, setEmail] = useState('');
  const [fullName, setFullName] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);
  const [message, setMessage] = useState(null);

  if (!isOpen) return null;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError(null);
    setMessage(null);
    setBusy(true);

    try {
      if (mode === 'login') {
        const res = await loginUser({ email, password });
        onAuthenticated(res.user);
        onClose();
      } else if (mode === 'register') {
        const res = await registerUser({ email, fullName, password });
        onAuthenticated(res.user);
        onClose();
      } else {
        const res = await requestPasswordReset(email);
        setMessage(res.message);
      }
    } catch (err) {
      setError(err.message || 'Authentication failed.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true" aria-label="ChemStudio account">
      <div className="modal-card">
        <div className="modal-header">
          <div>
            <h2>
              {mode === 'login'
                ? 'Sign in to ChemStudio'
                : mode === 'register'
                  ? 'Create ChemStudio account'
                  : 'Reset password'}
            </h2>
            <p>Drawing and analysis work without an account. Sign in to save projects and reactions.</p>
          </div>
          <button type="button" className="btn btn-icon" onClick={onClose} aria-label="Close auth modal">
            <XIcon size={16} />
          </button>
        </div>

        <form className="modal-body auth-form" onSubmit={handleSubmit}>
          {mode === 'register' && (
            <label className="field">
              <span>Full name</span>
              <input
                type="text"
                className="text-input"
                required
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="Dr. Ada Lovelace"
              />
            </label>
          )}

          <label className="field">
            <span>Email address</span>
            <input
              type="email"
              className="text-input"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="chemist@university.edu"
            />
          </label>

          {mode !== 'reset' && (
            <label className="field">
              <span>Password</span>
              <input
                type="password"
                className="text-input"
                required
                minLength={mode === 'register' ? 8 : 1}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder={mode === 'register' ? 'At least 8 characters' : 'Your password'}
              />
            </label>
          )}

          {error && <p className="inline-error">{error}</p>}
          {message && <p className="inline-success">{message}</p>}

          <button type="submit" className="btn btn-primary" disabled={busy}>
            {busy
              ? 'Please wait…'
              : mode === 'login'
                ? 'Sign in'
                : mode === 'register'
                  ? 'Create account'
                  : 'Request reset link'}
          </button>

          <div className="auth-switch">
            {mode === 'login' && (
              <>
                <button type="button" className="btn-link" onClick={() => setMode('register')}>
                  Need an account? Register
                </button>
                <button type="button" className="btn-link" onClick={() => setMode('reset')}>
                  Forgot password?
                </button>
              </>
            )}
            {mode !== 'login' && (
              <button type="button" className="btn-link" onClick={() => setMode('login')}>
                Back to Sign in
              </button>
            )}
          </div>
        </form>
      </div>
    </div>
  );
}
