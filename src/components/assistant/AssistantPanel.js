import { useEffect, useState } from 'react'
import { Maximize2, Plus, X } from 'lucide-react'
import { useSelector } from 'react-redux'
import { ASSISTANT_NAME } from './assistant.config'
import AssistantComposer from './AssistantComposer'
import AssistantMessages from './AssistantMessages'
import AssistantModelPicker from './AssistantModelPicker'
import { useAssistant } from './AssistantContext'

const CLOSE_MS = 220

const AssistantPanel = () => {
  const kiosk = useSelector((state) => state.kiosk)
  const { open, setOpen, mode, expand, newConversation, status } = useAssistant()
  const visible = open && !kiosk && mode === 'panel'
  const [mounted, setMounted] = useState(false)

  if (visible && !mounted) setMounted(true)

  useEffect(() => {
    if (visible || !mounted) return undefined
    const timer = setTimeout(() => setMounted(false), CLOSE_MS)
    return () => clearTimeout(timer)
  }, [visible, mounted])

  useEffect(() => {
    if (!visible) return undefined
    const onKeyDown = (event) => {
      if (event.key === 'Escape') setOpen(false)
    }
    document.addEventListener('keydown', onKeyDown)
    return () => document.removeEventListener('keydown', onKeyDown)
  }, [visible, setOpen])

  if (!mounted) return null

  return (
    <section
      className={`assistant-panel font-inter ${visible ? 'is-open' : 'is-closing'}`}
      aria-label={ASSISTANT_NAME}
    >
      <header className="assistant-header is-minimal">
        <AssistantModelPicker />
        <button
          type="button"
          className="assistant-icon-btn"
          onClick={newConversation}
          disabled={status === 'thinking'}
          aria-label="Nueva conversación"
          title="Nueva conversación"
        >
          <Plus size={19} />
        </button>
        <button type="button" className="assistant-icon-btn" onClick={expand} aria-label="Expandir">
          <Maximize2 size={17} />
        </button>
        <button
          type="button"
          className="assistant-icon-btn"
          onClick={() => setOpen(false)}
          aria-label="Cerrar"
        >
          <X size={18} />
        </button>
      </header>
      <div className="assistant-body">
        <AssistantMessages />
      </div>
      <AssistantComposer />
    </section>
  )
}

export default AssistantPanel
