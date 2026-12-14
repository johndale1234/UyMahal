import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { apiRequest } from '../services/api';

function AdminLogin({ onLogin }) {
  const [identity, setIdentity] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const navigate = useNavigate();

  async function handleLogin(event) {
    event.preventDefault();
    setError('');

    try {
      const result = await apiRequest('/api/auth/login', {
        method: 'POST',
        body: JSON.stringify({ identity, password }),
      });

      if (result.user?.role !== 'admin') {
        await apiRequest('/api/auth/logout', { method: 'POST' });
        setError("This account doesn't have admin access. Try another account.");
        return;
      }

      const admin = {
        ...result.user,
        name: result.user.fullName || result.user.full_name || result.user.username,
      };
      onLogin(admin);
      navigate('/admin/dashboard', { replace: true });
    } catch (requestError) {
      setError(requestError.message);
    }
  }

  return (
    <section className="admin-login-page">
      <Link to="/" className="admin-login-back">← Back to UyMahal</Link>
      <div className="admin-login-card">
        <div className="admin-login-icon" aria-hidden="true">
          <svg viewBox="0 0 24 24">
            <path
              d="M12 3 19 6v5c0 4.7-2.9 8-7 10-4.1-2-7-5.3-7-10V6l7-3Z"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.8"
              strokeLinejoin="round"
            />
            <path
              d="m9 12 2 2 4-4"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.8"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        </div>
        <p className="eyebrow">ADMIN SIGN-IN</p>
        <h1>Admin sign-in</h1>
        <p className="admin-login-description">
          Use your admin account to manage the catalog and review submissions.
        </p>

        <form className="admin-login-form" onSubmit={handleLogin}>
          <label htmlFor="admin-identity">Username or email</label>
          <input
            id="admin-identity"
            type="text"
            autoComplete="username"
            placeholder="Your admin username or email"
            value={identity}
            onChange={event => setIdentity(event.target.value)}
            required
          />

          <label htmlFor="admin-password">Password</label>
          <input
            id="admin-password"
            type="password"
            autoComplete="current-password"
            placeholder="Your password"
            value={password}
            onChange={event => setPassword(event.target.value)}
            required
          />

          {error && <p className="admin-login-error" role="alert">{error}</p>}

          <button type="submit">Sign in as admin</button>
        </form>

        <p className="admin-login-switch">
          Here to shop? <Link to="/login">Sign in as a shopper</Link>
        </p>
      </div>
    </section>
  );
}

export default AdminLogin;
