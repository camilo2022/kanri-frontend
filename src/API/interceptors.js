import api from './api'
import { clearToken, getToken } from '../utils/token'

const WRITES = ['post', 'put', 'patch', 'delete']
const SKIPPED = /\/reports\/\d+\/(generate|export)/

const isSaving = (config) => WRITES.includes(config?.method) && !SKIPPED.test(config?.url ?? '')

const setupInterceptors = (onServerError, onSaving, onSaveError) => {
  let pending = 0

  const finish = (config) => {
    if (!isSaving(config)) return
    pending = Math.max(pending - 1, 0)
    if (pending === 0) onSaving(false)
  }

  const request = api.interceptors.request.use((config) => {
    if (isSaving(config)) {
      pending++
      onSaving(true)
    }
    return config
  })

  const response = api.interceptors.response.use(
    (response) => {
      finish(response.config)
      return response
    },
    (error) => {
      finish(error.config)
      const serverFailed =
        error.code !== 'ERR_CANCELED' && (!error.response || error.response.status >= 500)
      if (serverFailed && isSaving(error.config)) {
        onSaveError()
      } else if (error.response?.status === 500) {
        onServerError(true)
      }
      if (error.response?.status === 401 && getToken()) {
        clearToken()
        window.location.assign('/')
      }
      return Promise.reject(error)
    },
  )

  return () => {
    api.interceptors.request.eject(request)
    api.interceptors.response.eject(response)
    onSaving(false)
  }
}

export default setupInterceptors
