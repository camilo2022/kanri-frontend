import { useState, useEffect } from 'react'
import { useDispatch } from 'react-redux'
import { notificationSamples } from '@/utils/notificationSamples'
import Inbox from './notifications/Inbox'

const Notifications = () => {
  const dispatch = useDispatch()
  const [items, setItems] = useState(notificationSamples)

  useEffect(() => {
    dispatch({ type: 'set', action: 'Notificaciones' })
  }, [])

  const markAsRead = (id) =>
    setItems((prev) =>
      prev.map((item) =>
        item.id === id && !item.read_at ? { ...item, read_at: new Date().toISOString() } : item,
      ),
    )

  const markAsUnread = (id) =>
    setItems((prev) => prev.map((item) => (item.id === id ? { ...item, read_at: null } : item)))

  const markAllAsRead = () =>
    setItems((prev) =>
      prev.map((item) => (item.read_at ? item : { ...item, read_at: new Date().toISOString() })),
    )

  return (
    <Inbox
      items={items}
      markAsRead={markAsRead}
      markAsUnread={markAsUnread}
      markAllAsRead={markAllAsRead}
    />
  )
}

export default Notifications
