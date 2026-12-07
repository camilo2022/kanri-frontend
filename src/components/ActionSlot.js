import { useEffect, useState } from 'react'

const ActionSlot = ({ show, children }) => {
  const [mounted, setMounted] = useState(show)
  const [open, setOpen] = useState(show)
  const [previous, setPrevious] = useState(show)

  if (show !== previous) {
    setPrevious(show)
    if (show) setMounted(true)
    else setOpen(false)
  }

  useEffect(() => {
    if (show) {
      const frame = requestAnimationFrame(() => requestAnimationFrame(() => setOpen(true)))
      return () => cancelAnimationFrame(frame)
    }
    const timer = setTimeout(() => setMounted(false), 300)
    return () => clearTimeout(timer)
  }, [show])

  if (!mounted) return null

  return (
    <div className={`action-slot ${open ? 'action-slot-open' : ''}`}>
      <div className="action-slot-inner">{children}</div>
    </div>
  )
}

export default ActionSlot
