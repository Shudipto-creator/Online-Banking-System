import React, { useState } from "react";
import { Link } from "react-router-dom";
import { authApi } from "../services/api";
import { sendEmailLink } from "../firebase";

export default function Register() {
  const [form, setForm] = useState({full_name:"", email:"", phone:"", password:""});
  const [error, setError] = useState("");
  const [sent, setSent] = useState(false);
  const [busy, setBusy] = useState(false);
  const update = (key) => (event) => setForm(value => ({...value,[key]:event.target.value}));

  async function submit(event) {
    event.preventDefault();
    setError("");
    setBusy(true);
    try {
      await authApi.register(form);
      sessionStorage.setItem("finn_email_for_link", form.email.trim().toLowerCase());
      await sendEmailLink(form.email.trim(), `${window.location.origin}/verify-email`);
      setSent(true);
    } catch (err) {
      setError(err.message || "Registration could not be completed");
    } finally {
      setBusy(false);
    }
  }

  return <div className="auth-page"><section className="auth-card">
    <div className="auth-logo">FINN<span>.</span></div>
    <h1>Create your account</h1>
    <p>Register with your details. A bank administrator must approve your application.</p>
    {sent ? <div className="notice">A Firebase email sign-in link has been requested for <strong>{form.email}</strong>. Open it on this device to verify ownership. After verification, your registration remains pending until an administrator approves it.</div> :
    <form onSubmit={submit}>
      <div className="field"><label>Full name</label><input value={form.full_name} onChange={update("full_name")} minLength="2" maxLength="120" required /></div>
      <div className="field"><label>Email address</label><input type="email" value={form.email} onChange={update("email")} required /></div>
      <div className="field"><label>Phone (optional)</label><input type="tel" value={form.phone} onChange={update("phone")} /></div>
      <div className="field"><label>Password</label><input type="password" value={form.password} onChange={update("password")} minLength="10" maxLength="72" autoComplete="new-password" required /><span className="muted">At least 10 characters, including a letter and a digit.</span></div>
      {error && <div className="error" role="alert">{error}</div>}
      <button className="button" disabled={busy} style={{width:"100%"}}>{busy ? "Creating account..." : "Create account"}</button>
    </form>}
    <div className="auth-foot"><Link className="link" to="/login">Back to sign in</Link></div>
  </section></div>;
}