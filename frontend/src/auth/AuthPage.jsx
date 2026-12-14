import { useState } from 'react';
import './auth.css';

function sendRequest(path, data, callback) {
  const xhr = new XMLHttpRequest();
  xhr.open('POST', `/api/auth/${path}`);
  xhr.setRequestHeader('Content-Type', 'application/json');
  xhr.withCredentials = true;
  xhr.onload = () => {
    let result = {};
    try {
      result = JSON.parse(xhr.responseText);
    } catch {
      /* handled below */
    }
    callback(xhr.status, result);
  };
  xhr.onerror = () =>
    callback(0, {
      message: 'Cannot connect to the server. Make sure the backend is running.',
    });
  xhr.send(JSON.stringify(data));
}

export default function AuthPage({ initialMode = 'login', onAuthenticated }) {
  const [mode, setMode] = useState(initialMode);
  const [fullName, setFullName] = useState('');
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState(false);

  function changeMode(next) {
    setMode(next);
    setMessage('');
    setError(false);
    window.history.pushState({}, '', next === 'signup' ? '/signup' : '/login');
  }

  function submit(event) {
    event.preventDefault();
    setBusy(true);
    setMessage('');
    setError(false);

    const payload =
      mode === 'signup'
        ? { fullName, full_name: fullName, username, email, password }
        : { identity: username, email: username, password };

    sendRequest(mode === 'signup' ? 'register' : 'login', payload, (status, result) => {
      setBusy(false);
      if (status >= 200 && status < 300 && result.user) {
        if (typeof onAuthenticated === 'function') {
          onAuthenticated(result.user);
        } else {
          setError(false);
          setMessage(result.message || 'Account created successfully!');
        }
      } else {
        setError(true);
        setMessage(
          result.message ||
            result.error ||
            'Something went wrong. Please try again.'
        );
      }
    });
  }

  return (
    <main className="auth-shell">
      <section className="auth-card">
        <div className="auth-brand-mark">U</div>
        <p className="auth-eyebrow">LOCAL PRICE MONITORING SYSTEM</p>
        <h1>{mode === 'signup' ? 'Create your account' : 'Welcome to UyMahal'}</h1>
        <p className="auth-subtitle">
          {mode === 'signup'
            ? 'Sign up to compare local grocery prices.'
            : 'Sign in to continue to your account.'}
        </p>

        <div className="auth-tabs" role="tablist" aria-label="Account access">
          <button
            type="button"
            className={mode === 'login' ? 'active' : ''}
            onClick={() => changeMode('login')}
          >
            Log in
          </button>
          <button
            type="button"
            className={mode === 'signup' ? 'active' : ''}
            onClick={() => changeMode('signup')}
          >
            Sign up
          </button>
        </div>

        <form onSubmit={submit} className="auth-form">
          {mode === 'signup' && (
            <>
              <label>
                Full name
                <input
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  autoComplete="name"
                  placeholder="Your full name"
                  maxLength={80}
                  required
                />
              </label>
              <label>
                Username
                <input
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  autoComplete="username"
                  placeholder="Choose a username"
                  minLength={3}
                  maxLength={30}
                  required
                />
              </label>
              <label>
                Email address
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  autoComplete="email"
                  placeholder="you@example.com"
                  required
                />
              </label>
            </>
          )}
          {mode === 'login' && (
            <label>
              Username or email
              <input
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                autoComplete="username"
                placeholder="Enter username or email"
                required
              />
            </label>
          )}
          <label>
            Password
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              autoComplete={mode === 'signup' ? 'new-password' : 'current-password'}
              placeholder={mode === 'signup' ? 'At least 8 characters' : 'Enter your password'}
              minLength={mode === 'signup' ? 8 : undefined}
              required
            />
          </label>
          {message && (
            <div className={`auth-message ${error ? 'is-error' : 'is-success'}`} role="alert">
              {message}
            </div>
          )}
          <button className="auth-submit" type="submit" disabled={busy}>
            {busy ? 'Please wait…' : mode === 'signup' ? 'Create account' : 'Log in'}
          </button>
        </form>
        <p className="auth-switch">
          {mode === 'signup' ? 'Already have an account?' : 'New to UyMahal?'}{' '}
          <button type="button" onClick={() => changeMode(mode === 'signup' ? 'login' : 'signup')}>
            {mode === 'signup' ? 'Log in' : 'Create an account'}
          </button>
        </p>
        <p className="auth-footnote">
          Admin accounts are created by the system administrator. Public registration creates user
          accounts only.
        </p>
      </section>
    </main>
  );
}