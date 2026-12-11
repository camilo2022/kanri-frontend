import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { CTooltip } from '@coreui/react'
import { Check, Mic, Paperclip, SendHorizontal, X } from 'lucide-react'
import AssistantAvatar from './AssistantAvatar'
import { ImagePreviewModal } from './AssistantAttachments'
import { useAssistant } from './AssistantContext'
import { ACCEPT, MAX_IMAGES, checkImage, formatSize, reduceImage } from './assistantImages'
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

const AttachmentStrip = ({ images, onRemove, onOpen }) => (
  <div className="assistant-attach-strip">
    {images.map((image) => (
      <div key={image.id} className="assistant-attach-item">
        <button
          type="button"
          className="assistant-attach-thumb"
          aria-label={`Ver ${image.name}`}
          onClick={() => onOpen(image)}
        >
          <img src={image.url} alt={image.name} />
        </button>
        <span className="assistant-attach-text">
          <strong>{image.name}</strong>
          <small>{formatSize(image.size)}</small>
        </span>
        <button
          type="button"
          className="assistant-attach-remove"
          aria-label={`Quitar ${image.name}`}
          onClick={() => onRemove(image.id)}
        >
          <X size={14} />
        </button>
      </div>
    ))}
  </div>
)

const AssistantComposer = ({ variant = 'default' }) => {
  const { send, status, setMicActive, model } = useAssistant()
  const speech = useSpeechToText()
  const [text, setText] = useState('')
  const [recording, setRecording] = useState(false)
  const [seconds, setSeconds] = useState(0)
  const [hint, setHint] = useState(false)
  const [micShown, setMicShown] = useState(false)
  const [images, setImages] = useState([])
  const [imageError, setImageError] = useState('')
  const [dragging, setDragging] = useState(false)
  const [previewing, setPreviewing] = useState(null)
  const field = useRef(null)
  const picker = useRef(null)
  const imagesRef = useRef(images)
  const [base, setBase] = useState('')
  const hintTimer = useRef(null)

  const large = variant === 'large'
  const busy = status === 'thinking'
  const blockedByModel = images.length > 0 && model !== 'claude-sonnet-5-5'
  const ready = (text.trim() || images.length > 0) && !busy && !blockedByModel
  const reason = busy ? 'Espera a que termine la respuesta' : 'Escribe una pregunta primero'
  const canAttach = model === 'claude-sonnet-5-5'
  const clipTip = canAttach
    ? 'Adjuntar imagen'
    : 'Con Haiku no puedes adjuntar imágenes ni archivos. Elige Sonnet para que Blessi pueda analizarlos.'

  useEffect(() => {
    imagesRef.current = images
  }, [images])

  useEffect(() => {
    field.current?.focus()
  }, [])

  useEffect(() => () => clearTimeout(hintTimer.current), [])

  useEffect(() => () => setMicActive(false), [setMicActive])

  useEffect(() => () => imagesRef.current.forEach((image) => URL.revokeObjectURL(image.url)), [])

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

  const addFiles = async (incoming) => {
    const files = Array.from(incoming)
    if (!files.length) return

    if (!canAttach) {
      setImageError('Con Haiku no puedes adjuntar imágenes ni archivos. Elige Sonnet.')
      return
    }

    const errors = []
    const accepted = []
    let room = MAX_IMAGES - images.length

    files.forEach((file) => {
      const problem = checkImage(file)
      if (problem) errors.push(problem)
      else if (room <= 0) errors.push(`Máximo ${MAX_IMAGES} imágenes por mensaje.`)
      else {
        accepted.push(file)
        room -= 1
      }
    })

    setImageError([...new Set(errors)].join(' '))

    const prepared = await Promise.all(accepted.map(reduceImage))
    setImages((current) =>
      [
        ...current,
        ...prepared.map((file) => ({
          id: `${Date.now()}-${Math.random().toString(36).slice(2)}`,
          file,
          name: file.name,
          size: file.size,
          url: URL.createObjectURL(file),
        })),
      ].slice(0, MAX_IMAGES),
    )
  }

  const removeImage = (id) => {
    setImages((current) => {
      current.filter((image) => image.id === id).forEach((image) => URL.revokeObjectURL(image.url))
      return current.filter((image) => image.id !== id)
    })
    setImageError('')
  }

  const onPaste = (event) => {
    const pasted = Array.from(event.clipboardData?.files ?? []).filter((file) =>
      file.type.startsWith('image/'),
    )
    if (!pasted.length) return
    event.preventDefault()
    addFiles(pasted)
  }

  const onDrop = (event) => {
    event.preventDefault()
    setDragging(false)
    addFiles(event.dataTransfer?.files ?? [])
  }

  const submit = () => {
    if (!ready) {
      setHint(true)
      clearTimeout(hintTimer.current)
      hintTimer.current = setTimeout(() => setHint(false), 2200)
      return
    }
    send(text, images)
    setText('')
    setImages([])
    setImageError('')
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
    <div
      className={`assistant-composer font-inter${large ? ' is-large' : ''}${dragging ? ' is-dragging' : ''}`}
      onDragOver={(event) => {
        event.preventDefault()
        setDragging(true)
      }}
      onDragLeave={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget)) setDragging(false)
      }}
      onDrop={onDrop}
    >
      {speech.error && <div className="assistant-composer-error">{speech.error}</div>}
      {blockedByModel && (
        <div className="assistant-composer-error">
          Con Haiku no puedes enviar imágenes. Elige Sonnet o quítalas.
        </div>
      )}
      {imageError && <div className="assistant-composer-error">{imageError}</div>}
      {images.length > 0 && (
        <AttachmentStrip images={images} onRemove={removeImage} onOpen={setPreviewing} />
      )}
      <div
        className="assistant-composer-row"
        onBlur={(event) => {
          if (!event.currentTarget.contains(event.relatedTarget)) setMicShown(false)
        }}
      >
        <input
          ref={picker}
          type="file"
          accept={ACCEPT}
          multiple
          hidden
          onChange={(event) => {
            addFiles(event.target.files)
            event.target.value = ''
          }}
        />
        <CTooltip content={clipTip} placement="top" className="assistant-tooltip">
          <span className={`assistant-clip-wrap${canAttach ? '' : ' is-disabled'}`}>
            <button
              type="button"
              className="assistant-icon-btn assistant-clip"
              disabled={!canAttach}
              onClick={() => picker.current?.click()}
              aria-label={canAttach ? 'Adjuntar imagen' : 'Adjuntar (elige Sonnet)'}
            >
              <Paperclip size={18} />
            </button>
          </span>
        </CTooltip>
        <textarea
          ref={field}
          className="form-control assistant-input"
          rows={1}
          value={text}
          placeholder={
            dragging
              ? 'Suelta la imagen aquí…'
              : large
                ? 'Pregúntale a Blessi…'
                : 'Escribe tu pregunta…'
          }
          onPointerDown={() => setMicShown(true)}
          onChange={(event) => {
            setText(event.target.value)
            setMicShown(true)
          }}
          onKeyDown={onKeyDown}
          onPaste={onPaste}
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
            className={`assistant-send${ready ? ' is-ready' : ''}`}
            onClick={submit}
            aria-label="Enviar"
          >
            <SendHorizontal size={18} />
          </button>
        </CTooltip>
      </div>
      {previewing && (
        <ImagePreviewModal
          title={previewing.name}
          url={previewing.url}
          visible
          onClose={() => setPreviewing(null)}
        />
      )}
    </div>
  )
}

export default AssistantComposer
