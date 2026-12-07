import Echo from 'laravel-echo'
import Pusher from 'pusher-js'
import { API_URL } from '@/base'
import { getToken } from '@/utils/token'

let echo = null

export const connectEcho = () => {
  if (echo) return echo

  const key = import.meta.env.VITE_REVERB_APP_KEY
  const host = import.meta.env.VITE_REVERB_HOST

  if (!key || !host) return null

  window.Pusher = Pusher

  const scheme = import.meta.env.VITE_REVERB_SCHEME ?? 'http'

  try {
    echo = new Echo({
      broadcaster: 'reverb',
      key,
      wsHost: host,
      wsPort: import.meta.env.VITE_REVERB_PORT ?? 80,
      wssPort: import.meta.env.VITE_REVERB_PORT ?? 443,
      forceTLS: scheme === 'https',
      enabledTransports: ['ws', 'wss'],
      authEndpoint: `${API_URL}/broadcasting/auth`,
      auth: {
        headers: {
          Authorization: `Bearer ${getToken() ?? ''}`,
          Accept: 'application/json',
        },
      },
    })
  } catch (error) {
    console.error('No se pudo iniciar el tiempo real:', error)
    echo = null
  }

  return echo
}

export const disconnectEcho = () => {
  if (!echo) return
  echo.disconnect()
  echo = null
}
