import { getToken } from './utils/token'

export const getConfig = () => {
  const token = getToken()
  return {
    headers: {
      Authorization: `Bearer ${token ?? ''}`,
      Accept: 'application/json',
    },
  }
}
