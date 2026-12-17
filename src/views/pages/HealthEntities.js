import { useState, useEffect, useRef } from 'react'
import { useDispatch } from 'react-redux'
import HealthEntitiesService from '../../services/health_entities.service'
import List from './healthEntities/List'
import Create from './healthEntities/Create'
import Edit from './healthEntities/Edit'
import AuditService from '../../services/audits.service'
import AuditTimeline from '@/components/AuditTimeline'

const HealtEntities = () => {
  const dispatch = useDispatch()
  const [view, setView] = useState({ name: 'list', title: 'Listar Entidades de Salud' })
  const [data, setData] = useState({})
  const [healthEntity, setHealthEntity] = useState({})
  const [loading, setLoading] = useState(false)
  const [errors, setErrors] = useState({})
  const [timeline, setTimeline] = useState({ audits: [], pagination: null })

  useEffect(() => {
    if (view.name === 'edit' && view.health_entity?.id) {
      findHealthEntity(view.health_entity.id)
    }
    setLoading(true)
    setHealthEntity('')
    if (view.name === 'list') {
      dispatch({ type: 'set', action: 'Listar Entidades de Salud' })
    }
  }, [view])

  const changeView = (newView) => {
    setTimeline({ audits: [], pagination: null })
    setErrors({})
    dispatch({ type: 'set', action: newView.title })
    setLoading(true)
    setView(newView)
  }

  const fetchHealtEntitiesRequest = useRef(0)

  const fetchHealtEntities = async (params) => {
    const request = ++fetchHealtEntitiesRequest.current
    try {
      const response = await HealthEntitiesService.all(params)
      if (request !== fetchHealtEntitiesRequest.current) return
      setData(response.data)
    } catch (error) {
      if (request !== fetchHealtEntitiesRequest.current) return
      setErrors(error.error)
      throw error
    } finally {
      if (request === fetchHealtEntitiesRequest.current) setLoading(false)
    }
  }

  const createHealthEntity = async (data) => {
    try {
      const response = await HealthEntitiesService.store(data)
      setErrors({})
      return response
    } catch (error) {
      setErrors(error.errors)
      throw error
    }
  }

  const editHealthEntity = async (id, data) => {
    try {
      const response = await HealthEntitiesService.update(id, data)
      setErrors({})
      return response
    } catch (error) {
      setErrors(error.errors)
      throw error
    }
  }

  const findHealthEntity = async (id) => {
    try {
      const response = await HealthEntitiesService.find(id)
      setHealthEntity(response.data.health_entity)
      return response
    } catch (error) {
      throw error
    }
  }

  const deleteHealthEntity = async (id) => {
    try {
      const response = await HealthEntitiesService.destroy(id)
      return response
    } catch (error) {
      setErrors(error.error)
      throw error
    }
  }

  const restore = async (id) => {
    try {
      const response = await HealthEntitiesService.restore(id)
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
      const response = await AuditService.timeline('/health_entities', view.health_entity.id, {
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
            onBack={() => changeView({ name: 'list', title: 'Listar Entidades de Salud' })}
          />
        )
      case 'create':
        return <Create onChangeView={changeView} onSubmit={createHealthEntity} errors={errors} />

      case 'edit':
        return (
          <Edit
            healthEntity={healthEntity}
            onChangeView={changeView}
            onSubmit={editHealthEntity}
            errors={errors}
          />
        )

      default:
        return (
          <List
            data={data}
            loading={loading}
            fetchHealtEntities={fetchHealtEntities}
            onChangeView={changeView}
            deleteHealthEntity={deleteHealthEntity}
            restore={restore}
            errors={errors}
          />
        )
    }
  }

  return <div>{renderView()}</div>
}

export default HealtEntities
