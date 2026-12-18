import { CButton } from '@coreui/react'
import AppTooltip from '@/components/AppTooltip'
import DOMPurify from 'dompurify'
import { Check, ChevronRight, Copy, RotateCcw, Square, User, Volume2 } from 'lucide-react'
import { useState } from 'react'
import { useSelector } from 'react-redux'
import AssistantAvatar from './AssistantAvatar'
import AssistantActionCard from './AssistantActionCard'
import AssistantActionPanel from './AssistantActionPanel'
import AssistantFailureTable from './AssistantFailureTable'
import { actionsOf, usesPanel } from '@/utils/assistantAction'
import AssistantAttachments from './AssistantAttachments'
import AssistantLinks from './AssistantLinks'
import AssistantQuestionCard from './AssistantQuestionCard'
import AssistantTable from './AssistantTable'
import useTextToSpeech from './hooks/useTextToSpeech'

const escapeHtml = (text) => text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')

const inline = (text) => escapeHtml(text).replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')

const toHtml = (text) => {
  const html = []
  let list = false
  text.split('\n').forEach((line) => {
    const item = line.match(/^\s*[-*]\s+(.*)$/)
    if (item && !list) html.push('<ul>')
    if (!item && list) html.push('</ul>')
    list = !!item
    html.push(item ? `<li>${inline(item[1])}</li>` : `${inline(line)}<br>`)
  })
  if (list) html.push('</ul>')
  return DOMPurify.sanitize(html.join(''))
}

const toPlain = (message) => {
  return message.text.replace(/\*\*/g, '').replace(/^\s*[-*]\s+/gm, '')
}

const formatTime = (value) => {
  if (!value) return null
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return null
  const time = date.toLocaleTimeString('es-CO', { hour: 'numeric', minute: '2-digit' })
  if (date.toDateString() === new Date().toDateString()) return time
  return `${date.toLocaleDateString('es-CO', { day: '2-digit', month: '2-digit' })} ${time}`
}

const initials = (user) => {
  const person = user?.employee?.person
  return `${person?.names?.[0] ?? ''}${person?.last_names?.[0] ?? ''}`.toUpperCase()
}

const Body = ({ message, onRetry }) => (
  <>
    {message.text && (
      <div className="assistant-text" dangerouslySetInnerHTML={{ __html: toHtml(message.text) }} />
    )}
    {message.type === 'error' && (
      <CButton
        color="danger"
        size="sm"
        variant="outline"
        className="mt-2 d-inline-flex align-items-center gap-1"
        onClick={() =>
          onRetry(
            message.id,
            message.retryText,
            message.retryFiles,
            message.retryContext,
            message.retryClarification,
          )
        }
      >
        <RotateCcw size={14} />
        Reintentar
      </CButton>
    )}
    {message.type === 'limit' && (
      <div className="assistant-limit mt-2">
        Tus consultas se reinician el <strong>{message.resetAt}</strong>.
      </div>
    )}
  </>
)

const AssistantMessage = ({ message, onRetry, onAnswer, onDiscard, onAction, busy }) => {
  const user = useSelector((state) => state.user)
  const [copied, setCopied] = useState(false)
  const { supported, speakingId, toggle } = useTextToSpeech()
  const mine = message.role === 'user'
  const speaking = speakingId === message.id
  const canSpeak = supported && !mine && message.type === 'text'

  const actions = actionsOf(message)
  const hasBubble = !!message.text || message.type === 'error' || message.type === 'limit'
  const hasExtras =
    message.tables?.length > 0 ||
    message.type === 'questions' ||
    actions.length > 0 ||
    message.actionFailures?.length > 0 ||
    message.attachments?.length > 0 ||
    message.links?.length > 0
  const avatarState = speaking ? 'talk' : 'idle'
  const sentAt = formatTime(message.createdAt)
  const canCopy = !!message.text && message.type === 'text'

  const copy = async () => {
    const text = mine ? message.text : toPlain(message)
    try {
      await navigator.clipboard.writeText(text)
    } catch {
      const field = document.createElement('textarea')
      field.value = text
      field.style.position = 'fixed'
      field.style.opacity = '0'
      document.body.appendChild(field)
      field.select()
      document.execCommand('copy')
      field.remove()
    }
    setCopied(true)
    setTimeout(() => setCopied(false), 1500)
  }

  return (
    <div className={`assistant-row${mine ? ' is-mine' : ''}`}>
      {mine ? (
        <span className="assistant-user-avatar">{initials(user) || <User size={16} />}</span>
      ) : (
        <AssistantAvatar size={40} state={avatarState} idleWave={false} round decorative />
      )}
      <div className="assistant-bubble-wrap">
        {hasBubble && (
          <div className="assistant-bubble-line">
            <div
              className={`assistant-bubble${mine ? ' is-mine' : ''}${message.type === 'error' ? ' is-error' : ''}`}
            >
              <Body message={message} onRetry={onRetry} />
            </div>
            {canSpeak && (
              <AppTooltip content={speaking ? 'Detener' : 'Escuchar'} placement="right">
                <button
                  type="button"
                  className={`assistant-listen${speaking ? ' is-speaking' : ''}`}
                  aria-label={speaking ? 'Detener' : 'Escuchar'}
                  onClick={() => toggle(message.id, toPlain(message))}
                >
                  {speaking ? <Square size={12} /> : <Volume2 size={16} />}
                </button>
              </AppTooltip>
            )}
          </div>
        )}
        {hasExtras && (
          <div
            className={`assistant-extras${hasBubble ? ' has-bubble' : ''}${canSpeak ? ' has-listen' : ''}`}
          >
            {message.tables?.map((table) => (
              <AssistantTable key={table.index} messageId={message.messageId} table={table} />
            ))}
            {message.type === 'questions' && (
              <div className="assistant-q-group">
                {message.state === 'active' && (
                  <span className="assistant-q-pill">
                    <i aria-hidden="true" />
                    Blessi te pregunta
                    <ChevronRight size={13} aria-hidden="true" />
                  </span>
                )}
                <AssistantQuestionCard
                  message={message}
                  disabled={busy}
                  onSubmit={(answer) => onAnswer(message.id, answer)}
                  onDiscard={() => onDiscard(message.id)}
                />
              </div>
            )}
            {usesPanel(actions) ? (
              <AssistantActionPanel
                actions={actions}
                onResolve={(mode, body) => onAction(message.messageId, mode, body)}
              />
            ) : (
              actions.map((action) => (
                <AssistantActionCard
                  key={action.ticket}
                  action={action}
                  onResolve={(mode, body) => onAction(message.messageId, mode, body)}
                />
              ))
            )}
            {message.actionFailures?.length > 0 && (
              <AssistantFailureTable rows={message.actionFailures} />
            )}
            {message.attachments?.length > 0 && (
              <AssistantAttachments attachments={message.attachments} />
            )}
            {message.links?.length > 0 && <AssistantLinks links={message.links} />}
          </div>
        )}
        {(sentAt || canCopy) && (
          <div className="assistant-meta">
            {canCopy && (
              <AppTooltip content={copied ? 'Copiado' : 'Copiar'} placement="bottom">
                <button
                  type="button"
                  className={`assistant-copy${copied ? ' is-copied' : ''}`}
                  aria-label="Copiar"
                  onClick={copy}
                >
                  {copied ? <Check size={14} /> : <Copy size={14} />}
                </button>
              </AppTooltip>
            )}
            {sentAt && <span className="assistant-time">{sentAt}</span>}
          </div>
        )}
      </div>
    </div>
  )
}

export default AssistantMessage
