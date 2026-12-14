import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Bot, FileSearch, Plus, Repeat2, Send, Sparkles } from 'lucide-react'
import { useAuth } from '../context/AuthContext.jsx'
import { useLanguage } from '../context/LanguageContext.jsx'
import { chatWithCfoAi, getAssistantStatus, getCfoConversation } from '../services/api.js'

const suggestions = [
  { label: 'Review my balances', prompt: 'Summarize my current account balances. Keep different currencies separate.', icon: Bot },
  { label: 'Review my spending', prompt: 'Summarize my recent outgoing transactions and group them by category and currency.', icon: FileSearch },
  { label: 'Find recurring charges', prompt: 'Review the uploaded statement rows and explain which outgoing payments may be recurring. State that these are estimates.', icon: Repeat2 },
]

function formatMessageTime(value, language) {
  const date = value instanceof Date ? value : new Date(value)
  if (Number.isNaN(date.getTime())) return ''
  return new Intl.DateTimeFormat(language === 'zh' ? 'zh-CN' : 'en', {
    hour: 'numeric',
    minute: '2-digit',
  }).format(date)
}

function createMessageId() {
  if (globalThis.crypto?.randomUUID) return globalThis.crypto.randomUUID()
  return `${Date.now()}-${Math.random().toString(16).slice(2)}`
}

function loadConversationId(key) {
  if (!key) return null
  try {
    return localStorage.getItem(key) || null
  } catch {
    return null
  }
}

function saveConversationId(key, id) {
  if (!key) return
  try {
    if (id) localStorage.setItem(key, id)
    else localStorage.removeItem(key)
  } catch {
    // The conversation is still stored on the server when browser storage is unavailable.
  }
}

function messageFromServer(message) {
  return {
    id: message.id || createMessageId(),
    role: message.role,
    text: message.content,
    timestamp: message.created_at || new Date().toISOString(),
  }
}

