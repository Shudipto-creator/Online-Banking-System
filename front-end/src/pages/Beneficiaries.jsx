import React, { useEffect, useState } from "react";
import { api } from "../services/api";
import { sendEmailLink } from "../firebase";
import { useAuth } from "../context/AuthContext";

export default function Beneficiaries() {
  const {user}=useAuth();
  const [items,setItems]=useState([]);
  const [form,setForm]=useState({destination_account_number:"",nickname:""});
  const [message,setMessage]=useState("");
  const [error,setError]=useState("");
  const [busy,setBusy]=useState(false);
  async function load(){try{const r=await api("/beneficiaries");setItems(r.items);}catch(e){setError(e.message);}}
  useEffect(()=>{load();},[]);
  async function add(event){
    event.preventDefault();setError("");setMessage("");setBusy(true);
    try{
      const challenge=await api("/beneficiaries/prepare",{method:"POST",body:form});
      const params=new URLSearchParams({type:"beneficiary",challenge_id:challenge.challenge_id,challenge_token:challenge.challenge_token,
        target_id:challenge.target_id,destination_account_number:form.destination_account_number,nickname:form.nickname});
      sessionStorage.setItem("finn_email_for_link",user.email);
      await sendEmailLink(user.email,`${window.location.origin}/verify-operation?${params.toString()}`);
      setMessage("A Firebase email sign-in link was sent. Open it to confirm and add this beneficiary.");
      setForm({destination_account_number:"",nickname:""});
    }catch(e){setError(e.message);}
    finally{setBusy(false);}
  }
  async function remove(id){if(!window.confirm("Remove this beneficiary?"))return;try{await api(`/beneficiaries/${encodeURIComponent(id)}`,{method:"DELETE"});await load();}catch(e){setError(e.message);}}
  async function rename(id,nickname){try{await api(`/beneficiaries/${encodeURIComponent(id)}`,{method:"PUT",body:{nickname}});await load();}catch(e){setError(e.message);}}
  return <>
    <div className="page-heading"><div><div className="eyebrow">Payees</div><h1>Beneficiaries</h1><p>Manage saved internal FINN account recipients.</p></div></div>
    <div className="grid grid-2">
      <section className="card">
        <h2 style={{marginBottom:20}}>Add a beneficiary</h2>
        <form onSubmit={add}>
          <div className="field"><label>Recipient account number</label><input value={form.destination_account_number} onChange={e=>setForm(v=>({...v,destination_account_number:e.target.value}))} minLength="6" maxLength="24" required /></div>
          <div className="field"><label>Nickname</label><input value={form.nickname} onChange={e=>setForm(v=>({...v,nickname:e.target.value}))} maxLength="80" required /></div>
          <div className="notice">Adding a beneficiary always requires Firebase email-link verification.</div>
          {error&&<div className="error">{error}</div>}{message&&<div className="notice">{message}</div>}
          <button className="button" disabled={busy}>{busy?"Sending link...":"Verify and add"}</button>
        </form>
      </section>
      <section className="card">
        <h2 style={{marginBottom:20}}>Saved recipients</h2>
        <div className="table-wrap"><table><thead><tr><th>Name</th><th>Account</th><th>Actions</th></tr></thead><tbody>
          {items.map(x=><tr key={x.id}><td>{x.nickname}</td><td>{x.account_number}</td><td><div className="actions"><button className="button button-light button-small" onClick={()=>{const n=window.prompt("New nickname",x.nickname);if(n?.trim())rename(x.id,n.trim());}}>Rename</button><button className="button button-danger button-small" onClick={()=>remove(x.id)}>Remove</button></div></td></tr>)}
          {!items.length&&<tr><td colSpan="3">No beneficiaries saved.</td></tr>}
        </tbody></table></div>
      </section>
    </div>
  </>;
}