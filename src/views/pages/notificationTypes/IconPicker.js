import { createElement, useEffect, useMemo, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { CFormInput } from '@coreui/react'
import * as FaIcons from 'react-icons/fa'
import {
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronsLeft,
  ChevronsRight,
  Search,
} from 'lucide-react'
import { getNotificationIcon, notificationColorStyle } from '@/utils/notificationAppearance'
import { NOTIFICATION_ICONS, notificationIconLabel } from '@/utils/notificationIcons'

const ICONS_PER_PAGE = 120
const MENU_WIDTH = 320
const plain = (text) => text.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase()

const IconPicker = ({ value, onChange, color, invalid }) => {
  const [open, setOpen] = useState(false)
  const [search, setSearch] = useState('')
  const [page, setPage] = useState(1)
  const [position, setPosition] = useState(null)
  const triggerRef = useRef(null)
  const menuRef = useRef(null)
  const SelectedIcon = getNotificationIcon(value)

  const filtered = useMemo(() => {
    const term = plain(search.trim())
    return NOTIFICATION_ICONS.filter((icon) => plain(icon.label).includes(term))
  }, [search])

  const totalPages = Math.max(1, Math.ceil(filtered.length / ICONS_PER_PAGE))
  const visible = filtered.slice((page - 1) * ICONS_PER_PAGE, page * ICONS_PER_PAGE)

  const place = () => {
    const rect = triggerRef.current.getBoundingClientRect()
    const below = window.innerHeight - rect.bottom - 16
    const above = rect.top - 16
    const openUp = below < 300 && above > below
    const room = openUp ? above : below
    setPosition({
      left: Math.max(16, Math.min(rect.left, window.innerWidth - MENU_WIDTH - 16)),
      maxHeight: Math.max(220, room),
      ...(openUp ? { bottom: window.innerHeight - rect.top + 6 } : { top: rect.bottom + 6 }),
    })
  }

  useEffect(() => {
    if (!open) return undefined

    place()
    const close = (event) => {
      if (menuRef.current?.contains(event.target) || triggerRef.current?.contains(event.target))
        return
      setOpen(false)
    }
    const escape = (event) => event.key === 'Escape' && setOpen(false)

    document.addEventListener('mousedown', close)
    document.addEventListener('keydown', escape)
    window.addEventListener('resize', place)
    window.addEventListener('scroll', place, true)
    return () => {
      document.removeEventListener('mousedown', close)
      document.removeEventListener('keydown', escape)
      window.removeEventListener('resize', place)
      window.removeEventListener('scroll', place, true)
    }
  }, [open])

  return (
    <>
      <button
        ref={triggerRef}
        type="button"
        className={`notif-icon-trigger ${open ? 'show' : ''}`}
        data-invalid={invalid}
        onClick={() => setOpen((prev) => !prev)}
      >
        <span
          className="notif-icon notif-tile"
          style={{ ...notificationColorStyle(color), width: 30, height: 30, borderRadius: 8 }}
        >
          {createElement(SelectedIcon, { size: 15 })}
        </span>
        <span className="flex-grow-1 font-montserrat fs-sm text-truncate">
          {value ? notificationIconLabel(value) : 'Selecciona un icono...'}
        </span>
        <ChevronDown size={16} style={{ color: 'var(--kanri-gray-400)' }} />
      </button>
      {open &&
        position &&
        createPortal(
          <div
            ref={menuRef}
            className="notif-icon-menu"
            style={{
              position: 'fixed',
              zIndex: 2000,
              width: MENU_WIDTH,
              left: position.left,
              top: position.top,
              bottom: position.bottom,
              maxHeight: position.maxHeight,
            }}
          >
            <div className="position-relative mb-2">
              <Search
                size={14}
                style={{
                  position: 'absolute',
                  top: 10,
                  left: 10,
                  color: 'var(--kanri-gray-400)',
                }}
              />
              <CFormInput
                size="sm"
                className="font-inter"
                style={{ paddingLeft: 30 }}
                placeholder="Buscar (campana, usuario, camión...)"
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value)
                  setPage(1)
                }}
              />
            </div>
            <div className="notif-icon-grid">
              {visible.length > 0 ? (
                visible.map(({ name, label }) => {
                  const Icon = FaIcons[name]
                  return (
                    <button
                      key={name}
                      type="button"
                      className="notif-icon-option"
                      data-active={value === name}
                      title={label}
                      aria-label={label}
                      onClick={() => {
                        onChange(name)
                        setOpen(false)
                      }}
                    >
                      <Icon size={17} />
                    </button>
                  )
                })
              ) : (
                <div className="text-muted small p-3 text-center" style={{ gridColumn: '1 / -1' }}>
                  No se encontraron iconos.
                </div>
              )}
            </div>
            {totalPages > 1 && (
              <div className="notif-icon-pager">
                <div className="d-flex">
                  <button type="button" disabled={page === 1} onClick={() => setPage(1)}>
                    <ChevronsLeft size={15} />
                  </button>
                  <button
                    type="button"
                    disabled={page === 1}
                    onClick={() => setPage((prev) => prev - 1)}
                  >
                    <ChevronLeft size={15} />
                  </button>
                </div>
                <span className="text-muted font-poppins">
                  {page} de {totalPages} · {filtered.length}
                </span>
                <div className="d-flex">
                  <button
                    type="button"
                    disabled={page === totalPages}
                    onClick={() => setPage((prev) => prev + 1)}
                  >
                    <ChevronRight size={15} />
                  </button>
                  <button
                    type="button"
                    disabled={page === totalPages}
                    onClick={() => setPage(totalPages)}
                  >
                    <ChevronsRight size={15} />
                  </button>
                </div>
              </div>
            )}
          </div>,
          document.body,
        )}
    </>
  )
}

export default IconPicker
