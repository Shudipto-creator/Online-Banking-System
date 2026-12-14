import React, { useEffect, useState } from "react";
import { api } from "../services/api";

export default function Admin() {
  const [registrations, setRegistrations] = useState([]);
  const [customers, setCustomers] = useState([]);
  const [accounts, setAccounts] = useState([]);
  const [audit, setAudit] = useState([]);
  const [recon, setRecon] = useState(null);
  const [chain, setChain] = useState(null);
  const [limits, setLimits] = useState({
    per_transaction_limit:"20000.00",
    daily_limit:"50000.00",
    email_verification_threshold:"1000.00",
  });
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [busy, setBusy] = useState(false);

  async function load() {
    setError("");
    try {
      const [r,c,a,x,v,ac,l] = await Promise.all([
        api("/admin/registrations"), api("/admin/customers"), api("/admin/audit?limit=30"),
        api("/admin/reconciliation"), api("/admin/audit/verify"), api("/admin/accounts"), api("/admin/limits")
      ]);
      setRegistrations(r.items); setCustomers(c.items); setAudit(a.items);
      setRecon(x); setChain(v); setAccounts(ac.items); setLimits(l);
    } catch (err) { setError(err.message); }
  }

  useEffect(() => { load(); }, []);

  async function decide(id, decision) {
    setBusy(true); setError(""); setNotice("");
    try {
      const result = await api(`/admin/registrations/${encodeURIComponent(id)}/${decision}`, {method:"POST"});
      setNotice(decision === "approve"
        ? `Registration approved. New account ending ${result.masked_account_number.slice(-4)} created.`
        : "Registration rejected.");
      await load();
    } catch (err) { setError(err.message); }
    finally { setBusy(false); }
  }

  async function setAccountState(id, frozen) {
    setBusy(true); setError(""); setNotice("");
    try {
      const result = await api(`/admin/accounts/${encodeURIComponent(id)}/${frozen?"freeze":"unfreeze"}`, {method:"POST"});
      setNotice(`Account status changed to ${result.status}.`);
      await load();
    } catch (err) { setError(err.message); }
    finally { setBusy(false); }
  }

  async function saveLimits(event) {
    event.preventDefault(); setBusy(true); setError(""); setNotice("");
    try {
      await api("/admin/limits", {method:"PUT", body:limits});
      setNotice("Banking limits updated.");
      await load();
    } catch (err) { setError(err.message); }
    finally { setBusy(false); }
  }

  return <>
    <div className="page-heading">
      <div><div className="eyebrow">Administration</div><h1>Bank operations</h1><p>Review customer registrations, accounts, banking limits, audit events and reconciliation.</p></div>
      <button className="button button-light" onClick={load} disabled={busy}>Refresh data</button>
    </div>
    {error && <div className="error" role="alert">{error}</div>}
    {notice && <div className="notice" role="status">{notice}</div>}
    <div className="grid grid-3" style={{marginBottom:20}}>
      <section className="card"><div className="card-title">Pending registrations</div><div className="balance">{registrations.length}</div></section>
      <section className="card"><div className="card-title">Customer accounts</div><div className="balance">{accounts.length}</div></section>
      <section className="card"><div className="card-title">Audit chain</div><div className="balance" style={{fontSize:24}}>{chain ? chain.valid ? "Valid" : "Broken" : "Checking"}</div><div className="muted">{chain?.checked ?? 0} entries checked</div></section>
    </div>
    <section className="card" style={{marginBottom:20}}>
      <h2 style={{marginBottom:16}}>Registration queue</h2>
      <div className="table-wrap"><table><thead><tr><th>Customer</th><th>Email</th><th>Verified</th><th>Requested</th><th>Decision</th></tr></thead><tbody>
        {registrations.map(u=><tr key={u.id}>
          <td>{u.full_name}</td><td>{u.email}</td><td>{u.email_verified?"Yes":"No"}</td>
          <td>{new Date(u.created_at).toLocaleDateString()}</td>
          <td><div className="actions">
            <button className="button button-small" disabled={busy || !u.email_verified} onClick={()=>decide(u.id,"approve")}>Approve</button>
            <button className="button button-danger button-small" disabled={busy} onClick={()=>decide(u.id,"reject")}>Reject</button>
          </div></td>
        </tr>)}
        {!registrations.length && <tr><td colSpan="5">No pending registrations.</td></tr>}
      </tbody></table></div>
    </section>
    <section className="card" style={{marginBottom:20}}>
      <h2 style={{marginBottom:16}}>Account controls</h2>
      <div className="table-wrap"><table><thead><tr><th>Account</th><th>Type</th><th>Owner</th><th>Balance</th><th>Status</th><th>Action</th></tr></thead><tbody>
        {accounts.map(a=><tr key={a.id}>
          <td>{a.account_number}</td><td>{a.account_type}</td><td>{customers.find(c=>c.id===a.owner_id)?.full_name || "Customer"}</td>
          <td>{Number(a.balance).toFixed(2)} {a.currency}</td><td><span className="status">{a.status}</span></td>
          <td><button className={a.status==="frozen"?"button button-light button-small":"button button-danger button-small"}
            disabled={busy || a.status==="closed"} onClick={()=>setAccountState(a.id,a.status!=="frozen")}>
            {a.status==="frozen"?"Unfreeze":"Freeze"}
          </button></td>
        </tr>)}
        {!accounts.length && <tr><td colSpan="6">No accounts found.</td></tr>}
      </tbody></table></div>
    </section>
    <div className="grid grid-2">
      <section className="card">
        <h2 style={{marginBottom:16}}>Banking limits</h2>
        <form onSubmit={saveLimits}>
          <div className="field"><label>Per transaction limit (CNY)</label><input type="number" min="0.01" step="0.01" required value={limits.per_transaction_limit} onChange={e=>setLimits(v=>({...v,per_transaction_limit:e.target.value}))}/></div>
          <div className="field"><label>Daily account limit (CNY)</label><input type="number" min="0.01" step="0.01" required value={limits.daily_limit} onChange={e=>setLimits(v=>({...v,daily_limit:e.target.value}))}/></div>
          <div className="field"><label>Email verification threshold (CNY)</label><input type="number" min="0.01" step="0.01" required value={limits.email_verification_threshold} onChange={e=>setLimits(v=>({...v,email_verification_threshold:e.target.value}))}/></div>
          <button className="button" disabled={busy}>Save limits</button>
        </form>
      </section>
      <section className="card">
        <h2 style={{marginBottom:16}}>Reconciliation</h2>
        <div className={recon?.balanced?"notice":"error"}>{recon ? recon.balanced ? "Every account balance matches the ledger total." : "A mismatch was detected. Review the account details." : "Checking..."}</div>
        <p className="muted">{recon?.accounts_checked ?? 0} accounts checked</p>
        {recon?.items?.filter(x=>!x.balanced).map(x=><p key={x.account_id}>Account {x.masked_account}: balance {x.balance}, ledger {x.ledger_total}</p>)}
      </section>
    </div>
    <section className="card" style={{marginTop:20}}>
      <h2 style={{marginBottom:16}}>Customer directory</h2>
      <div className="table-wrap"><table><thead><tr><th>Customer</th><th>Email</th><th>Status</th><th>Accounts</th></tr></thead><tbody>
        {customers.map(u=><tr key={u.id}><td>{u.full_name}</td><td>{u.email}</td><td><span className="status">{u.status}</span></td><td>{u.account_count}</td></tr>)}
      </tbody></table></div>
    </section>
    <section className="card" style={{marginTop:20}}>
      <h2 style={{marginBottom:16}}>Recent audit events</h2>
      <div className="table-wrap"><table><thead><tr><th>Time</th><th>Actor</th><th>Event</th><th>Entity</th></tr></thead><tbody>
        {audit.map(x=><tr key={x.id}><td>{new Date(x.created_at).toLocaleString()}</td><td>{x.actor_id||"System"}</td><td>{x.event_type}</td><td>{x.entity_type}</td></tr>)}
        {!audit.length && <tr><td colSpan="4">No audit events found.</td></tr>}
      </tbody></table></div>
    </section>
  </>;
}