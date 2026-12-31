import api from '../API/api'
import { getConfig } from '../axiosConfig'

const storeKey = async () => {
  try {
    const response = await api.post(`/connector/key/store`, {}, getConfig())
    return response.data
  } catch (error) {
    if (error.response && error.response.data) {
      throw error.response.data
    }
    throw { message: 'Error desconocido' }
  }
}

const deleteKey = async () => {
  try {
    const response = await api.delete(`/connector/key/delete`, getConfig())
    return response.data
  } catch (error) {
    if (error.response && error.response.data) {
      throw error.response.data
    }
    throw { message: 'Error desconocido' }
  }
}

const AssistantService = {
  storeKey,
  deleteKey,
}

export default AssistantService
