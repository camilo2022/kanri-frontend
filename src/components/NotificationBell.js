import { useEffect, useRef, useState } from 'react'
import { useSelector } from 'react-redux'
import { useNavigate } from 'react-router-dom'
import { CDropdown, CDropdownMenu, CDropdownToggle, CSpinner } from '@coreui/react'
import DOMPurify from 'dompurify'
import AppTooltip from '@/components/AppTooltip'
import useNotificationSocket from '@/hooks/useNotificationSocket'
import NotificationsService from '@/services/notifications.service'
import { requestNotificationPermission, showBrowserNotification } from '@/utils/browserNotification'
import { playNotificationSound } from '@/utils/notificationSound'
import { Toast } from '@/components/Toast'
import { getNotificationIcon, notificationColorStyle } from '@/utils/notificationAppearance'
import { Bell, BellRing, CheckCheck } from 'lucide-react'

const PER_PAGE = 10

const purifyConfig = {
  ALLOWED_TAGS: [
    'p',
    'br',
    'strong',
    'b',
    'em',
    'i',
    'u',
    's',
    'ul',
    'ol',
    'li',
    'span',
    'h2',
    'h3',
  ],
  ALLOWED_ATTR: ['style'],
}

const timeAgo = (value) => {
  const time = value ? new Date(String(value).replace(' ', 'T')).getTime() : NaN
  if (Number.isNaN(time)) return ''
  const minutes = Math.max(1, Math.round((Date.now() - time) / 60000))
  if (minutes < 60) return `hace ${minutes} min`
  const hours = Math.round(minutes / 60)
  if (hours < 24) return `hace ${hours} h`
  const days = Math.round(hours / 24)
  return `hace ${days} ${days === 1 ? 'día' : 'días'}`
}

const plainText = (html) =>
  new DOMParser().parseFromString(html, 'text/html').body.textContent ?? ''

