import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { CDropdown, CDropdownMenu, CDropdownToggle } from '@coreui/react'
import AppTooltip from '@/components/AppTooltip'
import { Bell, BellRing, CheckCheck } from 'lucide-react'
import { notificationSamples } from '@/utils/notificationSamples'

export const notificationTones = {
  info: { background: 'var(--kanri-info-soft)', color: 'var(--kanri-navy-text)' },
  success: { background: 'var(--kanri-success-soft)', color: 'var(--kanri-success-dark)' },
  warning: { background: 'var(--kanri-warning-soft)', color: 'var(--kanri-warning-dark)' },
  danger: { background: 'var(--kanri-danger-soft)', color: 'var(--kanri-danger-dark)' },
}

export const timeAgo = (value) => {
  const minutes = Math.max(1, Math.round((Date.now() - new Date(value).getTime()) / 60000))
  if (minutes < 60) return `hace ${minutes} min`
  const hours = Math.round(minutes / 60)
  if (hours < 24) return `hace ${hours} h`
  const days = Math.round(hours / 24)
  return `hace ${days} ${days === 1 ? 'día' : 'días'}`
}

const NotificationBell = () => {
  const navigate = useNavigate()
  const [items, setItems] = useState(notificationSamples)
  const unread = items.filter((item) => !item.read_at).length

  const markAsRead = (id) =>
    setItems((prev) =>
      prev.map((item) =>
        item.id === id && !item.read_at ? { ...item, read_at: new Date().toISOString() } : item,
      ),
    )

  const markAllAsRead = () =>
    setItems((prev) =>
      prev.map((item) => (item.read_at ? item : { ...item, read_at: new Date().toISOString() })),
    )

  return (
    <CDropdown variant="nav-item" placement="bottom-end" autoClose="outside">
      <AppTooltip content="Notificaciones" placement="bottom">
        <CDropdownToggle
          caret={false}
          className="position-relative"
          aria-label="Notificaciones"
          style={{ color: 'var(--kanri-gray-500)' }}
        >
          {unread > 0 ? <BellRing size={20} /> : <Bell size={20} />}
          {unread > 0 && (
            <span
              className="position-absolute d-flex align-items-center justify-content-center font-inter fw-bold text-white"
              style={{
                top: 2,
                right: 0,
                minWidth: 17,
                height: 17,
                padding: '0 4px',
                borderRadius: 9,
                fontSize: '0.62rem',
                background: 'var(--kanri-red)',
              }}
            >
              {unread > 9 ? '9+' : unread}
            </span>
          )}
        </CDropdownToggle>
      </AppTooltip>
      <CDropdownMenu className="p-0 font-inter" style={{ width: 380, maxWidth: '92vw' }}>
        <div
          className="d-flex align-items-center justify-content-between px-3 py-2"
          style={{ borderBottom: '1px solid var(--kanri-gray-200)' }}
        >
          <div className="d-flex flex-column lh-sm">
            <span className="fw-bold font-montserrat" style={{ color: 'var(--kanri-gray-900)' }}>
              Notificaciones
            </span>
            <small style={{ color: 'var(--kanri-gray-500)' }}>
              {unread > 0 ? `${unread} sin leer` : 'Estás al día'}
            </small>
          </div>
          <button
            type="button"
            className="border-0 bg-transparent d-flex align-items-center gap-1 fs-xs fw-semibold"
            style={{ color: 'var(--kanri-navy-text)' }}
            disabled={unread === 0}
            onClick={markAllAsRead}
          >
            <CheckCheck size={14} /> Marcar todas
          </button>
        </div>
        <div style={{ maxHeight: 360, overflowY: 'auto' }}>
          {items.slice(0, 6).map((item) => (
            <button
              key={item.id}
              type="button"
              className="d-flex gap-2 w-100 text-start border-0 px-3 py-2 notif-row"
              style={{
                background: item.read_at ? 'transparent' : 'var(--kanri-info-soft)',
                borderBottom: '1px solid var(--kanri-gray-100)',
              }}
              onClick={() => {
                markAsRead(item.id)
                navigate('/notifications')
              }}
            >
              <span
                className="d-flex align-items-center justify-content-center flex-shrink-0"
                style={{ width: 34, height: 34, borderRadius: 10, ...notificationTones[item.tone] }}
              >
                <Bell size={16} />
              </span>
              <span className="flex-grow-1" style={{ minWidth: 0 }}>
                <span
                  className="d-block fw-semibold fs-sm"
                  style={{ color: 'var(--kanri-gray-900)' }}
                >
                  {item.title}
                </span>
                <span
                  className="d-block fs-xs"
                  style={{
                    color: 'var(--kanri-gray-600)',
                    display: '-webkit-box',
                    WebkitLineClamp: 2,
                    WebkitBoxOrient: 'vertical',
                    overflow: 'hidden',
                  }}
                >
                  {item.message}
                </span>
                <span className="d-block fs-2xs mt-1" style={{ color: 'var(--kanri-gray-400)' }}>
                  {timeAgo(item.created_at)}
                </span>
              </span>
              {!item.read_at && (
                <span
                  className="flex-shrink-0 align-self-center"
                  style={{
                    width: 8,
                    height: 8,
                    borderRadius: '50%',
                    background: 'var(--kanri-navy)',
                  }}
                />
              )}
            </button>
          ))}
        </div>
        <button
          type="button"
          className="w-100 border-0 py-2 fw-semibold fs-sm"
          style={{ background: 'transparent', color: 'var(--kanri-navy-text)' }}
          onClick={() => navigate('/notifications')}
        >
          Ver todas las notificaciones
        </button>
      </CDropdownMenu>
    </CDropdown>
  )
}

export default NotificationBell
