import { useState, useEffect, useRef } from 'react'
import { useDispatch } from 'react-redux'
import StopTypesService from '../../services/stop_types.service'
import List from './stopTypes/List'
import Create from './stopTypes/Create'
import Edit from './stopTypes/Edit'
import Stops from './Stops'
import AuditService from '../../services/audits.service'
import AuditTimeline from '@/components/AuditTimeline'

const StopTypes = () => {
  const dispatch = useDispatch()
  const [view, setView] = useState({ name: 'list', title: 'Listar Tipos de Parada' })
  const [data, setData] = useState({})
  const [stopType, setStopType] = useState({})
  const [loading, setLoading] = useState(false)
  const [errors, setErrors] = useState({})
  const [timeline, setTimeline] = useState({ audits: [], pagination: null })

  useEffect(() => {
    setLoading(true)
    setStopType('')
    if (view.name === 'list') {
      dispatch({ type: 'set', action: 'Listar Tipos de Parada' })
    }
    if (view.name === 'edit' && view.stop_type?.id) {
      findStopType(view.stop_type.id)
    }
    if (view.name === 'show' && view.stop_type?.id) {
      findStopType(view.stop_type.id)
    }
  }, [view])

  const changeView = (newView) => {
    setTimeline({ audits: [], pagination: null })
    setErrors({})
    dispatch({ type: 'set', action: newView.title })
    setLoading(true)
    setView(newView)
  }

  const fetchStopTypesRequest = useRef(0)

  const fetchStopTypes = async (params) => {
    const request = ++fetchStopTypesRequest.current
    try {
      const response = await StopTypesService.all(params)
      if (request !== fetchStopTypesRequest.current) return
      setData(response.data)
    } catch (error) {
      if (request !== fetchStopTypesRequest.current) return
      setErrors(error.error)
      throw error
    } finally {
      if (request === fetchStopTypesRequest.current) setLoading(false)
    }
  }

  const createStopType = async (data) => {
    try {
      const response = await StopTypesService.store(data)
      setErrors({})
      return response
    } catch (error) {
      setErrors(error.errors)
      throw error
    }
  }

  const editStopType = async (id, data) => {
    try {
      const response = await StopTypesService.update(id, data)
      setErrors({})
      return response
    } catch (error) {
      setErrors(error.errors)
      throw error
    }
  }

  const findStopType = async (id) => {
    try {
      const response = await StopTypesService.find(id)
      setStopType(response.data.stop_type)
      return response
    } catch (error) {
      throw error
    }
  }

  const deleteStopType = async (id) => {
    try {
      const response = await StopTypesService.destroy(id)
      return response
    } catch (error) {
      setErrors(error.error)
      throw error
    }
  }

  const restore = async (id) => {
    try {
      const response = await StopTypesService.restore(id)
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
      const response = await AuditService.timeline('/typification/stop_types', view.stop_type.id, {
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
            onBack={() => changeView({ name: 'list', title: 'Listar Tipos de Parada' })}
          />
        )
      case 'create':
        return <Create onChangeView={changeView} onSubmit={createStopType} errors={errors} />

      case 'edit':
        return (
          <Edit
            stop_type={stopType}
            onChangeView={changeView}
            onSubmit={editStopType}
            errors={errors}
          />
        )

      case 'show':
        return <Stops stop_type_id={stopType.id} />

      default:
        return (
          <List
            data={data}
            loading={loading}
            fetchStopTypes={fetchStopTypes}
            onChangeView={changeView}
            deleteStopType={deleteStopType}
            restore={restore}
            errors={errors}
          />
        )
    }
  }

  return <div>{renderView()}</div>
}

export default StopTypes
