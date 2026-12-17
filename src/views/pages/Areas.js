import { useState, useEffect, useRef } from 'react'
import { useDispatch } from 'react-redux'
import AreasService from '../../services/areas.service'
import List from './areas/List'
import Create from './areas/Create'
import Edit from './areas/Edit'
import Positions from './Positions'
import AuditService from '../../services/audits.service'
import AuditTimeline from '@/components/AuditTimeline'

const Areas = () => {
  const dispatch = useDispatch()
  const [view, setView] = useState({ name: 'list', title: 'Listar Áreas' })
  const [data, setData] = useState({})
  const [area, setArea] = useState({})
  const [loading, setLoading] = useState(false)
  const [errors, setErrors] = useState({})
  const [timeline, setTimeline] = useState({ audits: [], pagination: null })

  useEffect(() => {
    setLoading(true)
    setArea('')
    if (view.name === 'show' && view.area?.id) {
      findArea(view.area.id)
    }
    if (view.name === 'list') {
      dispatch({ type: 'set', action: 'Listar Áreas' })
    }
  }, [view])

  const changeView = (newView) => {
    setTimeline({ audits: [], pagination: null })
    setErrors({})
    dispatch({ type: 'set', action: newView.title })
    setLoading(true)
    setView(newView)
  }

  const fetchAreasRequest = useRef(0)

  const fetchAreas = async (params) => {
    const request = ++fetchAreasRequest.current
    try {
      const response = await AreasService.all(params)
      if (request !== fetchAreasRequest.current) return
      setData(response.data)
    } catch (error) {
      if (request !== fetchAreasRequest.current) return
      setErrors(error.error)
      throw error
    } finally {
      if (request === fetchAreasRequest.current) setLoading(false)
    }
  }

  const createArea = async (data) => {
    try {
      const response = await AreasService.store(data)
      setErrors({})
      return response
    } catch (error) {
      setErrors(error.errors)
      throw error
    }
  }

  const editArea = async (id, data) => {
    try {
      const response = await AreasService.update(id, data)
      setErrors({})
      return response
    } catch (error) {
      setErrors(error.errors)
      throw error
    }
  }

  const findArea = async (id) => {
    try {
      const response = await AreasService.find(id)
      setArea(response.data.area)
      return response
    } catch (error) {
      throw error
    }
  }

  const deleteArea = async (id) => {
    try {
      const response = await AreasService.destroy(id)
      return response
    } catch (error) {
      setErrors(error.error)
      throw error
    }
  }

  const restore = async (id) => {
    try {
      const response = await AreasService.restore(id)
      return response
    } catch (error) {
      setErrors(error.error)
      throw error
    }
  }

  const fetchTimeline = async (page) => {
    try {
      setLoading(true)
      setErrors({})
      const response = await AuditService.timeline(
        '/organizational_structure/areas',
        view.area.id,
        {
          page,
          per_page: 20,
        },
      )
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
            onBack={() => changeView({ name: 'list', title: 'Listar Áreas' })}
          />
        )
      case 'create':
        return <Create onChangeView={changeView} onSubmit={createArea} errors={errors} />

      case 'edit':
        return (
          <Edit area={view.area} onChangeView={changeView} onSubmit={editArea} errors={errors} />
        )

      case 'show':
        return <Positions area={area} />

      default:
        return (
          <List
            errors={errors}
            data={data}
            loading={loading}
            fetchAreas={fetchAreas}
            onChangeView={changeView}
            deleteArea={deleteArea}
            restore={restore}
          />
        )
    }
  }

  return <div>{renderView()}</div>
}

export default Areas
