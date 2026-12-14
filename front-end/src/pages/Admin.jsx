import React, { useEffect, useState } from "react";
import { api } from "../services/api";

export default function Admin(){
  const [registrations,setRegistrations]=useState([]);
  const [customers,setCustomers]=useState([]);
  const [audit,setAudit]=useState([]);
  const [recon,setRecon]=useState(null);
  const [chain,setChain]=useState(null);
  const [error,setError]=useState("");
  async function load(){
    try{
      const [r,c,a,x,v]=await Promise.all([
        api("/admin/registrations"),api("/admin/customers"),api("/admin/audit?limit=30"),
        api("/admin/reconciliation"),api("/admin/audit/verify")
      ]);
      setRegistrations(r.items);setCustomers(c.items);setAudit(a.items);setRecon(x);setChain(v);
    }catch(e){setError(e.message);}
  }
  useEffect(()=>{load();},[]);
  async function decide(id,decision){try{await api(`/admin/registrations/${encodeURIComponent(id)}/${decision}`,{method:"POST"});await load();}catch(e){setError(e.message);}}
  return <>
    <div className="page-heading"><div><div className="eyebrow">Administration</div><h1>Bank operations</h1><p>Review customer registrations, monitor audit activity and check account reconciliation.</p></div><button className="button button-light" onClick={load}>Refresh</button></div>
    {error&&<div className="error">{error}</div>}
    <div className="grid grid-3" style={{marginBottom:20}}>
      <section className="card"><div className="card-title">Pending registrations</div><div className="balance">{registrations.length}</div></section>
      <section className="card"><div className="card-title">Customers</div><div className="balance">{customers.length}</div></section>
      <section className="card"><div className="card-title">Audit chain</div><div className="balance" style={{fontSize:24}}>{chain?chain.valid?"Valid":"Broken":"Checking"}</div><div className="muted">{chain?.checked ?? 0} entries verified</div></section>
    </div>
    <section className="card" style={{marginBottom:20}}><h2 style={{marginBottom:16}}>Registration queue</h2><div className="table-wrap"><table><thead><tr><th>Customer</th><th>Email</th><th>Email verified</th><th>Requested</th><th>Decision</th></tr></thead><tbody>
      {registrations.map(u=><tr key={u.id}><td>{u.full_name}</td><td>{u.email}</td><td>{u.email_verified?"Yes":"No"}</td><td>{new Date(u.created_at).toLocaleDateString()}</td><td><div className="actions"><button className="button button-small" disabled={!u.email_verified} onClick={()=>decide(u.id,"approve")}>Approve</button><button className="button button-danger button-small" onClick={()=>decide(u.id,"reject")}>Reject</button></div></td></tr>)}
      {!registrations.length&&<tr><td colSpan="5">No pending registrations.</td></tr>}
    </tbody></table></div></section>
    <div className="grid grid-2">
      <section className="card"><h2 style={{marginBottom:16}}>Customer directory</h2><div className="table-wrap"><table><thead><tr><th>Customer</th><th>Status</th><th>Accounts</th></tr></thead><tbody>
        {customers.map(u=><tr key={u.id}><td>{u.full_name}<div className="muted">{u.email}</div></td><td><span className="status">{u.status}</span></td><td>{u.account_count}</td></tr>)}
      </tbody></table></div></section>
      <section className="card"><h2 style={{marginBottom:16}}>Reconciliation</h2><div className={recon?.balanced?"notice":"error"}>{recon?recon.balanced?"All account balances match their ledger totals.":"Reconciliation mismatch found.": "Checking..."}</div><p className="muted">{recon?.accounts_checked ?? 0} accounts checked</p></section>
    </div>
    <section className="card" style={{marginTop:20}}><h2 style={{marginBottom:16}}>Recent audit events</h2><div className="table-wrap"><table><thead><tr><th>Time</th><th>Actor</th><th>Event</th><th>Entity</th></tr></thead><tbody>
      {audit.map(x=><tr key={x.id}><td>{new Date(x.created_at).toLocaleString()}</td><td>{x.actor_id||"System"}</td><td>{x.event_type}</td><td>{x.entity_type}</td></tr>)}
      {!audit.length&&<tr><td colSpan="4">No audit events found.</td></tr>}
    </tbody></table></div></section>
  </>;
}