import api from '../API/api'
import { getConfig } from '../axiosConfig'

const all = async (params) => {
  try {
    const response = await api.get(`/productivity/all`, {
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

const store = async (data) => {
  try {
    const response = await api.post(`/productivity/store`, data, getConfig())
    return response.data
  } catch (error) {
    if (error.response && error.response.data) {
      throw error.response.data
    }
    throw { message: 'Error desconocido' }
  }
}

const find = async (id) => {
  try {
    const response = await api.get(`/productivity/find/${id}`, getConfig())
    return response.data
  } catch (error) {
    if (error.response && error.response.data) {
      throw error.response.data
    }
    throw { message: 'Error desconocido' }
  }
}

// Lo que se trabajó en un turno
const workLogs = async (id) => {
  try {
    const response = await api.get(`/productivity/work_logs/${id}`, getConfig())
    return response.data
  } catch (error) {
    if (error.response && error.response.data) {
      throw error.response.data
    }
    throw { message: 'Error desconocido' }
  }
}

const update = async (id, data) => {
  try {
    const response = await api.put(`/productivity/update/${id}`, data, getConfig())
    return response.data
  } catch (error) {
    if (error.response && error.response.data) {
      throw error.response.data
    }
    throw { message: 'Error desconocido' }
  }
}

const deleteProductivity = async (id) => {
  try {
    const response = await api.delete(`/productivity/delete/${id}`, getConfig())
    return response.data
  } catch (error) {
    if (error.response && error.response.data) {
      throw error.response.data
    }
    throw { message: 'Error desconocido' }
  }
}

const restore = async (id) => {
  try {
    const response = await api.patch(`/productivity/restore/${id}`, {}, getConfig())
    return response.data
  } catch (error) {
    if (error.response && error.response.data) {
      throw error.response.data
    }
    throw { message: 'Error desconocido' }
  }
}

// Paradas del catálogo: programadas (con minutos, para el turno) y no programadas
const stops = async () => {
  try {
    const response = await api.get(`/productivity/stops`, getConfig())
    return response.data
  } catch (error) {
    if (error.response && error.response.data) {
      throw error.response.data
    }
    throw { message: 'Error desconocido' }
  }
}

// Puesto de trabajo del QR (uuid): puesto, proceso y turno abierto
const workstation = async (token) => {
  try {
    const response = await api.get(`/productivity/workstation/${token}`, getConfig())
    return response.data
  } catch (error) {
    if (error.response && error.response.data) {
      throw error.response.data
    }
    throw { message: 'Error desconocido' }
  }
}

// Ficha técnica escaneada en el puesto: orden, lote, referencia y regla estándar
const reference = async (token, uuid) => {
  try {
    const response = await api.get(
      `/productivity/workstation/${token}/reference/${uuid}`,
      getConfig(),
    )
    return response.data
  } catch (error) {
    if (error.response && error.response.data) {
      throw error.response.data
    }
    throw { message: 'Error desconocido' }
  }
}

// Acción sobre el trabajo del puesto (iniciar, paradas, finalizar): POST a /productivity/workstation/{token}/…
const workstationAction = async (token, action, data = {}) => {
  try {
    const response = await api.post(
      `/productivity/workstation/${token}/${action}`,
      data,
      getConfig(),
    )
    return response.data
  } catch (error) {
    if (error.response && error.response.data) {
      throw error.response.data
    }
    throw { message: 'Error desconocido' }
  }
}

// Inicia el trabajo del puesto con la orden escaneada (uuid)
const start = (token, productionOrder) =>
  workstationAction(token, 'start', { production_order: productionOrder })

// Inicia una parada no programada
const startStop = (token, stopId) => workstationAction(token, 'stops', { stop_id: stopId })

// Termina la parada no programada en curso
const endStop = (token) => workstationAction(token, 'stops/end')

// Finaliza el trabajo con las unidades por destino y talla
const finish = (token, quantities) => workstationAction(token, 'finish', { quantities })

const ProductivityService = {
  all,
  store,
  find,
  workLogs,
  update,
  deleteProductivity,
  restore,
  stops,
  workstation,
  reference,
  start,
  startStop,
  endStop,
  finish,
}

export default ProductivityService
