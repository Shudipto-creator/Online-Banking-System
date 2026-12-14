import React, { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { api } from "../services/api";
import { clearFirebaseSession, finishEmailLink, isEmailSignInLink, sendEmailLink } from "../firebase";

export default function VerifyOperation() {
  const params = new URLSearchParams(window.location.search);
  const type = params.get("type");
  const transferId = params.get("transfer_id");
  const challengeId = params.get("challenge_id");
  const targetId = params.get("target_id");
  const challengeToken = params.get("challenge_token");
  const destinationNumber = params.get("destination_account_number");
  const nickname = params.get("nickname");
  const configuredPwaUrl = import.meta.env.VITE_PWA_BASE_URL || "http://localhost:5174";
  const requestedReturnUrl = params.get("return_url") || configuredPwaUrl;
  let returnUrl = configuredPwaUrl;
  try {
    const requested = new URL(requestedReturnUrl);
    const allowed = new URL(configuredPwaUrl);
    // Do not turn the post-verification page into an arbitrary external link.
    if (requested.origin === allowed.origin) returnUrl = requested.href;
  } catch {
    returnUrl = configuredPwaUrl;
  }

  const [email, setEmail] = useState(
    params.get("email") || sessionStorage.getItem("finn_email_for_link") || ""
  );
  const [message, setMessage] = useState("Complete the email link to approve the pending operation.");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [needsEmail, setNeedsEmail] = useState(false);
  const [linkSent, setLinkSent] = useState(false);
  const navigate = useNavigate();
  const operationFlow = Boolean(type && challengeId && challengeToken && email);

  const sendLink = async () => {
    if (!email.trim()) {
      setNeedsEmail(true);
      throw new Error("Enter the email address registered with FINN.");
    }
    if (!operationFlow) throw new Error("The operation verification details are incomplete.");
    setBusy(true);
    setError("");
    try {
      await sendEmailLink(email.trim(), window.location.href);
      sessionStorage.setItem(`finn_operation_link_${challengeId}`, "sent");
      sessionStorage.setItem("finn_email_for_link", email.trim());
      setLinkSent(true);
      setMessage(`A secure confirmation link was sent to ${email.trim()}. Open it, then return to this page.`);
    } catch (err) {
      setError(err.message || "Could not send the Firebase email link.");
    } finally {
      setBusy(false);
    }
  };

  useEffect(() => {
    if (!operationFlow || isEmailSignInLink()) {
      if (isEmailSignInLink() && !email) setNeedsEmail(true);
      return;
    }
    const sentKey = `finn_operation_link_${challengeId}`;
    if (sessionStorage.getItem(sentKey) === "sent") {
      setLinkSent(true);
      setMessage(`A confirmation link was already sent to ${email}. Open that email, or resend the link below.`);
      return;
    }
    let active = true;
    setBusy(true);
    sendEmailLink(email.trim(), window.location.href)
      .then(() => {
        if (!active) return;
        sessionStorage.setItem(sentKey, "sent");
        sessionStorage.setItem("finn_email_for_link", email.trim());
        setLinkSent(true);
        setMessage(`A secure confirmation link was sent to ${email.trim()}. Open it, then return to this page.`);
      })
      .catch((err) => {
        if (active) setError(err.message || "Could not send the Firebase email link.");
      })
      .finally(() => {
        if (active) setBusy(false);
      });
    return () => { active = false; };
  }, [operationFlow, challengeId, email]);

  async function complete(event) {
    event.preventDefault();
    setBusy(true);
    setError("");
    try {
      if (!isEmailSignInLink()) throw new Error("Invalid or expired Firebase email link.");
      if (!challengeId || !challengeToken) throw new Error("The operation challenge is missing. Restart the operation in FINN.");
      const credential = await finishEmailLink(email.trim(), window.location.href);
      const token = await credential.user.getIdToken(true);
      const body = { challenge_id: challengeId, challenge_token: challengeToken, firebase_id_token: token };
      let result;
      if (type === "transfer" && transferId) {
        result = await api("/verification/complete", { method: "POST", body: {
          ...body, operation_type: "transfer", target_id: transferId
        }});
        setMessage(`Transfer ${result.reference} completed. Amount: ${result.amount} ${result.currency}.`);
      } else if (type === "beneficiary" && destinationNumber && nickname && targetId) {
        result = await api("/verification/complete", { method: "POST", body: {
          ...body, operation_type: "beneficiary_add", target_id: targetId,
          destination_account_number: destinationNumber, nickname
        }});
        setMessage("Beneficiary verified and added to your FINN account.");
      } else {
        throw new Error("The operation type or details are invalid.");
      }
      await clearFirebaseSession();
      sessionStorage.removeItem("finn_email_for_link");
      sessionStorage.removeItem(`finn_operation_link_${challengeId}`);
      setLinkSent(false);
    } catch (err) {
      setError(err.message || "Operation verification failed");
    } finally {
      setBusy(false);
    }
  }

  const emailLink = isEmailSignInLink();

  return <div className="auth-page"><section className="auth-card">
    <div className="auth-logo">FINN<span>.</span></div>
    <h1>Confirm banking operation</h1>
    <p>Firebase verifies your email ownership. FINN then checks the single-use operation challenge on the server.</p>
    {message && <div className="notice">{message}</div>}
    {error && <div className="error" role="alert">{error}</div>}
    {emailLink && <form onSubmit={complete}>
      <div className="field"><label>Email address</label><input type="email" value={email} onChange={e => setEmail(e.target.value)} required /></div>
      {needsEmail && <p className="muted">Enter the email address that received the link.</p>}
      <button className="button" disabled={busy} style={{width:"100%"}}>{busy ? "Confirming..." : "Verify and confirm"}</button>
    </form>}
    {!emailLink && operationFlow && <div className="actions">
      <button className="button" disabled={busy} onClick={sendLink}>{busy ? "Sending..." : linkSent ? "Resend email link" : "Send email link"}</button>
    </div>}
    {!emailLink && !operationFlow && <div className="actions"><button className="button" onClick={() => navigate("/dashboard")}>Return to FINN</button></div>}
    <div className="auth-foot">
      <Link className="link" to="/dashboard">Back to FINN portal</Link>
      {operationFlow && <a className="link" href={returnUrl}>Return to FINN PWA</a>}
    </div>
  </section></div>;
}