const NotificationBell = () => {
  const navigate = useNavigate()
  const user_active = useSelector((state) => state.user)
  const isLogged = !!user_active?.id
  const [items, setItems] = useState([])
  const [pagination, setPagination] = useState(null)
  const [unread, setUnread] = useState(0)
  const [loading, setLoading] = useState(true)
  const [loadingMore, setLoadingMore] = useState(false)
  const [visible, setVisible] = useState(false)
  const loadingMoreRef = useRef(false)

  const fetchNotifications = async (page) => {
    const response = await NotificationsService.all({ page, per_page: PER_PAGE })
    return response.data
  }

  const loadFirstPage = async () => {
    try {
      const data = await fetchNotifications(1)
      setItems(data.notifications)
      setPagination(data.meta.pagination)
      setUnread(data.meta.unread)
    } catch (error) {
      console.error(error)
    } finally {
      setLoading(false)
    }
  }

  const refreshFirstPage = async () => {
    try {
      const data = await fetchNotifications(1)
      setItems((prev) => {
        const ids = new Set(data.notifications.map((item) => item.id))
        return [...data.notifications, ...prev.filter((item) => !ids.has(item.id))]
      })
      setPagination((prev) => prev ?? data.meta.pagination)
      setUnread(data.meta.unread)
    } catch (error) {
      console.error(error)
    }
  }

  const loadMore = async () => {
    if (
      loadingMoreRef.current ||
      !pagination ||
      pagination.current_page >= pagination.total_pages
    ) {
      return
    }
    loadingMoreRef.current = true
    setLoadingMore(true)
    try {
      const data = await fetchNotifications(pagination.current_page + 1)
      setItems((prev) => {
        const ids = new Set(prev.map((item) => item.id))
        return [...prev, ...data.notifications.filter((item) => !ids.has(item.id))]
      })
      setPagination(data.meta.pagination)
      setUnread(data.meta.unread)
    } catch (error) {
      console.error(error)
    } finally {
      loadingMoreRef.current = false
      setLoadingMore(false)
    }
  }

  useEffect(() => {
    if (isLogged) loadFirstPage()
  }, [isLogged])

  const syncRead = ({ ids = [], all = false }) => {
    const readAt = new Date().toISOString()
    setItems((prev) =>
      prev.map((row) =>
        !row.read_at && (all || ids.includes(row.id)) ? { ...row, read_at: readAt } : row,
      ),
    )
    if (all) setUnread(0)
    refreshFirstPage()
  }

  useNotificationSocket(
    isLogged ? user_active?.id : null,
    (notification) => {
      playNotificationSound()
      refreshFirstPage()
      showBrowserNotification({
        id: notification.id,
        title: notification.title,
        body: plainText(notification.message),
      })
    },
    syncRead,
  )

  useEffect(() => {
    if (!isLogged) return undefined
    const refreshWhenVisible = () => {
      if (!document.hidden) refreshFirstPage()
    }
    document.addEventListener('visibilitychange', refreshWhenVisible)
    return () => document.removeEventListener('visibilitychange', refreshWhenVisible)
  }, [isLogged])

  const markAsRead = async (item) => {
    if (item.read_at) return
    await NotificationsService.update(item.id)
    const readAt = new Date().toISOString()
    setItems((prev) => prev.map((row) => (row.id === item.id ? { ...row, read_at: readAt } : row)))
    setUnread((prev) => Math.max(0, prev - 1))
  }

  const markAllAsRead = async () => {
    await NotificationsService.updateAll({ per_page: PER_PAGE })
    const readAt = new Date().toISOString()
    setItems((prev) => prev.map((row) => (row.read_at ? row : { ...row, read_at: readAt })))
    setUnread(0)
  }

  const openItem = async (item) => {
    if (!item.read_at) {
      await markAsRead(item)
      Toast.fire({ icon: 'success', title: 'Notificación leída' })
    }
    if (item.path) {
      setVisible(false)
      navigate(item.path)
    }
  }

  const handleScroll = (event) => {
    const element = event.currentTarget
    if (element.scrollHeight - element.scrollTop - element.clientHeight < 60) loadMore()
  }

  if (!isLogged) return null

  const hasMore = pagination && pagination.current_page < pagination.total_pages

  return (
    <CDropdown
      variant="nav-item"
      placement="bottom-end"
      autoClose="outside"
      visible={visible}
      onShow={() => setVisible(true)}
      onHide={() => setVisible(false)}
    >
      <AppTooltip content="Notificaciones" placement="bottom">
        <CDropdownToggle
          caret={false}
          className="position-relative"
          aria-label="Notificaciones"
          style={{ color: 'var(--kanri-gray-500)' }}
          onClickCapture={requestNotificationPermission}
        >
          <span className={`d-inline-flex${unread > 0 ? ' notif-bell-ring' : ''}`}>
            {unread > 0 ? <BellRing size={20} /> : <Bell size={20} />}
          </span>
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
      <CDropdownMenu
        className="p-0 font-inter overflow-hidden"
        style={{ width: 480, maxWidth: '92vw' }}
      >
        <div
          className="d-flex align-items-center justify-content-between px-3 py-3"
          style={{ borderBottom: '1px solid var(--kanri-gray-200)' }}
        >
          <div className="d-flex flex-column lh-sm">
            <span className="fw-bold font-montserrat" style={{ color: 'var(--kanri-gray-900)' }}>
              Notificaciones
            </span>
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
        <div style={{ maxHeight: 440, overflowY: 'auto' }} onScroll={handleScroll}>
          {loading &&
            [0, 1, 2, 3].map((position) => (
              <div
                key={position}
                className="d-flex gap-3 px-3 py-3 placeholder-glow"
                style={{ borderBottom: '1px solid var(--kanri-gray-100)' }}
              >
                <span
                  className="placeholder rounded-3 flex-shrink-0"
                  style={{ width: 40, height: 40 }}
                />
                <span className="flex-grow-1">
                  <span className="placeholder col-6 d-block mb-2" />
                  <span className="placeholder col-12 d-block mb-1" />
                  <span className="placeholder col-8 d-block" />
                </span>
              </div>
            ))}
          {!loading && items.length === 0 && (
            <div className="text-center px-3 py-5 fs-sm" style={{ color: 'var(--kanri-gray-400)' }}>
              No tienes notificaciones
            </div>
          )}
          {items.map((item) => {
            const Icon = getNotificationIcon(item.notification_type?.settings?.icon)
            return (
              <button
                key={item.id}
                type="button"
                className="notif-menu-item"
                data-unread={!item.read_at}
                onClick={() => openItem(item)}
              >
                <span
                  className="notif-icon notif-tile"
                  style={notificationColorStyle(item.notification_type?.settings?.color)}
                >
                  <Icon size={18} />
                </span>
                <span className="flex-grow-1" style={{ minWidth: 0 }}>
                  <span
                    className="d-block fw-semibold fs-sm"
                    style={{ color: 'var(--kanri-gray-900)' }}
                  >
                    {item.title}
                  </span>
                  <span
                    className="notif-message"
                    dangerouslySetInnerHTML={{
                      __html: DOMPurify.sanitize(item.message, purifyConfig),
                    }}
                  />
                  <span className="d-block fs-2xs mt-1" style={{ color: 'var(--kanri-gray-400)' }}>
                    {timeAgo(item.created_at)}
                  </span>
                </span>
                {!item.read_at && <span className="notif-dot flex-shrink-0 align-self-center" />}
              </button>
            )
          })}
          {loadingMore && (
            <div className="d-flex justify-content-center align-items-center gap-2 py-3 fs-xs">
              <CSpinner size="sm" /> Cargando más notificaciones
            </div>
          )}
          {!loading && !loadingMore && items.length > 0 && !hasMore && (
            <div className="text-center py-3 fs-xs" style={{ color: 'var(--kanri-gray-400)' }}>
              No hay más notificaciones
            </div>
          )}
        </div>
      </CDropdownMenu>
    </CDropdown>
  )
}

export default NotificationBell
