import { useEffect, useRef, useState } from 'react'
import { Maximize2, Plus, X } from 'lucide-react'
import { flushSync } from 'react-dom'
import { useSelector } from 'react-redux'
import { ASSISTANT_NAME } from './assistant.config'
import AssistantComposer from './AssistantComposer'
import AssistantMessages from './AssistantMessages'
import AssistantModelPicker from './AssistantModelPicker'
import { useAssistant } from './AssistantContext'

const CLOSE_MS = 220
const MOBILE_MAX = 575.98
const POSITION_KEY = 'assistant-panel-position'
const NO_DRAG = 'button, a, input, select, textarea, [role="button"], [role="combobox"]'

const readPosition = () => {
  try {
    const saved = JSON.parse(localStorage.getItem(POSITION_KEY))
    return Number.isFinite(saved?.right) && Number.isFinite(saved?.bottom) ? saved : null
  } catch {
    return null
  }
}

const savePosition = (position) => {
  try {
    localStorage.setItem(POSITION_KEY, JSON.stringify(position))
  } catch {
    // sin almacenamiento la ventana solo vuelve a su esquina al recargar
  }
}

const AssistantPanel = () => {
  const kiosk = useSelector((state) => state.kiosk)
  const { open, setOpen, mode, expand, newConversation, status } = useAssistant()
  const visible = open && !kiosk && mode === 'panel'
  const [mounted, setMounted] = useState(false)
  const [position, setPosition] = useState(readPosition)
  const [dragging, setDragging] = useState(false)
  const panel = useRef(null)
  const drag = useRef(null)

  if (visible && !mounted) setMounted(true)

  const limit = (right, bottom) => ({
    right: Math.min(Math.max(right, 0), Math.max(window.innerWidth - panel.current.offsetWidth, 0)),
    bottom: Math.min(
      Math.max(bottom, 0),
      Math.max(window.innerHeight - panel.current.offsetHeight, 0),
    ),
  })

  const onDragStart = (event) => {
    if (event.button !== 0 || window.innerWidth <= MOBILE_MAX) return
    if (event.target.closest(NO_DRAG)) return
    const box = panel.current.getBoundingClientRect()
    drag.current = {
      x: event.clientX,
      y: event.clientY,
      right: window.innerWidth - box.right,
      bottom: window.innerHeight - box.bottom,
    }
    event.currentTarget.setPointerCapture(event.pointerId)
    setDragging(true)
  }

  // Mientras se arrastra solo se mueve el elemento con transform (sin volver a dibujar el chat); al soltar se guarda el lugar.
  const onDragMove = (event) => {
    if (!drag.current) return
    const next = limit(
      drag.current.right - (event.clientX - drag.current.x),
      drag.current.bottom - (event.clientY - drag.current.y),
    )
    drag.current.last = next
    panel.current.style.transform = `translate(${drag.current.right - next.right}px, ${drag.current.bottom - next.bottom}px)`
  }

  const onDragEnd = () => {
    if (!drag.current) return
    const { last } = drag.current
    drag.current = null
    flushSync(() => {
      setDragging(false)
      if (last) setPosition(last)
    })
    panel.current.style.transform = ''
    if (last) savePosition(last)
  }

  useEffect(() => {
    if (!mounted) return undefined
    const onResize = () => {
      if (!panel.current) return
      setPosition((current) => (current ? limit(current.right, current.bottom) : current))
    }
    window.addEventListener('resize', onResize)
    return () => window.removeEventListener('resize', onResize)
  }, [mounted])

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
      ref={panel}
      className={`assistant-panel font-inter ${visible ? 'is-open' : 'is-closing'}${position ? ' is-moved' : ''}${dragging ? ' is-dragging' : ''}`}
      style={
        position && window.innerWidth > MOBILE_MAX
          ? { right: position.right, bottom: position.bottom }
          : undefined
      }
      aria-label={ASSISTANT_NAME}
    >
      <header
        className="assistant-header is-minimal is-draggable"
        onPointerDown={onDragStart}
        onPointerMove={onDragMove}
        onPointerUp={onDragEnd}
        onPointerCancel={onDragEnd}
      >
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
