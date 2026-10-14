import api from '../API/api'
import { getConfig } from '../axiosConfig'

const all = async (params) => {
  try {
    const response = await api.get(`/movements/production_order_details/all`, {
      ...getConfig(),
      params,
    })

    return response.data
  } catch (error) {
    if (error.response && error.response.data) {
      throw error.response.data
    }

    throw { message: 'Error desconocido' }
  }
}

const ProductionOrderDetailsService = {
  all,
}

export default ProductionOrderDetailsService
