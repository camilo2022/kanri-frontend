import axios from 'axios'
import { API_URL } from '../base'

const api = axios.create({
  baseURL: API_URL,
  headers: { 'X-Kanri-Client': 'web' },
})

export default api
