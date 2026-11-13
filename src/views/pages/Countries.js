import { useState, useEffect } from 'react'
import { useDispatch } from 'react-redux'
import LocationsService from '../../services/locations.service'
import AuditService from '../../services/audits.service'
import AuditTimeline from '@/components/AuditTimeline'
import List from './countries/List'
import Setting from './countries/Settings'

const Countries = () => {
  const dispatch = useDispatch()
  const [view, setView] = useState({ name: 'list', title: 'Listar Países' })
  const [data, setData] = useState({})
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
    setErrors({})
    dispatch({ type: 'set', action: newView.title })
    setView(newView)
  }

  const fetchCountries = async (params) => {
    try {
      setLoading(true)
      const response = await LocationsService.countries(params)
      setData(response.data)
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
