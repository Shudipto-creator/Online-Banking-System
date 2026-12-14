import React, { useEffect, useState } from "react";
import { api } from "../services/api";
import { sendEmailLink } from "../firebase";
import { useAuth } from "../context/AuthContext";

export default function Transfer() {
  const { user } = useAuth();
  const [accounts, setAccounts] = useState([]);
  const [form, setForm] = useState({source_account_id:"", destination_account_number:"", amount:"", description:""});
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [idempotencyKey, setIdempotencyKey] = useState(() => crypto.randomUUID());
  useEffect(()=>{api("/accounts").then(r=>{setAccounts(r.items);if(r.items[0])setForm(v=>({...v,source_account_id:r.items[0].id}));}).catch(e=>setError(e.message));},[]);

  async function submit(event) {
    event.preventDefault(); setError(""); setMessage(""); setBusy(true);
    try {
      const prepared = await api("/transfers/prepare", {method:"POST", body:{
        ...form, amount:form.amount, idempotency_key:idempotencyKey
      }});
      if (prepared.status === "completed") {
        setMessage(`This request was already completed. Reference: ${prepared.reference}`);
        setIdempotencyKey(crypto.randomUUID());
        return;
      }
      if (prepared.verification_required) {
        const params = new URLSearchParams({
          type:"transfer", transfer_id:prepared.transfer_id,
          challenge_id:prepared.challenge_id, challenge_token:prepared.challenge_token
        });
        const continueUrl = `${window.location.origin}/verify-operation?${params.toString()}`;
        sessionStorage.setItem("finn_email_for_link", user.email);
        await sendEmailLink(user.email, continueUrl);
        setMessage("A Firebase email sign-in link has been sent. Open it to approve this transfer. The operation challenge expires after three minutes.");
      } else {
        const receipt = await api(`/transfers/${encodeURIComponent(prepared.transfer_id)}/confirm`, {method:"POST",body:{}});
        setMessage(`Transfer completed. Reference: ${receipt.reference}. Amount: ${receipt.amount} ${receipt.currency}.`);
        setIdempotencyKey(crypto.randomUUID());
      }
    } catch(err){setError(err.message || "Transfer could not be prepared");}
    finally{setBusy(false);}
  }

  return <>
    <div className="page-heading"><div><div className="eyebrow">Payments</div><h1>Transfer money</h1><p>Send funds to an active FINN account. External transfers are not supported in this prototype.</p></div></div>
    <section className="card" style={{maxWidth:700}}>
      <h2 style={{marginBottom:20}}>Transfer details</h2>
      <form onSubmit={submit}>
        <div className="field"><label>From account</label><select value={form.source_account_id} onChange={e=>setForm(v=>({...v,source_account_id:e.target.value}))} required>{accounts.map(a=><option key={a.id} value={a.id}>{a.account_type} · {a.account_number} · {a.balance} {a.currency}</option>)}</select></div>
        <div className="field"><label>Recipient account number</label><input value={form.destination_account_number} onChange={e=>setForm(v=>({...v,destination_account_number:e.target.value}))} required minLength="6" maxLength="24" /></div>
        <div className="field"><label>Amount (CNY)</label><input type="number" inputMode="decimal" min="0.01" step="0.01" value={form.amount} onChange={e=>setForm(v=>({...v,amount:e.target.value}))} required /></div>
        <div className="field"><label>Payment description</label><input maxLength="140" value={form.description} onChange={e=>setForm(v=>({...v,description:e.target.value}))} /></div>
        <div className="notice">Transfers of CNY 1,000 or more, or transfers that reach the configured daily verification threshold, require fresh Firebase email-link verification. Daily and per-transfer limits are enforced by the backend.</div>
        {error && <div className="error" role="alert">{error}</div>}
        {message && <div className="notice" role="status">{message}</div>}
        <button className="button" disabled={busy || !accounts.length}>{busy?"Processing...":message.startsWith("A Firebase email")?"Resend verification link / retry":"Review and submit transfer"}</button>
      </form>
    </section>
  </>;
}