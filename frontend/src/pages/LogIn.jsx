import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { apiRequest } from "../services/api";

function Login({ onLogin }) {
  const [identity, setIdentity] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");

  const navigate = useNavigate();

  async function handleLogin(e) {
    e.preventDefault();
    setError("");
    try {
      const result = await apiRequest("/api/auth/login", {
        method: "POST",
        body: JSON.stringify({ identity, password }),
      });
      const account = {
        ...result.user,
        name: result.user.fullName || result.user.full_name || result.user.username,
      };
      onLogin(account);
      navigate(account.role === "admin" ? "/admin/dashboard" : "/");
    } catch (requestError) {
      setError(requestError.message);
    }
  }

  return (
    <div className="form-container">
      <h2>Welcome back!</h2>
      <p>Sign in to manage your basket and the prices you share.</p>

      <form onSubmit={handleLogin}>
        <label>Username or email</label>
        <input
          type="text"
          value={identity}
          onChange={(e) => setIdentity(e.target.value)}
          autoComplete="username"
          placeholder="Your username or email"
          required
        />

        <label>Password</label>
        <input
          type="password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          required
        />

        {error && <p className="error">{error}</p>}

        <button type="submit" className="auth-button">Sign in</button>
      </form>

      <p>
        New to UyMahal? <Link to="/register">Create an account</Link>
      </p>
    </div>
  );
}

export default Login;
