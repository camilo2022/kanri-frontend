import { disconnectEcho } from './echo'

const NAME = 'token'
const MAX_AGE = 60 * 60 * 24 * 7

const writeCookie = (value, maxAge) => {
  const secure = window.location.protocol === 'https:' ? '; Secure' : ''
  document.cookie = `${NAME}=${encodeURIComponent(value)}; Path=/; Max-Age=${maxAge}; SameSite=Strict${secure}`
}

export const setToken = (token) => writeCookie(token, MAX_AGE)

export const clearToken = () => {
  writeCookie('', 0)
  disconnectEcho()
}

export const getToken = () => {
  const pair = document.cookie.split('; ').find((item) => item.startsWith(`${NAME}=`))
  return pair ? decodeURIComponent(pair.slice(NAME.length + 1)) : null
}
