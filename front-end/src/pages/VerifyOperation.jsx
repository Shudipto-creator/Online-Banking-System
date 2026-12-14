import React, { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { api } from "../services/api";
import { clearFirebaseSession, finishEmailLink, isEmailSignInLink } from "../firebase";

export default function VerifyOperation() {
  const [email, setEmail] = useState(sessionStorage.getItem("finn_email_for_link") || "");
  const [message, setMessage] = useState("Complete the email link to approve the pending operation.");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [needsEmail, setNeedsEmail] = useState(false);
  const navigate = useNavigate();

  const params = new URLSearchParams(window.location.search);
  const type = params.get("type");
  const transferId = params.get("transfer_id");
  const challengeId = params.get("challenge_id");
  const targetId = params.get("target_id");
  const challengeToken = params.get("challenge_token");
  const destinationNumber = params.get("destination_account_number");
  const nickname = params.get("nickname");

  useEffect(() => {
    if (isEmailSignInLink() && !email) setNeedsEmail(true);
  }, [email]);

  async function complete(event) {
    event.preventDefault();
    setBusy(true); setError("");
    try {
      if (!isEmailSignInLink()) throw new Error("Invalid or expired Firebase email link.");
      if (!challengeId || !challengeToken) throw new Error("The operation challenge is missing. Restart the operation in FINN.");
      const credential = await finishEmailLink(email.trim(), window.location.href);
      const token = await credential.user.getIdToken(true);
      const body = {challenge_id:challengeId, challenge_token:challengeToken, firebase_id_token:token};
      let result;
      if (type === "transfer" && transferId) {
        result = await api("/verification/complete", {method:"POST", body:{
          ...body, operation_type:"transfer", target_id:transferId
        }});
        setMessage(`Transfer ${result.reference} completed. Amount: ${result.amount} ${result.currency}.`);
      } else if (type === "beneficiary" && destinationNumber && nickname) {
        result = await api("/verification/complete", {method:"POST", body:{
          ...body, operation_type:"beneficiary_add", target_id:targetId,
          destination_account_number:destinationNumber, nickname
        }});
        setMessage("Beneficiary verified and added to your FINN account.");
      } else {
        throw new Error("The operation type or details are invalid.");
      }
      await clearFirebaseSession();
      sessionStorage.removeItem("finn_email_for_link");
    } catch (err) {
      setError(err.message || "Operation verification failed");
    } finally { setBusy(false); }
  }

  return <div className="auth-page"><section className="auth-card">
    <div className="auth-logo">FINN<span>.</span></div>
    <h1>Confirm banking operation</h1>
    <p>Firebase verifies your email ownership. FINN then checks the single-use operation challenge on the server.</p>
    {message && <div className="notice">{message}</div>}
    {error && <div className="error" role="alert">{error}</div>}
    {isEmailSignInLink() && <form onSubmit={complete}>
      <div className="field"><label>Email address</label><input type="email" value={email} onChange={e => setEmail(e.target.value)} required /></div>
      {needsEmail && <p className="muted">Enter the email address that received the link.</p>}
      <button className="button" disabled={busy} style={{width:"100%"}}>{busy ? "Confirming..." : "Verify and confirm"}</button>
    </form>}
    {!isEmailSignInLink() && <div className="actions"><button className="button" onClick={() => navigate("/dashboard")}>Return to FINN</button></div>}
    <div className="auth-foot"><Link className="link" to="/dashboard">Back to dashboard</Link></div>
  </section></div>;
}