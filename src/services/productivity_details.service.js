import api from '../API/api'
import { getConfig } from '../axiosConfig'

const all = async (productivityId, params) => {
  try {
    const response = await api.get(`/productivity/details/all/${productivityId}`, {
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

const movement = async (movementId) => {
  try {
    const response = await api.get(`/productivity/details/movement/${movementId}`, getConfig())
    return response.data
  } catch (error) {
    if (error.response && error.response.data) {
      throw error.response.data
    }
    throw { message: 'Error desconocido' }
  }
}

const workstation = async (token, productivityDetailId = null, references = true) => {
  try {
    const response = await api.get(`/productivity/details/workstation/${token}`, {
      ...getConfig(),
      params: {
        ...(productivityDetailId ? { productivity_detail_id: productivityDetailId } : {}),
        ...(references ? {} : { references: 0 }),
      },
    })
    return response.data
  } catch (error) {
    if (error.response && error.response.data) {
      throw error.response.data
    }
    throw { message: 'Error desconocido' }
  }
}

const myWorkstations = async () => {
  try {
    const response = await api.get('/productivity/details/workstation/mine', getConfig())
    return response.data
  } catch (error) {
    if (error.response && error.response.data) {
      throw error.response.data
    }
    throw { message: 'Error desconocido' }
  }
}

const reference = async (token, uuid, group = null) => {
  try {
    const response = await api.get(`/productivity/details/workstation/${token}/reference/${uuid}`, {
      ...getConfig(),
      params: group ? { group } : {},
    })
    return response.data
  } catch (error) {
    if (error.response && error.response.data) {
      throw error.response.data
    }
    throw { message: 'Error desconocido' }
  }
}

const workstationAction = async (token, action, data = {}) => {
  try {
    const response = await api.post(
      `/productivity/details/workstation/${token}/${action}`,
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

const start = (token, productionOrder, employees, replaces = {}) =>
  workstationAction(token, 'start', { production_order: productionOrder, employees, replaces })

const startStop = (token, stopId, productivityDetailId) =>
  workstationAction(token, 'stop', {
    stop_id: stopId,
    productivity_detail_id: productivityDetailId,
  })

const endStop = (token, productivityDetailId) =>
  workstationAction(token, 'stop_end', { productivity_detail_id: productivityDetailId })

const plus = (token, productivityDetailId) =>
  workstationAction(token, 'plus', { productivity_detail_id: productivityDetailId })
const minus = (token, productivityDetailId) =>
  workstationAction(token, 'minus', { productivity_detail_id: productivityDetailId })

const finish = (
  token,
  quantities,
  units = null,
  productivityDetailId = null,
  rolls = null,
  lotComplete = null,
) =>
  workstationAction(token, 'finish', {
    productivity_detail_id: productivityDetailId,
    ...(quantities ? { quantities } : {}),
    ...(units !== null ? { units } : {}),
    ...(rolls?.length ? { rolls } : {}),
    ...(lotComplete !== null ? { lot_complete: lotComplete } : {}),
  })

const request = async (method, url, data) => {
  try {
    const response = await api.request({ method, url, data, ...getConfig() })
    return response.data
  } catch (error) {
    if (error.response && error.response.data) {
      throw error.response.data
    }
    throw { message: 'Error desconocido' }
  }
}

const options = (productivity_id) =>
  request('get', `/productivity/details/options/${productivity_id}`)

const store = (data) => request('post', `/productivity/details/store`, data)

const technicalSheet = (technical_sheet_id) =>
  request('get', `/productivity/details/technical_sheet/${technical_sheet_id}`)

const schedule = (productivity_id, data) =>
  request('post', `/productivity/details/schedule/${productivity_id}`, data)

const update = (id, data) => request('put', `/productivity/details/update/${id}`, data)

const remove = (id) => request('delete', `/productivity/details/delete/${id}`)

const reprocesses = (id) => request('get', `/productivity/details/reprocess/${id}`)

const reprocess = (id, data) => request('post', `/productivity/details/reprocess/${id}`, data)

const removeReprocess = (id, index) =>
  request('delete', `/productivity/details/reprocess/${id}/${index}`)

const ProductivityDetailsService = {
  technicalSheet,
  all,
  movement,
  options,
  store,
  schedule,
  update,
  remove,
  reprocesses,
  reprocess,
  removeReprocess,
  workstation,
  myWorkstations,
  reference,
  start,
  startStop,
  endStop,
  plus,
  minus,
  finish,
}

export default ProductivityDetailsService
