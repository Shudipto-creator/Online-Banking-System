import React from "react";
import { BrowserRouter, Link, Navigate, Route, Routes, useNavigate } from "react-router-dom";
import { AuthProvider, useAuth } from "./context/AuthContext";
import ProtectedRoute from "./components/Common/ProtectedRoute";
import Login from "./pages/Login";
import Register from "./pages/Register";
import VerifyEmail from "./pages/VerifyEmail";
import VerifyOperation from "./pages/VerifyOperation";
import Dashboard from "./pages/Dashboard";
import Transfer from "./pages/Transfer";
import Beneficiaries from "./pages/Beneficiaries";
import Admin from "./pages/Admin";
import Profile from "./pages/Profile";

function Shell({ children }) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const leave = async () => { await logout(); navigate("/login"); };
  return (
    <div className="app-shell">
      <header className="topbar">
        <Link className="brand" to="/">FINN<span>.</span></Link>
        <nav>
          {user && user.role !== "admin" && <><Link to="/dashboard">Overview</Link><Link to="/transfer">Transfer</Link><Link to="/beneficiaries">Beneficiaries</Link><Link to="/profile">Profile</Link></>}
          {user?.role === "admin" && <Link to="/admin">Administration</Link>}
        </nav>
        {user ? <div className="user-menu"><span>{user.full_name}</span><button className="button button-quiet" onClick={leave}>Sign out</button></div> : <Link className="button button-light" to="/login">Sign in</Link>}
      </header>
      <main>{children}</main>
      <footer>FINN Online Banking · Educational prototype · Synthetic data only</footer>
    </div>
  );
}

function ProtectedPage({ children }) {
  return <Shell>{children}</Shell>;
}

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<Navigate to="/dashboard" replace />} />
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />
          <Route path="/verify-email" element={<VerifyEmail />} />
          <Route path="/verify-operation" element={<VerifyOperation />} />
          <Route element={<ProtectedRoute />}>
            <Route path="/dashboard" element={<ProtectedPage><Dashboard /></ProtectedPage>} />
            <Route path="/transfer" element={<ProtectedPage><Transfer /></ProtectedPage>} />
            <Route path="/beneficiaries" element={<ProtectedPage><Beneficiaries /></ProtectedPage>} />
            <Route path="/profile" element={<ProtectedPage><Profile /></ProtectedPage>} />
          </Route>
          <Route element={<ProtectedRoute admin />}>
            <Route path="/admin" element={<ProtectedPage><Admin /></ProtectedPage>} />
          </Route>
          <Route path="*" element={<Navigate to="/dashboard" replace />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}