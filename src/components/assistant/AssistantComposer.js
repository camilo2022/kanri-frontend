import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { CTooltip } from '@coreui/react'
import { Check, Mic, SendHorizontal, X } from 'lucide-react'
import AssistantAvatar from './AssistantAvatar'
import { useAssistant } from './AssistantContext'
import useSpeechToText from './hooks/useSpeechToText'

const MAX_LINES = 5

const formatTime = (seconds) =>
  `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`

const join = (base, spoken) => [base.trim(), spoken.trim()].filter(Boolean).join(' ')

const Bars = () => (
  <span className="assistant-bars" aria-hidden="true">
    {Array.from({ length: 14 }, (_, index) => (
      <i key={index} style={{ animationDelay: `${index * 0.07}s` }} />
    ))}
  </span>
)

const AssistantComposer = ({ variant = 'default' }) => {
  const { send, status, setMicActive } = useAssistant()
  const speech = useSpeechToText()
  const [text, setText] = useState('')
  const [recording, setRecording] = useState(false)
  const [seconds, setSeconds] = useState(0)
  const [hint, setHint] = useState(false)
  const [micShown, setMicShown] = useState(false)
  const field = useRef(null)
  const [base, setBase] = useState('')
  const hintTimer = useRef(null)

  const large = variant === 'large'
  const busy = status === 'thinking'
  const reason = busy ? 'Espera a que termine la respuesta' : 'Escribe una pregunta primero'

  useEffect(() => {
    field.current?.focus()
  }, [])

  useEffect(() => () => clearTimeout(hintTimer.current), [])

  useEffect(() => () => setMicActive(false), [setMicActive])

  useLayoutEffect(() => {
    const element = field.current
    if (!element) return
    element.style.height = 'auto'
    const line = parseFloat(getComputedStyle(element).lineHeight) || 24
    const padding = element.offsetHeight - element.clientHeight
    element.style.height = `${Math.min(element.scrollHeight + padding, line * MAX_LINES + 20)}px`
  }, [text, recording])

  useEffect(() => {
    if (!recording) return undefined
    const interval = setInterval(() => setSeconds((value) => value + 1), 1000)
    return () => clearInterval(interval)
  }, [recording])

  const submit = () => {
    if (!text.trim() || busy) {
      setHint(true)
      clearTimeout(hintTimer.current)
      hintTimer.current = setTimeout(() => setHint(false), 2200)
      return
    }
    send(text)
    setText('')
  }

  const onKeyDown = (event) => {
    if (event.key === 'Enter' && !event.shiftKey) {
      event.preventDefault()
      submit()
    }
  }

  const startRecording = () => {
    const before = text
    setBase(before)
    setSeconds(0)
    setRecording(true)
    setMicActive(true)
    speech.start((heard) => {
      setMicActive(false)
      setRecording(false)
      setText(heard.error ? before : join(before, `${heard.final} ${heard.interim}`))
      setTimeout(() => field.current?.focus(), 0)
    })
  }

  const cancelRecording = () => {
    speech.cancel()
    setMicActive(false)
    setRecording(false)
    setText(base)
  }

  if (recording) {
    return (
      <div className={`assistant-composer is-recording font-inter${large ? ' is-large' : ''}`}>
        <div className="assistant-recording">
          <AssistantAvatar size={40} state="listen" idleWave={false} round decorative />
          <Bars />
          <span className="assistant-timer">{formatTime(seconds)}</span>
          <button
            type="button"
            className="assistant-icon-btn"
            onClick={cancelRecording}
            aria-label="Cancelar"
          >
            <X size={18} />
          </button>
          <button
            type="button"
            className="assistant-icon-btn is-accept"
            onClick={speech.stop}
            aria-label="Aceptar"
          >
            <Check size={18} />
          </button>
        </div>
        <div className="assistant-transcript">
          <span>{join(base, speech.final)} </span>
          <span key={speech.interim} className="assistant-fade text-body-secondary">
            {speech.interim || (!speech.final && 'Escuchando…')}
          </span>
        </div>
      </div>
    )
  }

  return (
    <div className={`assistant-composer font-inter${large ? ' is-large' : ''}`}>
      {speech.error && <div className="assistant-composer-error">{speech.error}</div>}
      <div
        className="assistant-composer-row"
        onBlur={(event) => {
          if (!event.currentTarget.contains(event.relatedTarget)) setMicShown(false)
        }}
      >
        <textarea
          ref={field}
          className="form-control assistant-input"
          rows={1}
          value={text}
          placeholder={large ? 'Pregúntale a Blessi…' : 'Escribe tu pregunta…'}
          onPointerDown={() => setMicShown(true)}
          onChange={(event) => {
            setText(event.target.value)
            setMicShown(true)
          }}
          onKeyDown={onKeyDown}
        />
        {speech.supported && (
          <button
            type="button"
            className={`assistant-icon-btn assistant-mic${micShown || large ? ' is-shown' : ''}`}
            onClick={startRecording}
            aria-label="Dictar"
          >
            <Mic size={18} />
          </button>
        )}
        <CTooltip
          content={reason}
          placement="top"
          trigger={[]}
          visible={hint}
          className="assistant-tooltip"
        >
          <button
            type="button"
            className={`assistant-send${text.trim() && !busy ? ' is-ready' : ''}`}
            onClick={submit}
            aria-label="Enviar"
          >
            <SendHorizontal size={18} />
          </button>
        </CTooltip>
      </div>
    </div>
  )
}

export default AssistantComposer
