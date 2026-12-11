import { CTooltip } from '@coreui/react'
import { useSelector } from 'react-redux'
import { ASSISTANT_NAME } from './assistant.config'
import AssistantAvatar from './AssistantAvatar'
import { useAssistant } from './AssistantContext'

const AssistantFab = () => {
  const kiosk = useSelector((state) => state.kiosk)
  const { open, setOpen, mode, avatarState } = useAssistant()

  if (kiosk || mode === 'expanded' || open) return null

  return (
    <CTooltip
      content={`Pregúntale a ${ASSISTANT_NAME}`}
      placement="left"
      className="assistant-tooltip"
    >
      <button
        type="button"
        className="assistant-fab"
        aria-label={`Pregúntale a ${ASSISTANT_NAME}`}
        onClick={() => setOpen(!open)}
      >
        <span className="assistant-fab-bubble font-inter" aria-hidden="true">
          ¡Hablemos!
        </span>
        <AssistantAvatar size={76} state={avatarState} decorations sparkScale={3.2} decorative />
      </button>
    </CTooltip>
  )
}

export default AssistantFab
