import { useState } from 'react'
import { ArrowLeft, Eye, EyeOff } from 'lucide-react'
import { useAuth } from '../context/AuthContext.jsx'
import { useLanguage } from '../context/LanguageContext.jsx'

export default function AuthPage() {
  const { signIn, signUp } = useAuth()
  const { t } = useLanguage()
  const [mode, setMode] = useState('login')
  const [email, setEmail] = useState('')
  const [name, setName] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [verificationNeeded, setVerificationNeeded] = useState(false)
  const [busy, setBusy] = useState(false)
  const creating = mode === 'register'
  const verificationPortal = import.meta.env.VITE_FINN_FRONTEND_URL || 'http://localhost:5173'

  async function submit(event) {
    event.preventDefault()
    setBusy(true)
    setError('')
    setNotice('')
    try {
      if (creating) {
        await signUp({ email, password, name })
        setMode('login')
        setPassword('')
        setVerificationNeeded(true)
        setNotice(t('Registration received. Verify your email, then wait for administrator approval before signing in.'))
      } else {
        await signIn(email, password)
      }
    } catch (err) {
      const message = err.message || t('Something went wrong. Please try again.')
      if (creating && /already exists|already registered/i.test(message)) {
        setMode('login')
        setPassword('')
        setNotice(t('That email already has a FINN account. Sign in with it, or use another address.'))
      } else {
        setError(message)
      }
    } finally {
      setBusy(false)
    }
  }

  function openPasswordHelp() {
    setNotice(t('For this academic prototype, request a password reset from the FINN administrator.'))
    setError('')
  }

  return <main className="auth-screen">
    <a className="auth-brand" href="#home"><span className="brand-mark">F</span><span>FINN</span></a>
    <section className="auth-content">
      <button className="auth-back" onClick={() => { setMode('login'); setError(''); setNotice(''); setVerificationNeeded(false) }}><ArrowLeft size={16}/><span>{t('Back')}</span></button>
      <p className="auth-eyebrow">{t('YOUR FINANCES, IN FOCUS')}</p>
      <h1>{t(creating ? 'Create your account' : 'Welcome back.')}</h1>
      <p className="auth-subtitle">{t(creating ? 'Set up your personal FINN account.' : 'Sign in to continue to FINN.')}</p>
      <form className="auth-form" onSubmit={submit}>
        {creating && <label>{t('Your name')}<input autoComplete="name" required minLength={2} maxLength={120} value={name} onChange={e => setName(e.target.value)} placeholder={t('Your name')}/></label>}
        <label>{t('Email')}<input type="email" autoComplete="email" required value={email} onChange={e => setEmail(e.target.value)} placeholder="you@email.com"/></label>
        <label>{t('Password')}<span className="password-wrap"><input type={showPassword ? 'text' : 'password'} autoComplete={creating ? 'new-password' : 'current-password'} required minLength={creating ? 10 : 1} maxLength={72} value={password} onChange={e => setPassword(e.target.value)} placeholder={t(creating ? 'At least 10 characters' : 'Your password')}/><button type="button" aria-label={t(showPassword ? 'Hide password' : 'Show password')} onClick={() => setShowPassword(!showPassword)}>{showPassword ? <EyeOff size={17}/> : <Eye size={17}/>}</button></span>{creating && <small>{t('Use at least 10 characters and include a letter and a number.')}</small>}</label>
        {error && <p className="auth-error" role="alert">{error}</p>}
        {notice && <p className="auth-success" role="status">{notice}</p>}
        <button className="auth-submit" type="submit" disabled={busy}>{t(busy ? (creating ? 'Creating account…' : 'Signing in…') : creating ? 'Create account' : 'Sign in')}</button>
      </form>
      {verificationNeeded && <p className="auth-switch"><a href={`${verificationPortal}/verify-email?email=${encodeURIComponent(email.trim())}`}>{t('Continue to email verification')}</a></p>}
      {!creating && <p className="auth-switch"><button type="button" onClick={openPasswordHelp}>{t('Forgot password?')}</button></p>}
      <p className="auth-switch">{t(creating ? 'Already have an account?' : 'New to FINN?')} <button onClick={() => { setMode(creating ? 'login' : 'register'); setError(''); setNotice(''); setVerificationNeeded(false) }}>{t(creating ? 'Sign in' : 'Create account')}</button></p>
    </section>
    <p className="auth-footer">{t('FINN · FINANCIAL CLARITY, WITH YOU IN CONTROL')}</p>
  </main>
}
