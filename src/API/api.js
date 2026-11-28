import axios from 'axios'
import { API_URL } from '../base'

const api = axios.create({
  baseURL: API_URL,
  headers: { 'X-Kanri-Client': 'web' },
})

api.interceptors.response.use(
  (response) => response,
  (error) => {
    const data = error.response?.data
    if (
      error.response?.status === 422 &&
      error.config?.method === 'get' &&
      data &&
      typeof data === 'object' &&
      !data.error
    ) {
      data.error = { message: Object.values(data.errors ?? {}).flat()[0] ?? data.message }
    }
    return Promise.reject(error)
  },
)

export default api
