import api from '../API/api'
import { getConfig } from '../axiosConfig'

const all = async (params) => {
  try {
    const response = await api.get(`/people/all`, {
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
    const formData = new FormData()

    Object.keys(data).forEach((key) => {
      if (key === 'photo') {
        if (data.photo) {
          formData.append('photo', data.photo)
        }
      } else if (data[key] !== null && data[key] !== undefined) {
        formData.append(key, data[key])
      }
    })

    const response = await api.post(`/people/store`, formData, getConfig())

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
    const formData = new FormData()

    Object.keys(data).forEach((key) => {
      if (key === 'photo') {
        if (data.photo) {
          formData.append('photo', data.photo)
        }
      } else if (data[key] !== null && data[key] !== undefined) {
        formData.append(key, data[key])
      }
    })

    formData.append('_method', 'PUT')

    const response = await api.post(`/people/update/${id}`, formData, getConfig())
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
    const response = await api.get(`/people/find/${id}`, getConfig())
    return response.data
  } catch (error) {
    if (error.response && error.response.data) {
      throw error.response.data
    }
    throw { message: 'Error desconocido' }
  }
}

const destroy = async (id) => {
  try {
    const response = await api.delete(`/people/delete/${id}`, getConfig())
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
    const response = await api.patch(`/people/restore/${id}`, {}, getConfig())
    return response.data
  } catch (error) {
    if (error.response && error.response.data) {
      throw error.response.data
    }
    throw { message: 'Error desconocido' }
  }
}

const pdf = async () => {
  try {
    const response = await api.get('/people/pdf', {
      ...getConfig(),
      responseType: 'blob',
    })
    return response
  } catch (error) {
    if (error.response && error.response.data) {
      throw error.response.data
    }
    throw { message: 'Error desconocido' }
  }
}

const excel = async () => {
  try {
    const response = await api.get('/people/excel', {
      ...getConfig(),
      responseType: 'blob',
    })
    return response
  } catch (error) {
    if (error.response && error.response.data) {
      throw error.response.data
    }
    throw { message: 'Error desconocido' }
  }
}

const upload = async (file) => {
  try {
    const formData = new FormData()
    formData.append('file', file)

    const response = await api.post('/people/import', formData, getConfig())
    return response.data
  } catch (error) {
    if (error.response && error.response.data) {
      throw error.response.data
    }
    throw { message: 'Error desconocido' }
  }
}

const PeopleService = {
  all,
  store,
  update,
  find,
  destroy,
  restore,
  pdf,
  excel,
  upload,
}

export default PeopleService
