import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { authApi } from "../services/api";
import { clearFirebaseSession, finishEmailLink, isEmailSignInLink, sendEmailLink } from "../firebase";

export default function VerifyEmail() {
  const [email, setEmail] = useState(new URLSearchParams(window.location.search).get("email") || sessionStorage.getItem("finn_email_for_link") || "");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [needsEmail, setNeedsEmail] = useState(false);

  useEffect(() => {
    if (isEmailSignInLink()) {
      const saved = sessionStorage.getItem("finn_email_for_link") || "";
      if (saved) setEmail(saved);
      else setNeedsEmail(true);
    }
  }, []);

  async function requestLink(event) {
    event.preventDefault();
    setBusy(true); setError(""); setMessage("");
    try {
      const normalizedEmail = email.trim().toLowerCase();
      if (!normalizedEmail) throw new Error("Enter the email address used for registration.");
      await sendEmailLink(normalizedEmail, `${window.location.origin}/verify-email`);
      sessionStorage.setItem("finn_email_for_link", normalizedEmail);
      setMessage("A new Firebase sign-in link has been sent. Open it from your email, then return to this page to complete verification.");
    } catch (err) {
      setError(err.message || "Could not send a new verification link");
    } finally { setBusy(false); }
  }

  async function complete(event) {
    event.preventDefault();
    setBusy(true); setError(""); setMessage("");
    try {
      if (!isEmailSignInLink()) throw new Error("This is not a valid FINN email sign-in link. Request a new link.");
      const result = await finishEmailLink(email.trim(), window.location.href);
      const idToken = await result.user.getIdToken(true);
      const user = await authApi.verifyEmail(idToken);
      await clearFirebaseSession();
      sessionStorage.removeItem("finn_email_for_link");
      setMessage(`Email verified for ${user.email}. Your registration status is now: ${user.status}. An administrator must approve the account before you can sign in.`);
      setNeedsEmail(false);
    } catch (err) {
      setError(err.message || "Email verification failed");
    } finally { setBusy(false); }
  }

  return <div className="auth-page"><section className="auth-card">
    <div className="auth-logo">FINN<span>.</span></div>
    <h1>Verify your email</h1>
    <p>Complete the Firebase email-link sign-in to prove ownership of your email address.</p>
    {message && <div className="notice">{message}</div>}
    {error && <div className="error" role="alert">{error}</div>}
    {!isEmailSignInLink() && <form onSubmit={requestLink}>
      <div className="field"><label>Email address used for registration</label><input type="email" value={email} onChange={e => setEmail(e.target.value)} required /></div>
      <button className="button" style={{width:"100%"}} disabled={busy}>{busy ? "Sending link..." : "Send or resend email link"}</button>
    </form>}
    {isEmailSignInLink() && <form onSubmit={complete}>
      <div className="field"><label>Email address used for registration</label><input type="email" value={email} onChange={e => setEmail(e.target.value)} required /></div>
      <button className="button" style={{width:"100%"}} disabled={busy}>{busy ? "Verifying..." : "Complete verification"}</button>
      {needsEmail && <p className="muted">Enter the email address that received this link.</p>}
    </form>}
    <div className="auth-foot"><Link className="link" to="/login">Return to sign in</Link></div>
  </section></div>;
}