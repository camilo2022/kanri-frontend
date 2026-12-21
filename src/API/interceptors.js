import api from './api'
import { clearToken } from '../utils/token'
import { muteToasts } from '../components/Toast'

const WRITES = ['post', 'put', 'patch', 'delete']
const SCREEN_STATUSES = [401, 403, 408, 429, 500]
const SKIPPED = /\/reports\/\d+\/(generate|export)|\/assistant\/chat\//

const isSaving = (config) => WRITES.includes(config?.method) && !SKIPPED.test(config?.url ?? '')

const setupInterceptors = (onServerError, onSaving, onSaveError, onConnectionError) => {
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
        error.code !== 'ERR_CANCELED' && (!error.response?.status || error.response.status >= 500)
      if (serverFailed && isSaving(error.config)) {
        if (error.response?.status) onSaveError()
        else onConnectionError()
      } else if (
        SCREEN_STATUSES.includes(error.response?.status) &&
        !(error.response.status === 403 && SKIPPED.test(error.config?.url ?? ''))
      ) {
        console.error(
          `Pantalla de error ${error.response.status} por: ${error.config?.method?.toUpperCase()} ${error.config?.url}`,
          error.response.data,
        )
        muteToasts()
        onServerError(error.response.status)
      }
      if (error.response?.status === 401) {
        clearToken()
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
