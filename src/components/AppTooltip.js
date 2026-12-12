import {
  Children,
  cloneElement,
  isValidElement,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from 'react'
import { createPortal } from 'react-dom'

const GAP = 8
const EDGE = 4
const ARROW = 12.8

const placeTooltip = (anchor, tooltip, placement) => {
  const box = anchor.getBoundingClientRect()
  const width = tooltip.offsetWidth
  const height = tooltip.offsetHeight
  const fits = {
    top: box.top - height - GAP >= EDGE,
    bottom: box.bottom + height + GAP <= window.innerHeight - EDGE,
    left: box.left - width - GAP >= EDGE,
    right: box.right + width + GAP <= window.innerWidth - EDGE,
  }
  const opposite = { top: 'bottom', bottom: 'top', left: 'right', right: 'left' }
  const side = fits[placement]
    ? placement
    : fits[opposite[placement]]
      ? opposite[placement]
      : placement
  const clamp = (value, max) => Math.min(Math.max(value, EDGE), max - EDGE)

  if (side === 'top' || side === 'bottom') {
    const left = clamp(box.left + box.width / 2 - width / 2, window.innerWidth - width)
    return {
      side,
      top: side === 'top' ? box.top - height - GAP : box.bottom + GAP,
      left,
      arrow: { left: box.left + box.width / 2 - left - ARROW / 2 },
    }
  }

  const top = clamp(box.top + box.height / 2 - height / 2, window.innerHeight - height)
  return {
    side,
    top,
    left: side === 'left' ? box.left - width - GAP : box.right + GAP,
    arrow: { top: box.top + box.height / 2 - top - ARROW / 2 },
  }
}

const hasText = (node) =>
  Children.toArray(node).some((child) =>
    typeof child === 'string' || typeof child === 'number'
      ? String(child).trim() !== ''
      : isValidElement(child) && hasText(child.props.children),
  )

/**
 * Tooltip de Kanri: `<AppTooltip content="Editar" placement="top">…</AppTooltip>`.
 *
 * Reemplaza a `CTooltip`, que se quedaba pegado. El elemento envuelto nunca se vuelve a crear al pasar el mouse (el
 * tooltip se dibuja aparte, en el `<body>`) y escucha al navegador directamente, sin el sistema de eventos de React.
 * Se cierra al salir el mouse, al hacer clic, si el mouse está en cualquier otro lugar de la página (se revisa al
 * moverlo, por si un aviso de salida se pierde cuando la lista se vuelve a dibujar), al hacer scroll, al cambiar de
 * pestaña o al perder la ventana el foco. También se muestra al enfocar con el teclado (`:focus-visible`). Funciona con
 * botones deshabilitados (ver `.app-tooltip` en style.scss).
 *
 * @param {Object} props
 * @param {React.ReactNode} props.content - Texto del tooltip
 * @param {string} [props.placement='top'] - Posición preferida: top, right, bottom o left (si no cabe, la contraria)
 * @param {string} [props.className] - Clases extra del tooltip
 * @param {React.ReactNode} props.children - Elemento que muestra el tooltip
 */
const AppTooltip = ({ children, content, placement = 'top', className = '' }) => {
  const anchorRef = useRef(null)
  const tooltipRef = useRef(null)
  const [open, setOpen] = useState(false)
  const [position, setPosition] = useState(null)
  const close = () => {
    setOpen(false)
    setPosition(null)
  }

  useEffect(() => {
    const anchor = anchorRef.current
    const show = () => setOpen(true)
    const showOnKeyboardFocus = (event) => {
      if (event.target.matches?.(':focus-visible')) show()
    }
    anchor.addEventListener('pointerenter', show)
    anchor.addEventListener('pointerleave', close)
    anchor.addEventListener('pointerdown', close)
    anchor.addEventListener('focusin', showOnKeyboardFocus)
    anchor.addEventListener('focusout', close)
    return () => {
      anchor.removeEventListener('pointerenter', show)
      anchor.removeEventListener('pointerleave', close)
      anchor.removeEventListener('pointerdown', close)
      anchor.removeEventListener('focusin', showOnKeyboardFocus)
      anchor.removeEventListener('focusout', close)
    }
  }, [])

  useEffect(() => {
    if (!open) return
    const closeIfOutside = (event) => {
      if (!anchorRef.current?.contains(event.target)) close()
    }
    document.addEventListener('pointermove', closeIfOutside)
    window.addEventListener('scroll', close, true)
    window.addEventListener('blur', close)
    document.addEventListener('visibilitychange', close)
    return () => {
      document.removeEventListener('pointermove', closeIfOutside)
      window.removeEventListener('scroll', close, true)
      window.removeEventListener('blur', close)
      document.removeEventListener('visibilitychange', close)
    }
  }, [open])

  useLayoutEffect(() => {
    if (open && anchorRef.current && tooltipRef.current) {
      setPosition(placeTooltip(anchorRef.current, tooltipRef.current, placement))
    }
  }, [open, content, placement])

  return (
    <>
      <span ref={anchorRef} className="app-tooltip">
        {typeof content === 'string' &&
        isValidElement(children) &&
        children.props['aria-label'] === undefined &&
        !hasText(children.props.children)
          ? cloneElement(children, { 'aria-label': content })
          : children}
      </span>
      {open &&
        content &&
        createPortal(
          <div
            ref={tooltipRef}
            role="tooltip"
            className={`tooltip app-tooltip-popup bs-tooltip-${position?.side ?? placement} ${position ? 'show' : ''} ${className}`}
            style={{ top: position?.top ?? 0, left: position?.left ?? 0 }}
          >
            <div className="tooltip-arrow" style={position?.arrow} />
            <div className="tooltip-inner">{content}</div>
          </div>,
          document.body,
        )}
    </>
  )
}

export default AppTooltip
