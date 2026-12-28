import { useEffect, useRef } from 'react'
import { connectEcho } from '@/utils/echo'

const useWorkstationSocket = (processId, onEvent, onReconnect) => {
  const handlers = useRef({ onEvent, onReconnect })

  useEffect(() => {
    handlers.current = { onEvent, onReconnect }
  }, [onEvent, onReconnect])

  useEffect(() => {
    if (!processId) return undefined

    const channelName = `productivity.process.${processId}`
    const echo = connectEcho()

    if (!echo) return undefined

    const onUpdated = (event) => handlers.current.onEvent?.(event)

    echo.private(channelName).listen('.workstation.updated', onUpdated)

    const connection = echo.connector?.pusher?.connection
    let connected = connection?.state === 'connected'
    const onConnected = () => {
      if (connected) handlers.current.onReconnect?.()
      connected = true
    }
    const onDropped = () => {
      if (connection?.state !== 'connected') connected = true
    }

    connection?.bind('connected', onConnected)
    connection?.bind('unavailable', onDropped)
    connection?.bind('disconnected', onDropped)

    return () => {
      connection?.unbind('connected', onConnected)
      connection?.unbind('unavailable', onDropped)
      connection?.unbind('disconnected', onDropped)
      echo.leave(channelName)
    }
  }, [processId])
}

export default useWorkstationSocket
