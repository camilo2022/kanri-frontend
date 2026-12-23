import { useState, useEffect } from 'react'
import { useDispatch } from 'react-redux'
import LocationsService from '../../services/locations.service'
import AuditService from '../../services/audits.service'
import AuditTimeline from '@/components/AuditTimeline'
import List from './countries/List'
import Setting from './countries/Settings'
import Departments from './countries/Departments'
import Cities from './countries/Cities'

const Countries = () => {
  const dispatch = useDispatch()
  const [view, setView] = useState({ name: 'list', title: 'Listar Países' })
  const [data, setData] = useState({})
  const [departments, setDepartments] = useState({})
  const [cities, setCities] = useState({})
  const [country, setCountry] = useState(null)
  const [loading, setLoading] = useState(false)
  const [errors, setErrors] = useState({})
  const [timeline, setTimeline] = useState({ audits: [], pagination: null })

  useEffect(() => {
    if (view.name === 'list') {
      dispatch({ type: 'set', action: 'Listar Países' })
    }
    setCountry(view.name === 'settings' ? view.country : null)
  }, [view])

  const changeView = (newView) => {
    setTimeline({ audits: [], pagination: null })
    if (newView.name === 'departments') setDepartments({})
    if (newView.name === 'cities') setCities({})
    setErrors({})
    dispatch({ type: 'set', action: newView.title })
    setLoading(newView.name !== 'settings')
    setView(newView)
  }

  const fetchCountries = async (params) => {
    try {
      const response = await LocationsService.countries(params)
      setData(response.data)
    } catch (error) {
      setErrors(error.error ?? {})
    } finally {
      setLoading(false)
    }
  }

  const fetchDepartments = async (params) => {
    try {
      const response = await LocationsService.departments(view.country.id, params)
      setDepartments(response.data)
    } catch (error) {
      setErrors(error.error ?? {})
    } finally {
      setLoading(false)
    }
  }

  const fetchCities = async (params) => {
    try {
      const response = await LocationsService.cities(view.department.id, params)
      setCities(response.data)
    } catch (error) {
      setErrors(error.error ?? {})
    } finally {
      setLoading(false)
    }
  }

  const settings = async (id, data) => {
    try {
      const response = await LocationsService.countrySettings(id, data)
      setErrors({})
      setCountry(response.data.country)
      return response
    } catch (error) {
      setErrors(error)
      throw error
    }
  }

  const fetchTimeline = async (page) => {
    try {
      setLoading(true)
      setErrors({})
      const response = await AuditService.timeline('/locations/countries', view.country.id, {
        page,
        per_page: 20,
      })
      setTimeline((prev) => ({
        audits: page === 1 ? response.data.audits : [...prev.audits, ...response.data.audits],
        pagination: response.data.meta.pagination,
      }))
    } catch (error) {
      setErrors(error)
    } finally {
      setLoading(false)
    }
  }

  const renderView = () => {
    switch (view.name) {
      case 'timeline':
        return (
          <AuditTimeline
            timeline={timeline}
            loading={loading}
            errors={errors}
            fetchTimeline={fetchTimeline}
            onBack={() => changeView({ name: 'list', title: 'Listar Países' })}
          />
        )
      case 'departments':
        return (
          <Departments
            country={view.country}
            data={departments}
            loading={loading}
            fetchDepartments={fetchDepartments}
            onChangeView={changeView}
            errors={errors}
          />
        )
      case 'cities':
        return (
          <Cities
            country={view.country}
            department={view.department}
            data={cities}
            loading={loading}
            fetchCities={fetchCities}
            onChangeView={changeView}
            errors={errors}
          />
        )
      case 'settings':
        return (
          <Setting
            country={country ?? view.country}
            onChangeView={changeView}
            errors={errors}
            loading={loading}
            settings={settings}
          />
        )
      default:
        return (
          <List
            data={data}
            loading={loading}
            fetchCountries={fetchCountries}
            onChangeView={changeView}
            errors={errors}
          />
        )
    }
  }

  return <div>{renderView()}</div>
}

export default Countries
