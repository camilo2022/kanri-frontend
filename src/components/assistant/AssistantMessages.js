import { useEffect, useRef } from 'react'
import AssistantAvatar from './AssistantAvatar'
import AssistantMessage from './AssistantMessage'
import { useAssistant } from './AssistantContext'

const AssistantMessages = ({ large = false }) => {
  const { messages, status, send, retry, suggestions, answerFlow, discardFlow } = useAssistant()
  const end = useRef(null)

  useEffect(() => {
    end.current?.scrollIntoView({ block: 'end' })
  }, [messages, status])

  if (messages.length === 0) {
    return (
      <div className="assistant-empty">
        <AssistantAvatar size={large ? 190 : 150} state="wave" decorative />
        <h5 className="assistant-empty-title mt-3 mb-3">¿En qué te puedo ayudar hoy?</h5>
        <div className="assistant-chips">
          {suggestions.map(({ question }) => (
            <button
              key={question}
              type="button"
              className="assistant-chip"
              onClick={() => send(question)}
            >
              {question}
            </button>
          ))}
        </div>
      </div>
    )
  }

  return (
    <div className={`assistant-messages${large ? ' is-large' : ''}`}>
      {messages.map((message) => (
        <AssistantMessage
          key={message.id}
          message={message}
          onRetry={retry}
          onAnswer={answerFlow}
          onDiscard={discardFlow}
          busy={status === 'thinking'}
        />
      ))}
      {status === 'thinking' && (
        <div className="assistant-row">
          <AssistantAvatar size={40} state="think" idleWave={false} round decorative />
          <div className="assistant-bubble text-body-secondary">Pensando…</div>
        </div>
      )}
      <div ref={end} />
    </div>
  )
}

export default AssistantMessages
