import React, { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

export default function Login() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(event) {
    event.preventDefault();
    setError("");
    setBusy(true);
    try {
      const user = await login(email.trim(), password);
      navigate(user.role === "admin" ? "/admin" : "/dashboard");
    } catch (err) {
      setError(err.message || "Unable to sign in");
    } finally {
      setBusy(false);
    }
  }

  return <div className="auth-page"><section className="auth-card">
    <div className="auth-logo">FINN<span>.</span></div>
    <h1>Welcome back</h1>
    <p>Sign in to your FINN banking workspace.</p>
    <form onSubmit={submit}>
      <div className="field"><label>Email address</label><input type="email" autoComplete="username" value={email} onChange={e => setEmail(e.target.value)} required /></div>
      <div className="field"><label>Password</label><input type="password" autoComplete="current-password" value={password} onChange={e => setPassword(e.target.value)} required /></div>
      {error && <div className="error" role="alert">{error}</div>}
      <button className="button" disabled={busy} style={{width:"100%"}}>{busy ? "Signing in..." : "Sign in"}</button>
    </form>
    <div className="auth-foot">New to FINN? <Link className="link" to="/register">Create an account</Link></div>
    <div className="auth-foot"><Link className="link" to="/verify-email">Already registered? Verify your email</Link></div>
  </section></div>;
}