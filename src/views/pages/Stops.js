import { useState, useEffect } from 'react'
import { useDispatch } from 'react-redux'
import StopsService from '../../services/stops.service'
import StopTypesService from '../../services/stop_types.service'
import List from './stopTypes/stops/List'
import Create from './stopTypes/stops/Create'
import Edit from './stopTypes/stops/Edit'
import StopTypes from './StopTypes'
import AuditService from '../../services/audits.service'
import AuditTimeline from '@/components/AuditTimeline'

const Stops = ({ stop_type_id }) => {
  const dispatch = useDispatch()
  const [view, setView] = useState({ name: 'list', title: 'Listar Paradas' })
  const [data, setData] = useState({})
  const [stop, setStop] = useState({})
  const [stopType, SetStopType] = useState(null)
  const [loading, setLoading] = useState(false)
  const [errors, setErrors] = useState({})
  const [timeline, setTimeline] = useState({ audits: [], pagination: null })

  useEffect(() => {
    if (!stop_type_id) return
    findStopType(stop_type_id)
    if (view.name === 'edit' && view.stop?.id) {
      findStop(view.stop.id)
    }
    setLoading(true)
    setStop('')
    if (view.name === 'list') {
      dispatch({ type: 'set', action: 'Listar Paradas' })
    }
  }, [view, stop_type_id])

  const changeView = (newView) => {
    setTimeline({ audits: [], pagination: null })
    setErrors({})
    dispatch({ type: 'set', action: newView.title })
    setLoading(true)
    setView(newView)
  }

  const findStopType = async (id) => {
    try {
      const response = await StopTypesService.find(id)
      SetStopType(response.data.stop_type)
      return response
    } catch (error) {
      throw error
    }
  }

  const fetchStops = async (stop_type_id, params) => {
    try {
      const response = await StopsService.all(stop_type_id, params)
      setData(response.data)
    } catch (error) {
      setErrors(error.error)
      throw error
    } finally {
      setLoading(false)
    }
  }

  const createStop = async (data) => {
    try {
      const response = await StopsService.store(data)
      setErrors({})
      return response
    } catch (error) {
      setErrors(error.errors)
      throw error
    }
  }

  const editStop = async (id, data) => {
    try {
      const response = await StopsService.update(id, data)
      setErrors({})
      return response
    } catch (error) {
      setErrors(error.errors)
      throw error
    }
  }

  const findStop = async (id) => {
    try {
      const response = await StopsService.find(id)
      setStop(response.data.stop)
      return response
    } catch (error) {
      throw error
    }
  }

  const deleteStop = async (id) => {
    try {
      const response = await StopsService.destroy(id)
      return response
    } catch (error) {
      setErrors(error.error)
      throw error
    }
  }

  const restore = async (id) => {
    try {
      const response = await StopsService.restore(id)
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
      const response = await AuditService.timeline('/typification/stop_types/stops', view.stop.id, {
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
            onBack={() => changeView({ name: 'list', title: 'Listar Paradas' })}
          />
        )
      case 'create':
        return (
          <Create
            stop_type={stopType}
            onChangeView={changeView}
            onSubmit={createStop}
            errors={errors}
          />
        )

      case 'edit':
        return (
          <Edit
            stop_type={stopType}
            stop={stop}
            onChangeView={changeView}
            onSubmit={editStop}
            errors={errors}
          />
        )

      case 'back':
        return <StopTypes />

      default:
        return (
          <List
            data={data}
            loading={loading}
            fetchStops={fetchStops}
            onChangeView={changeView}
            deleteStop={deleteStop}
            restore={restore}
            errors={errors}
            stop_type={stopType}
          />
        )
    }
  }

  return <div>{renderView()}</div>
}

export default Stops
