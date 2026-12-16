import { useEffect, useRef } from 'react'
import { Tag } from 'lucide-react'
import AssistantAvatar from './AssistantAvatar'
import { ICONS } from './AssistantHome'
import AssistantMessage from './AssistantMessage'
import { isHidden } from '../../utils/assistantAnswers'
import { useAssistant } from './AssistantContext'

const AssistantMessages = ({ large = false }) => {
  const {
    messages,
    status,
    queued,
    send,
    openFlow,
    retry,
    suggestions,
    answerFlow,
    discardFlow,
    resolveAction,
    hasOlder,
    loadingOlder,
    loadOlder,
  } = useAssistant()
  const end = useRef(null)
  const lastSeen = useRef({ id: null, status })

  useEffect(() => {
    const id = messages[messages.length - 1]?.id
    if (id !== lastSeen.current.id || status !== lastSeen.current.status) {
      end.current?.scrollIntoView({ block: 'end' })
    }
    lastSeen.current = { id, status }
  }, [messages, status])

  if (messages.length === 0) {
    return (
      <div className="assistant-empty">
        <AssistantAvatar size={large ? 190 : 150} state="wave" decorative />
        <h5 className="assistant-empty-title mt-3 mb-3">¿En qué te puedo ayudar hoy?</h5>
        <div className="assistant-cards is-compact">
          {suggestions.map((card) => {
            const Icon = ICONS[card.icon] ?? Tag
            return (
              <button
                key={card.title}
                type="button"
                className="assistant-card-suggestion"
                disabled={status === 'thinking'}
                onClick={() => (card.flow ? openFlow(card) : send(card.question))}
              >
                <div className="assistant-card-head">
                  <Icon size={20} />
                  <strong>{card.title}</strong>
                </div>
                <span>{card.description}</span>
              </button>
            )
          })}
        </div>
      </div>
    )
  }

  return (
    <div className={`assistant-messages${large ? ' is-large' : ''}`}>
      {hasOlder && (
        <button
          type="button"
          className="assistant-older"
          disabled={loadingOlder}
          onClick={loadOlder}
        >
          {loadingOlder ? 'Cargando…' : 'Cargar mensajes anteriores'}
        </button>
      )}
      {messages
        .filter((message) => !isHidden(message))
        .map((message) => (
          <AssistantMessage
            key={message.id}
            message={message}
            onRetry={retry}
            onAnswer={answerFlow}
            onDiscard={discardFlow}
            onAction={resolveAction}
            busy={status === 'thinking'}
          />
        ))}
      {status === 'thinking' && (
        <div className="assistant-row">
          <AssistantAvatar size={40} state="think" idleWave={false} round decorative />
          <div className="assistant-bubble text-body-secondary">
            {queued ? 'En cola, ya casi…' : 'Pensando…'}
          </div>
        </div>
      )}
      <div ref={end} />
    </div>
  )
}

export default AssistantMessages
