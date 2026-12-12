import { useEffect, useState } from 'react'
import { useSelector } from 'react-redux'
import { CalendarDays, CircleHelp, Tag, UserRound } from 'lucide-react'
import AssistantAvatar from './AssistantAvatar'
import AssistantComposer from './AssistantComposer'
import { useAssistant } from './AssistantContext'
import { firstName } from './assistantUser'

const WAVE_MS = 2600

export const ICONS = { calendar: CalendarDays, lot: Tag, help: CircleHelp, station: UserRound }

const AssistantHome = () => {
  const user = useSelector((state) => state.user)
  const { send, openFlow, status, suggestions } = useAssistant()
  const [state, setState] = useState('wave')
  const name = firstName(user)

  useEffect(() => {
    const timer = setTimeout(() => setState('idle'), WAVE_MS)
    return () => clearTimeout(timer)
  }, [])

  return (
    <div className="assistant-home">
      <AssistantAvatar size={170} state={state} idleWave={false} decorative />
      <h2 className="assistant-hello font-poppins">
        <span className="assistant-hello-name">{name ? `Hola, ${name}` : 'Hola'}</span>
        <span className="assistant-hello-ask">¿En qué te ayudo hoy?</span>
      </h2>
      <div className="assistant-home-composer">
        <AssistantComposer variant="large" />
      </div>
      <div className="assistant-cards">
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

export default AssistantHome
