import { useEffect, useState } from 'react'
import { ShieldCheck, X } from 'lucide-react'
import { useAuth } from '../context/AuthContext.jsx'
import { useLanguage } from '../context/LanguageContext.jsx'
import { getKycStatus } from '../services/api.js'

const DISMISS_KEY = 'finn_kyc_prompt_dismissed'

export default function KycPrompt({ onVerify }) {
  const { token, user } = useAuth()
  const { t } = useLanguage()
  const [open, setOpen] = useState(false)

  useEffect(() => {
    let active = true
    if (!user || user.role !== 'customer' || user.status !== 'active') return undefined
    if (sessionStorage.getItem(DISMISS_KEY) === '1') return undefined
    getKycStatus(token)
      .then((status) => {
        if (active && status.verified === false) setOpen(true)
      })
      .catch(() => {})
    return () => { active = false }
  }, [token, user])

  function dismiss() {
    sessionStorage.setItem(DISMISS_KEY, '1')
    setOpen(false)
  }

  if (!open) return null

  return <div className="kyc-prompt-backdrop" role="presentation" onMouseDown={(event) => {
    if (event.target === event.currentTarget) dismiss()
  }}>
    <section className="kyc-prompt-card" role="dialog" aria-modal="true" aria-labelledby="kyc-prompt-title">
      <button className="notification-close kyc-prompt-close" type="button" onClick={dismiss} aria-label={t('Close')}><X size={17}/></button>
      <div className="kyc-prompt-icon"><ShieldCheck size={26}/></div>
      <p className="eyebrow">{t('IDENTITY VERIFICATION')}</p>
      <h2 id="kyc-prompt-title">{t('Verify your identity')}</h2>
      <p className="kyc-prompt-copy">{t('Your identity is not verified yet. Complete the Persona check to finish setting up your FINN account.')}</p>
      <div className="kyc-prompt-actions">
        <button className="auth-submit" type="button" onClick={() => { dismiss(); onVerify() }}>{t('Verify now')}</button>
        <button className="kyc-prompt-later" type="button" onClick={dismiss}>{t('Later')}</button>
      </div>
    </section>
  </div>
}
