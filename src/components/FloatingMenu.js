import { useEffect, useLayoutEffect, useRef } from 'react'
import { createPortal } from 'react-dom'

const GAP = 8
const MARGIN = 10

const FloatingMenu = ({ anchor, onClose, placement = 'start', className = '', children }) => {
  const menuRef = useRef(null)
  const onCloseRef = useRef(onClose)

  useEffect(() => {
    onCloseRef.current = onClose
  }, [onClose])

  useLayoutEffect(() => {
    const menu = menuRef.current
    if (!menu || !anchor) return

    const box = anchor.getBoundingClientRect()
    const { width, height } = menu.getBoundingClientRect()
    let left
    let top

    if (placement === 'side') {
      left = box.right + GAP
      if (left + width > window.innerWidth - MARGIN) left = box.left - width - GAP
      top = box.top - 6
    } else {
      left = box.left - width - GAP
      if (left < MARGIN) left = box.right + GAP
      top = box.top + box.height / 2 - height / 2
    }

    menu.style.left = `${Math.min(Math.max(MARGIN, left), window.innerWidth - width - MARGIN)}px`
    menu.style.top = `${Math.min(Math.max(MARGIN, top), window.innerHeight - height - MARGIN)}px`
    menu.classList.add('floating-menu-open')
  }, [anchor, placement])

  useEffect(() => {
    const insideMenu = (target) => target instanceof Element && target.closest('.floating-menu')
    const close = () => onCloseRef.current?.()
    const handleMouseDown = (event) => {
      if (insideMenu(event.target) || anchor?.contains(event.target)) return
      close()
    }
    const handleScroll = (event) => {
      if (insideMenu(event.target)) return
      close()
    }
    const handleKeyDown = (event) => {
      if (event.key === 'Escape') close()
    }

    document.addEventListener('mousedown', handleMouseDown)
    document.addEventListener('keydown', handleKeyDown)
    window.addEventListener('scroll', handleScroll, true)
    window.addEventListener('resize', close)

    return () => {
      document.removeEventListener('mousedown', handleMouseDown)
      document.removeEventListener('keydown', handleKeyDown)
      window.removeEventListener('scroll', handleScroll, true)
      window.removeEventListener('resize', close)
    }
  }, [anchor])

  if (!anchor) return null

  return createPortal(
    <div ref={menuRef} className={`floating-menu ${className}`}>
      {children}
    </div>,
    document.body,
  )
}

export default FloatingMenu
