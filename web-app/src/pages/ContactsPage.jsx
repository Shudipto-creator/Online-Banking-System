import { useCallback, useEffect, useState } from 'react'
import { ArrowUpRight, Loader2, Plus, ShieldCheck, Trash2, Users } from 'lucide-react'
import { useAuth } from '../context/AuthContext.jsx'
import { useLanguage } from '../context/LanguageContext.jsx'
import { deleteBeneficiary, getBeneficiaries, prepareBeneficiary } from '../services/api.js'

export default function ContactsPage() {
  const { token, user } = useAuth()
  const { t } = useLanguage()
  const [beneficiaries, setBeneficiaries] = useState([])
  const [accountNumber, setAccountNumber] = useState('')
  const [nickname, setNickname] = useState('')
  const [loading, setLoading] = useState(true)
  const [busy, setBusy] = useState(false)
  const [workingId, setWorkingId] = useState('')
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const frontendUrl = import.meta.env.VITE_FINN_FRONTEND_URL || 'http://localhost:5173'

  const loadBeneficiaries = useCallback(async () => {
    setError('')
    try {
      const result = await getBeneficiaries(token)
      setBeneficiaries(result.items || [])
    } catch (err) {
      setError(err.message || t('Could not load your beneficiaries.'))
    } finally {
      setLoading(false)
    }
  }, [token, t])

  useEffect(() => { loadBeneficiaries() }, [loadBeneficiaries])

  async function addBeneficiary(event) {
    event.preventDefault()
    setBusy(true)
    setError('')
    setNotice('')
    try {
      const normalizedNumber = accountNumber.trim().replace(/\s+/g, '')
      const normalizedNickname = nickname.trim()
      if (!normalizedNumber || !normalizedNickname) throw new Error(t('Enter both an account number and a nickname.'))
      const challenge = await prepareBeneficiary({
        destination_account_number: normalizedNumber,
        nickname: normalizedNickname,
      }, token)
      if (!challenge.challenge_id || !challenge.challenge_token || !challenge.target_id) {
        throw new Error(t('The server did not return a valid beneficiary verification challenge.'))
      }
      const url = new URL('/verify-operation', frontendUrl)
      url.searchParams.set('type', 'beneficiary')
      url.searchParams.set('target_id', challenge.target_id)
      url.searchParams.set('challenge_id', challenge.challenge_id)
      url.searchParams.set('challenge_token', challenge.challenge_token)
      url.searchParams.set('destination_account_number', normalizedNumber)
      url.searchParams.set('nickname', normalizedNickname)
      url.searchParams.set('email', user?.email || '')
      url.searchParams.set('return_url', window.location.origin)
      window.location.assign(url.toString())
    } catch (err) {
      setError(err.message || t('Could not prepare this beneficiary.'))
      setBusy(false)
    }
  }

  async function removeBeneficiary(item) {
    if (!window.confirm(t('Remove this beneficiary?'))) return
    setWorkingId(item.id)
    setError('')
    setNotice('')
    try {
      await deleteBeneficiary(item.id, token)
      setBeneficiaries((current) => current.filter((candidate) => candidate.id !== item.id))
      setNotice(t('Beneficiary removed.'))
    } catch (err) {
      setError(err.message || t('Could not remove this beneficiary.'))
    } finally {
      setWorkingId('')
    }
  }

  return <>
    <section className="welcome contacts-welcome">
      <div><h1>{t('Beneficiaries')}<span className="orange">.</span></h1>
        <p className="subhead">{t('Manage verified recipients for internal FINN transfers.')}</p></div>
    </section>
    <section className="contacts-page">
      <section className="contacts-card">
        <div className="section-heading"><div><p className="eyebrow">{t('ADD RECIPIENT')}</p><h2>{t('New beneficiary')}</h2></div></div>
        <form className="banking-form banking-form-compact" onSubmit={addBeneficiary}>
          <label>{t('Destination account number')}
            <input value={accountNumber} onChange={(event) => setAccountNumber(event.target.value)} required minLength={6} maxLength={24} autoComplete="off" placeholder={t('Enter another FINN account number')}/>
          </label>
          <label>{t('Nickname')}
            <input value={nickname} onChange={(event) => setNickname(event.target.value)} required minLength={1} maxLength={80} placeholder={t('For example, Family or Rent')}/>
          </label>
          <div className="banking-policy"><ShieldCheck size={17}/><span>{t('Adding a beneficiary requires a fresh Firebase email link. The account must belong to another active FINN customer.')}</span></div>
          <button className="banking-submit" type="submit" disabled={busy}>
            {busy ? <Loader2 className="spin" size={17}/> : <Plus size={17}/>}
            <span>{busy ? t('Preparing verification…') : t('Verify and add beneficiary')}</span>
          </button>
        </form>
      </section>

      {error && <p className="contacts-feedback contacts-error" role="alert">{error}</p>}
      {notice && <p className="contacts-feedback" role="status">{notice}</p>}

      <section className="contacts-card">
        <div className="section-heading"><div><p className="eyebrow">{t('SAVED RECIPIENTS')}</p><h2>{t('Your beneficiaries')}</h2></div><span className="billflow-count">{beneficiaries.length}</span></div>
        {loading ? <div className="contacts-empty-inline"><Loader2 className="spin" size={18}/><span>{t('Loading beneficiaries…')}</span></div>
          : beneficiaries.length ? <div className="saved-contact-list">{beneficiaries.map((item) => <article className="saved-contact-row" key={item.id}>
            <span className="saved-contact-avatar">{(item.nickname || 'B').slice(0, 1).toUpperCase()}</span>
            <div className="saved-contact-copy"><b>{item.nickname}</b><small>{t('FINN account')} {item.account_number}</small></div>
            <button className="contact-remove-button" type="button" disabled={workingId === item.id} onClick={() => removeBeneficiary(item)} aria-label={t('Remove beneficiary')}>
              {workingId === item.id ? <Loader2 className="spin" size={16}/> : <Trash2 size={16}/>}
            </button>
          </article>)}</div>
          : <div className="contacts-empty-inline"><Users size={18}/><span>{t('No beneficiaries yet. Add another active FINN account to get started.')}</span></div>}
      </section>
      <p className="contacts-transfer-note">{t('Beneficiary accounts are stored by FINN and can be used as transfer destinations. Transfers remain internal to the FINN academic prototype.')}</p>
    </section>
  </>
}
