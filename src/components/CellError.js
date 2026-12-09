import { useEffect, useRef, useState } from 'react'
import { CPopover } from '@coreui/react'
import { BadgeAlert } from 'lucide-react'

const CellError = ({
  messages,
  title = 'Errores de validación',
  tone = 'danger',
  inline = false,
}) => {
  const [open, setOpen] = useState(false)
  const trigger = useRef(null)

  useEffect(() => {
    if (!open) return

    const closeOutside = (event) => {
      if (trigger.current?.contains(event.target) || event.target.closest?.('.popover')) return
      setOpen(false)
    }
    const close = () => setOpen(false)

    document.addEventListener('mousedown', closeOutside)
    window.addEventListener('scroll', close, true)

    return () => {
      document.removeEventListener('mousedown', closeOutside)
      window.removeEventListener('scroll', close, true)
    }
  }, [open])

  const list = [...new Set((messages ?? []).filter(Boolean))]
  if (!list.length) return null

  return (
    <CPopover
      trigger={[]}
      onHide={() => setOpen(false)}
      visible={open}
      placement="top"
      title={
        <div
          className={`d-flex align-items-center gap-2 font-montserrat fw-bold fs-sm ${tone === 'warning' ? 'text-plan-partial' : 'text-danger'}`}
        >
          <BadgeAlert size={15} />
          <span>{title}</span>
        </div>
      }
      content={
        <div className="font-inter custom-popover-error fs-sm cell-error-content">
          {list.map((message) => (
            <div key={message} className="p-1 rounded-2 ws-pre-line">
              {message}
            </div>
          ))}
        </div>
      }
    >
      {inline ? (
        <span
          ref={trigger}
          role="button"
          tabIndex={0}
          className={`d-inline-flex flex-shrink-0 ${tone === 'warning' ? 'text-plan-partial' : 'text-danger'}`}
          aria-label="Ver el error"
          onClick={(event) => {
            event.stopPropagation()
            setOpen((current) => !current)
          }}
          onBlur={() => setOpen(false)}
        >
          <BadgeAlert size={18} />
        </span>
      ) : (
        <button
          ref={trigger}
          type="button"
          className={`btn btn-sm p-0 border-0 d-inline-flex flex-shrink-0 ${tone === 'warning' ? 'text-plan-partial' : 'text-danger'}`}
          aria-label="Ver el error"
          onClick={() => setOpen((current) => !current)}
          onBlur={() => setOpen(false)}
        >
          <BadgeAlert size={18} />
        </button>
      )}
    </CPopover>
  )
}

export default CellError
