import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { api } from "../services/api";

const money = (value, currency = "CNY") => new Intl.NumberFormat("en-US", {
  style:"currency", currency, minimumFractionDigits:2
}).format(Number(value || 0));

export default function Dashboard() {
  const [accounts, setAccounts] = useState([]);
  const [transactions, setTransactions] = useState([]);
  const [selected, setSelected] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);

  async function load() {
    setLoading(true); setError("");
    try {
      const result = await api("/accounts");
      setAccounts(result.items);
      const id = selected || result.items[0]?.id;
      if (id) {
        setSelected(id);
        const history = await api(`/accounts/${encodeURIComponent(id)}/transactions?page=1&page_size=8`);
        setTransactions(history.items);
      } else setTransactions([]);
    } catch (err) { setError(err.message); }
    finally { setLoading(false); }
  }

  useEffect(() => { load(); }, []);

  const total = accounts.reduce((sum, account) => sum + Number(account.balance), 0);

  return <>
    <div className="page-heading">
      <div><div className="eyebrow">Customer overview</div><h1>Your money, in view.</h1><p>Review your account balances and recent internal transfers.</p></div>
      <Link className="button" to="/transfer">Make a transfer</Link>
    </div>
    {error && <div className="error">{error}</div>}
    {loading ? <div className="card">Loading account data...</div> : <>
      <div className="grid grid-3" style={{marginBottom:22}}>
        <section className="card"><div className="card-title">Total available balance</div><div className="balance">{money(total)}</div><div className="muted">Across {accounts.length} FINN account(s)</div></section>
        <section className="card"><div className="card-title">Active accounts</div><div className="balance">{accounts.filter(a=>a.status==="active").length}</div><div className="muted">Frozen accounts cannot send or receive transfers</div></section>
        <section className="card"><div className="card-title">Transfer currency</div><div className="balance">CNY</div><div className="muted">Internal transfers only</div></section>
      </div>
      <section className="card" style={{marginBottom:22}}>
        <div className="page-heading"><div><div className="eyebrow">Accounts</div><h2>Your accounts</h2></div></div>
        <div className="grid grid-3">
          {accounts.map(account=><article key={account.id} className="card" style={{background:"#f7f9f5",boxShadow:"none"}}>
            <div className="card-title">{account.account_type} account</div>
            <div className="balance" style={{fontSize:25}}>{money(account.balance, account.currency)}</div>
            <p className="muted">{account.account_number} · <span className="status">{account.status}</span></p>
            <button className="button button-light button-small" onClick={()=>setSelected(account.id)}>View history</button>
          </article>)}
        </div>
        {accounts.length===0 && <p>No accounts have been assigned yet. Contact the administrator after registration approval.</p>}
      </section>
      <section className="card">
        <div className="page-heading"><div><div className="eyebrow">Activity</div><h2>Recent transactions</h2></div>
          {selected && <a className="link" href={`http://localhost:8000/api/accounts/${selected}/statement.csv`} onClick={e=>{e.preventDefault(); const token=sessionStorage.getItem("finn_access_token"); fetch(`http://localhost:8000/api/accounts/${selected}/statement.csv`,{headers:{Authorization:`Bearer ${token}`}}).then(r=>r.blob()).then(blob=>{const url=URL.createObjectURL(blob);const a=document.createElement("a");a.href=url;a.download="finn-statement.csv";a.click();URL.revokeObjectURL(url);});}}>Export CSV</a>}
        </div>
        <div className="field" style={{maxWidth:320}}><label>Account history</label><select value={selected} onChange={async e=>{setSelected(e.target.value);try{const r=await api(`/accounts/${e.target.value}/transactions?page=1&page_size=8`);setTransactions(r.items);}catch(err){setError(err.message);}}}>{accounts.map(a=><option value={a.id} key={a.id}>{a.account_type} · {a.account_number}</option>)}</select></div>
        <div className="table-wrap"><table><thead><tr><th>Date</th><th>Reference</th><th>Description</th><th>Amount</th><th>Status</th></tr></thead>
          <tbody>{transactions.map(t=><tr key={t.id}><td>{new Date(t.created_at).toLocaleString()}</td><td>{t.reference}</td><td>{t.description}</td><td className={t.amount>=0?"positive":"negative"}>{t.amount>=0?"+":"−"}{money(Math.abs(Number(t.amount)),t.currency)}</td><td><span className="status">{t.direction}</span></td></tr>)}
          {transactions.length===0 && <tr><td colSpan="5">No transactions for this account.</td></tr>}</tbody></table></div>
      </section>
    </>}
  </>;
}