import { useEffect, useRef } from 'react'
import { connectEcho, disconnectEcho } from '@/utils/echo'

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

    echo
      .private(channelName)
      .listen('.notification.sent', (event) => {
        handlers.current.onNotification?.(event.notification)
      })
      .listen('.notification.read', (event) => {
        handlers.current.onRead?.(event)
      })

    return () => {
      echo.leave(channelName)
      disconnectEcho()
    }
  }, [userId])
}

export default useNotificationSocket
