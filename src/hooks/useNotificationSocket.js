import { useEffect, useRef } from 'react'
import { connectEcho } from '@/utils/echo'

const useNotificationSocket = (userId, onNotification, onRead) => {
  const handlers = useRef({ onNotification, onRead })

  useEffect(() => {
    handlers.current = { onNotification, onRead }
  }, [onNotification, onRead])

  useEffect(() => {
    if (!userId) return undefined

    const channelName = `App.Models.User.${userId}`
    const echo = connectEcho()

    if (!echo) return undefined

    const channel = echo.private(channelName)
    const onSent = (event) => handlers.current.onNotification?.(event.notification)
    const onReadEvent = (event) => handlers.current.onRead?.(event)

    channel.listen('.notification.sent', onSent).listen('.notification.read', onReadEvent)

    return () => {
      channel
        .stopListening('.notification.sent', onSent)
        .stopListening('.notification.read', onReadEvent)
    }
  }, [userId])
}

export default useNotificationSocket
