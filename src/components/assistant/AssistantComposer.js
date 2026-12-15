import { useEffect, useId, useLayoutEffect, useRef, useState } from 'react'
import {
  Check,
  FileSpreadsheet,
  FileText,
  Image as ImageIcon,
  Mic,
  Paperclip,
  SendHorizontal,
  Square,
  X,
} from 'lucide-react'
import AppTooltip from '@/components/AppTooltip'
import AssistantAvatar from './AssistantAvatar'
import { ExcelPreviewModal, ImagePreviewModal, PdfPreviewModal } from './AssistantAttachments'
import { useAssistant } from './AssistantContext'
import {
  ACCEPT,
  FILE_ACCEPT,
  MAX_ATTACHMENTS,
  MAX_TOTAL_BYTES,
  checkFile,
  checkImage,
  formatSize,
  kindOf,
  reduceImage,
} from './assistantImages'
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
          {image.kind !== 'image' ? (
            <span className={`assistant-attach-pdf${image.kind === 'excel' ? ' is-excel' : ''}`}>
              {image.kind === 'excel' ? (
                <FileSpreadsheet size={20} strokeWidth={1.6} />
              ) : (
                <FileText size={20} strokeWidth={1.6} />
              )}
              <b>{image.kind === 'excel' ? 'XLS' : 'PDF'}</b>
            </span>
          ) : (
            <img src={image.url} alt={image.name} />
          )}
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
  const { send, stop, draft, status, setMicActive, model } = useAssistant()
  const speech = useSpeechToText()
  const [text, setText] = useState('')
  const [recording, setRecording] = useState(false)
  const [seconds, setSeconds] = useState(0)
  const [micShown, setMicShown] = useState(false)
  const [images, setImages] = useState([])
  const [imageError, setImageError] = useState('')
  const [dragging, setDragging] = useState(false)
  const [previewing, setPreviewing] = useState(null)
  const field = useRef(null)
  const pickerImages = useRef(null)
  const pickerFiles = useRef(null)
  const menuRef = useRef(null)
  const [menuOpen, setMenuOpen] = useState(false)
  const clipReasonId = useId()
  const imagesRef = useRef(images)
  const [base, setBase] = useState('')
  const [grown, setGrown] = useState(false)

  const large = variant === 'large'
  const busy = status === 'thinking'
  const blockedByModel = images.length > 0 && model !== 'claude-sonnet-5-5'
  const ready = (text.trim() || images.length > 0) && !busy && !blockedByModel
  const reason = busy ? 'Espera a que termine la respuesta' : 'Escribe una pregunta primero'
  const canAttach = model === 'claude-sonnet-5-5'
  const clipTip = canAttach
    ? 'Adjuntar imagen o archivo'
    : 'Con Haiku no puedes adjuntar imágenes ni archivos. Elige Sonnet para que Blessi pueda analizarlos.'

  useEffect(() => {
    imagesRef.current = images
  }, [images])

  useEffect(() => {
    field.current?.focus()
  }, [])

  useEffect(() => {
    if (!busy) return undefined
    const onEscape = (event) => {
      if (event.key === 'Escape') stop()
    }
    document.addEventListener('keydown', onEscape)
    return () => document.removeEventListener('keydown', onEscape)
  }, [busy, stop])

  useEffect(() => {
    if (!draft) return
    setText(draft.text)
    if (draft.files?.length) addFiles(draft.files.map(({ file }) => file))
    setTimeout(() => field.current?.focus(), 0)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [draft?.nonce])

  useEffect(() => {
    if (!menuOpen) return undefined
    const close = (event) => {
      const escape = event.type === 'keydown' && event.key === 'Escape'
      const outside = event.type === 'mousedown' && !menuRef.current?.contains(event.target)
      if (escape || outside) setMenuOpen(false)
    }
    document.addEventListener('mousedown', close)
    document.addEventListener('keydown', close)
    return () => {
      document.removeEventListener('mousedown', close)
      document.removeEventListener('keydown', close)
    }
  }, [menuOpen])

  useEffect(() => () => setMicActive(false), [setMicActive])

  useEffect(() => () => imagesRef.current.forEach((image) => URL.revokeObjectURL(image.url)), [])

  useLayoutEffect(() => {
    const element = field.current
    if (!element) return
    element.style.height = 'auto'
    const line = parseFloat(getComputedStyle(element).lineHeight) || 24
    const padding = element.offsetHeight - element.clientHeight
    element.style.height = `${Math.min(element.scrollHeight + padding, line * MAX_LINES + 20)}px`

    if (!text) {
      setGrown(false)
      return
    }
    if (large || grown) return
    const style = getComputedStyle(element)
    const inner =
      element.scrollHeight - parseFloat(style.paddingTop) - parseFloat(style.paddingBottom)
    if (inner > line * 1.5) setGrown(true)
  }, [text, recording, grown, large])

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
    let room = MAX_ATTACHMENTS - images.length
    let total = images.reduce((sum, image) => sum + image.size, 0)

    files.forEach((file) => {
      const problem = kindOf(file) === 'image' ? checkImage(file) : checkFile(file)
      if (problem) errors.push(problem)
      else if (room <= 0) errors.push(`Máximo ${MAX_ATTACHMENTS} adjuntos por mensaje.`)
      else if (total + file.size > MAX_TOTAL_BYTES)
        errors.push(
          `Los adjuntos no pueden sumar más de ${MAX_TOTAL_BYTES / 1024 / 1024} MB por mensaje.`,
        )
      else {
        accepted.push(file)
        room -= 1
        total += file.size
      }
    })

    setImageError([...new Set(errors)].join(' '))

    const prepared = await Promise.all(
      accepted.map((file) => (kindOf(file) === 'image' ? reduceImage(file) : file)),
    )
    setImages((current) =>
      [
        ...current,
        ...prepared.map((file) => ({
          id: `${Date.now()}-${Math.random().toString(36).slice(2)}`,
          file,
          name: file.name,
          size: file.size,
          kind: kindOf(file),
          url: URL.createObjectURL(file),
        })),
      ].slice(0, MAX_ATTACHMENTS),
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
    if (!ready) return
    send(text, images)
    imagesRef.current = []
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
      className={`assistant-composer font-inter${large ? ' is-large' : ''}${grown ? ' is-grown' : ''}${dragging ? ' is-dragging' : ''}`}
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
          Con Haiku no puedes enviar adjuntos. Elige Sonnet o quítalos.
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
          ref={pickerImages}
          type="file"
          accept={ACCEPT}
          multiple
          hidden
          onChange={(event) => {
            addFiles(event.target.files)
            event.target.value = ''
          }}
        />
        <input
          ref={pickerFiles}
          type="file"
          accept={FILE_ACCEPT}
          multiple
          hidden
          onChange={(event) => {
            addFiles(event.target.files)
            event.target.value = ''
          }}
        />
        <span ref={menuRef} className={`assistant-clip-wrap${canAttach ? '' : ' is-disabled'}`}>
          <AppTooltip content={menuOpen ? null : clipTip} placement="top">
            <button
              type="button"
              className="assistant-icon-btn assistant-clip"
              aria-disabled={!canAttach}
              aria-describedby={canAttach ? undefined : clipReasonId}
              aria-haspopup="menu"
              aria-expanded={menuOpen}
              onClick={() => {
                if (canAttach) setMenuOpen((open) => !open)
              }}
              aria-label={canAttach ? 'Adjuntar imagen o archivo' : 'Adjuntar (elige Sonnet)'}
            >
              <Paperclip size={18} />
            </button>
          </AppTooltip>
          {!canAttach && (
            <span id={clipReasonId} className="visually-hidden">
              {clipTip}
            </span>
          )}
          {menuOpen && (
            <div className="assistant-attach-menu" role="menu">
              <button
                type="button"
                role="menuitem"
                onClick={() => {
                  setMenuOpen(false)
                  pickerImages.current?.click()
                }}
              >
                <ImageIcon size={16} /> Cargar imagen
              </button>
              <button
                type="button"
                role="menuitem"
                onClick={() => {
                  setMenuOpen(false)
                  pickerFiles.current?.click()
                }}
              >
                <FileText size={16} /> Cargar archivo
              </button>
            </div>
          )}
        </span>
        <textarea
          ref={field}
          className="form-control assistant-input"
          rows={1}
          value={text}
          placeholder={
            dragging
              ? 'Suelta el archivo aquí…'
              : busy
                ? 'Esc para detener la respuesta'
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
            className={`assistant-icon-btn assistant-mic${micShown || large || grown ? ' is-shown' : ''}`}
            onClick={startRecording}
            aria-label="Dictar"
          >
            <Mic size={18} />
          </button>
        )}
        {busy ? (
          <AppTooltip content="Detener la respuesta (Esc)" placement="top">
            <button
              type="button"
              className="assistant-send is-ready is-stop"
              onClick={stop}
              aria-label="Detener la respuesta"
            >
              <Square size={14} fill="currentColor" />
            </button>
          </AppTooltip>
        ) : (
          <AppTooltip content={ready ? null : reason} placement="top">
            <button
              type="button"
              className={`assistant-send${ready ? ' is-ready' : ''}`}
              aria-disabled={!ready}
              onClick={submit}
              aria-label="Enviar"
            >
              <SendHorizontal size={18} />
            </button>
          </AppTooltip>
        )}
      </div>
      {previewing && previewing.kind === 'pdf' && (
        <PdfPreviewModal
          title={previewing.name}
          url={previewing.url}
          fileName={previewing.name}
          onClose={() => setPreviewing(null)}
        />
      )}
      {previewing && previewing.kind === 'excel' && (
        <ExcelPreviewModal
          title={previewing.name}
          url={previewing.url}
          fileName={previewing.name}
          onClose={() => setPreviewing(null)}
        />
      )}
      {previewing && previewing.kind === 'image' && (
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
