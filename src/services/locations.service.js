import api from '../API/api'
import { getConfig } from '../axiosConfig'

const request = async (promise) => {
  try {
    const response = await promise
    return response.data
  } catch (error) {
    if (error.response && error.response.data) {
      throw error.response.data
    }
    throw { message: 'Error desconocido' }
  }
}

const countries = (params) =>
  request(api.get('/locations/countries/all', { ...getConfig(), params }))

const departments = (country_id, params) =>
  request(api.get(`/locations/departments/all/${country_id}`, { ...getConfig(), params }))

const cities = (department_id, params) =>
  request(api.get(`/locations/cities/all/${department_id}`, { ...getConfig(), params }))

const countrySettings = (id, data) =>
  request(api.put(`/locations/countries/settings/${id}`, data, getConfig()))

export default {
  countries,
  departments,
  cities,
  countrySettings,
}
