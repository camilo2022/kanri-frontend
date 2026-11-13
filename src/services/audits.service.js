import api from '../API/api'
import { getConfig } from '../axiosConfig'

const timeline = async (path, id, params) => {
  try {
    const response = await api.get(`${path}/audit/${id}`, {
      ...getConfig(),
      params: params,
    })
    return response.data
  } catch (error) {
    if (error.response && error.response.data) {
      throw error.response.data
    }
    throw { message: 'Error desconocido' }
  }
}

const AuditService = {
  timeline,
}

export default AuditService
