import { useAssistant } from './AssistantContext'

const WARNING_LEFT = 5

const AssistantUsageChip = () => {
  const { usage } = useAssistant()

  if (!usage.limit) return null

  const left = Math.max(usage.limit - usage.used, 0)
  const full = left === 0
  const percent = Math.min((usage.used / usage.limit) * 100, 100)
  const tone = full ? 'is-full' : left <= WARNING_LEFT ? 'is-warning' : ''

  return (
    <div className={`assistant-chip-usage ${tone}`} role="status">
      <span>
        {full
          ? 'Sin mensajes hasta las 12:00 a. m.'
          : `Hoy: ${usage.used} de ${usage.limit} mensajes`}
      </span>
      <span className="assistant-chip-bar" aria-hidden="true">
        <i style={{ width: `${percent}%` }} />
      </span>
    </div>
  )
}

export default AssistantUsageChip
