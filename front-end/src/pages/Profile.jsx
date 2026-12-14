import React, { useEffect, useState } from "react";
import { authApi } from "../services/api";
import { useAuth } from "../context/AuthContext";

export default function Profile() {
  const { user, setUser } = useAuth();
  const [details, setDetails] = useState({full_name:user?.full_name || "", phone:user?.phone || ""});
  const [password, setPassword] = useState({current_password:"", new_password:""});
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    setDetails({full_name:user?.full_name || "", phone:user?.phone || ""});
  }, [user]);

  async function saveProfile(event) {
    event.preventDefault(); setBusy(true); setError(""); setNotice("");
    try {
      const updated = await authApi.updateProfile(details);
      setUser(updated);
      setNotice("Profile details updated.");
    } catch (err) { setError(err.message); }
    finally { setBusy(false); }
  }

  async function savePassword(event) {
    event.preventDefault(); setBusy(true); setError(""); setNotice("");
    try {
      await authApi.changePassword(password);
      setPassword({current_password:"", new_password:""});
      setNotice("Password changed. All active sessions were revoked. Sign in again.");
      sessionStorage.removeItem("finn_access_token");
      setUser(null);
    } catch (err) { setError(err.message); }
    finally { setBusy(false); }
  }

  return <>
    <div className="page-heading"><div><div className="eyebrow">Your information</div><h1>Profile and security</h1><p>Update your contact details and manage your sign-in password.</p></div></div>
    {error && <div className="error" role="alert">{error}</div>}
    {notice && <div className="notice" role="status">{notice}</div>}
    <div className="grid grid-2">
      <section className="card">
        <h2 style={{marginBottom:18}}>Personal details</h2>
        <div className="field"><label>Verified email address</label><input value={user?.email || ""} readOnly disabled /></div>
        <form onSubmit={saveProfile}>
          <div className="field"><label>Full name</label><input minLength="2" maxLength="120" required value={details.full_name} onChange={e=>setDetails(v=>({...v,full_name:e.target.value}))}/></div>
          <div className="field"><label>Phone number</label><input maxLength="32" value={details.phone} onChange={e=>setDetails(v=>({...v,phone:e.target.value}))}/></div>
          <button className="button" disabled={busy}>Save profile</button>
        </form>
      </section>
      <section className="card">
        <h2 style={{marginBottom:18}}>Change password</h2>
        <form onSubmit={savePassword}>
          <div className="field"><label>Current password</label><input type="password" autoComplete="current-password" required value={password.current_password} onChange={e=>setPassword(v=>({...v,current_password:e.target.value}))}/></div>
          <div className="field"><label>New password</label><input type="password" autoComplete="new-password" minLength="10" maxLength="72" required value={password.new_password} onChange={e=>setPassword(v=>({...v,new_password:e.target.value}))}/><span className="muted">Use at least 10 characters, including a letter and a digit.</span></div>
          <button className="button" disabled={busy}>Change password</button>
        </form>
        <div className="notice">Changing your password signs out all active sessions.</div>
      </section>
    </div>
  </>;
}