import api from '../API/api'
import { getConfig } from '../axiosConfig'

const fetchByUrl = async (url, params) => {
  try {
    const response = await api.get(url, { ...getConfig(), params })
    return response.data
  } catch (error) {
    throw error.response?.data || { message: 'Error desconocido' }
  }
}

const CatalogsService = {
  fetchByUrl,
}

export default CatalogsService
