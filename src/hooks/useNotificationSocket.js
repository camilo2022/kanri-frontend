import { useEffect, useRef } from 'react'
import { connectEcho, disconnectEcho } from '@/utils/echo'

const useNotificationSocket = (userId, onNotification) => {
  const handler = useRef(onNotification)

  useEffect(() => {
    handler.current = onNotification
  }, [onNotification])

  useEffect(() => {
    if (!userId) return undefined

    const channelName = `App.Models.User.${userId}`
    const echo = connectEcho()

    echo.private(channelName).listen('.notification.sent', (event) => {
      handler.current?.(event.notification)
    })

    return () => {
      echo.leave(channelName)
      disconnectEcho()
    }
  }, [userId])
}

export default useNotificationSocket