export default function CfoChatPage({ isActive = true }) {
  const { token, user } = useAuth()
  const { t, language } = useLanguage()
  const userKey = user?.id || user?.user_id || user?.email || 'customer'
  const conversationKey = useMemo(
    () => `finn-read-only-assistant:${encodeURIComponent(userKey)}`,
    [userKey],
  )
  const [conversationId, setConversationId] = useState(() => loadConversationId(conversationKey))
  const [conversationOwner, setConversationOwner] = useState(conversationKey)
  const [messages, setMessages] = useState([])
  const [draft, setDraft] = useState('')
  const [sending, setSending] = useState(false)
  const [loadingHistory, setLoadingHistory] = useState(false)
  const [assistantStatus, setAssistantStatus] = useState({
    loading: true,
    configured: false,
    available: false,
    message: 'Checking the local model connection…',
    read_only: true,
  })
  const [statusError, setStatusError] = useState('')
  const threadRef = useRef(null)
  const welcomeTime = useMemo(() => new Date(), [])

  const refreshStatus = useCallback(async () => {
    setStatusError('')
    setAssistantStatus((current) => ({ ...current, loading: true }))
    try {
      const status = await getAssistantStatus(token)
      setAssistantStatus({ loading: false, ...status })
    } catch (error) {
      setAssistantStatus({
        loading: false,
        configured: false,
        available: false,
        read_only: true,
        message: error.message || 'Could not check the local model.',
      })
      setStatusError(error.message || 'Could not check the local model.')
    }
  }, [token])

  useEffect(() => {
    if (!isActive || !token) return undefined
    let active = true
    getAssistantStatus(token)
      .then((status) => {
        if (active) {
          setStatusError('')
          setAssistantStatus({ loading: false, ...status })
        }
      })
      .catch((error) => {
        if (active) {
          setAssistantStatus({
            loading: false,
            configured: false,
            available: false,
            read_only: true,
            message: error.message || 'Could not check the local model.',
          })
          setStatusError(error.message || 'Could not check the local model.')
        }
      })
    return () => { active = false }
  }, [isActive, token])

  useEffect(() => {
    if (conversationOwner === conversationKey) return
    setConversationOwner(conversationKey)
    setConversationId(loadConversationId(conversationKey))
    setMessages([])
  }, [conversationKey, conversationOwner])

  useEffect(() => {
    if (!isActive || !token || !conversationId) {
      setMessages([])
      return undefined
    }
    let active = true
    setLoadingHistory(true)
    getCfoConversation(token, conversationId)
      .then((result) => {
        if (!active || !result) return
        setMessages((result.messages || []).map(messageFromServer))
      })
      .catch((error) => {
        if (!active) return
        if (error.message?.includes('Conversation not found')) {
          setConversationId(null)
          saveConversationId(conversationKey, null)
          setMessages([])
        } else {
          setStatusError(error.message || 'Could not load the conversation.')
        }
      })
      .finally(() => {
        if (active) setLoadingHistory(false)
      })
    return () => { active = false }
  }, [isActive, token, conversationId, conversationKey])

  useEffect(() => {
    if (isActive && threadRef.current) {
      threadRef.current.scrollTo({ top: threadRef.current.scrollHeight, behavior: 'smooth' })
    }
  }, [messages, isActive, sending])

  function updateDraft(event) {
    const value = event.target.value
    setDraft(value)
    event.target.style.height = 'auto'
    event.target.style.height = `${Math.min(event.target.scrollHeight, 112)}px`
  }

  function startPrompt(prompt) {
    setDraft(t(prompt))
    const input = document.querySelector('.chat-composer textarea')
    if (input) {
      input.style.height = 'auto'
      input.style.height = `${Math.min(input.scrollHeight, 112)}px`
      input.focus()
    }
  }

  function newConversation() {
    setConversationId(null)
    saveConversationId(conversationKey, null)
    setMessages([])
    setDraft('')
    setStatusError('')
  }

  async function submitMessage(event) {
    event.preventDefault()
    const text = draft.trim()
    if (!text || sending) return
    if (!assistantStatus.available) {
      setStatusError(t('The local model is not available. Start and load your model in LM Studio, then refresh the status.'))
      return
    }

    const userMessage = {
      id: createMessageId(),
      role: 'user',
      text,
      timestamp: new Date().toISOString(),
    }
    setMessages((current) => [...current, userMessage])
    setDraft('')
    const input = event.currentTarget.querySelector('textarea')
    if (input) input.style.height = '38px'
    setSending(true)
    setStatusError('')
    try {
      const result = await chatWithCfoAi(text, token, {
        ...(conversationId ? { conversation_id: conversationId } : {}),
      })
      if (result.conversation_id) {
        setConversationId(result.conversation_id)
        saveConversationId(conversationKey, result.conversation_id)
      }
      setMessages((current) => [...current, {
        id: createMessageId(),
        role: 'assistant',
        text: result.message || t('The local model returned an empty answer.'),
        timestamp: result.created_at || new Date().toISOString(),
      }])
    } catch (error) {
      setMessages((current) => [...current, {
        id: createMessageId(),
        role: 'assistant',
        text: error.message || t('I could not reach the local FINN model.'),
        timestamp: new Date().toISOString(),
      }])
    } finally {
      setSending(false)
    }
  }

  const unavailableMessage = assistantStatus.message || statusError

  return <section className="chat-page">
    <div className="chat-thread" ref={threadRef}>
      <div className="chat-thread-content">
        <div className="suggestion-intro"><Sparkles size={14}/><span>{t('ASK FINN ABOUT YOUR OWN ACCOUNT DATA')}</span></div>
        <div className="chat-suggestions">
          {suggestions.map(({ label, prompt, icon: Icon }) => <button
            className="suggestion-card"
            key={label}
            type="button"
            onClick={() => startPrompt(prompt)}
            disabled={!assistantStatus.available || sending}
          >
            <span><Icon size={17}/></span><b>{t(label)}</b><i>↗</i>
          </button>)}
        </div>

        <div className="chat-welcome">
          <time className="message-time">{t('FINN AI')} · {formatMessageTime(welcomeTime, language)}</time>
          <div className="welcome-bubble">
            <p>{t('I can explain your FINN balances, recent transactions and uploaded statement records. I only read your own account data. I cannot move money, approve payments or cancel subscriptions.')}</p>
            <p className="chat-read-only-note">{t('Read only assistant · Local model · Synthetic account data')}</p>
          </div>
        </div>

        {assistantStatus.loading && <div className="chat-welcome assistant-message" role="status">
          <span className="message-time">{t('FINN AI')}</span>
          <div className="welcome-bubble"><p>{t('Checking local model availability…')}</p></div>
        </div>}

        {!assistantStatus.loading && !assistantStatus.available && <div className="chat-welcome assistant-message">
          <span className="message-time">{t('LOCAL MODEL STATUS')}</span>
          <div className="welcome-bubble">
            <p>{unavailableMessage || t('FINN AI is not configured.')}</p>
            <p>{t('To enable this feature, start LM Studio local server, load a model, then set AI_BASE_URL and AI_MODEL in the root .env file. FINN does not send this information to a cloud model provider.')}</p>
            <button type="button" className="chat-status-refresh" onClick={refreshStatus}>{t('Check again')}</button>
          </div>
        </div>}

        {loadingHistory && <div className="chat-welcome assistant-message" role="status">
          <span className="message-time">{t('FINN AI')}</span>
          <div className="welcome-bubble"><p>{t('Loading your conversation…')}</p></div>
        </div>}

        {messages.map((message) => message.role === 'user'
          ? <div className="user-message" key={message.id}>
              <time className="message-time user-message-time">{formatMessageTime(message.timestamp, language)}</time>
              <span>{message.text}</span>
            </div>
          : <div className="chat-welcome assistant-message" key={message.id}>
              <time className="message-time">{t('FINN AI')} · {formatMessageTime(message.timestamp, language)}</time>
              <div className="welcome-bubble"><p>{message.text}</p></div>
            </div>
        )}

        {sending && <div className="chat-welcome assistant-message" role="status">
          <span className="message-time">{t('FINN AI')} · {t('THINKING')}</span>
          <div className="welcome-bubble"><p>{t('Checking your account data…')}</p></div>
        </div>}
      </div>
    </div>

    <div className="chat-session-tools">
      <button type="button" className="chat-new-session" onClick={newConversation} disabled={sending || loadingHistory}>
        <Plus size={14}/><span>{t('New chat')}</span>
      </button>
      <span>{t('Your messages are stored in your FINN account. Only you can view this conversation.')}</span>
    </div>

    <form className="chat-composer" onSubmit={submitMessage}>
      <textarea
        rows="1"
        value={draft}
        onChange={updateDraft}
        placeholder={t('Ask FINN about your accounts…')}
        aria-label={t('Message FINN AI')}
        disabled={sending || !assistantStatus.available}
      />
      <button type="submit" disabled={!draft.trim() || sending || !assistantStatus.available} aria-label={t('Send message')}>
        <Send size={17}/>
      </button>
    </form>
  </section>
}
