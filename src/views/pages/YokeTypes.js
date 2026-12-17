import { useState, useEffect, useRef } from 'react'
import { useDispatch } from 'react-redux'
import YokeTypesService from '../../services/yoke_types.service'
import List from './yokeTypes/List'
import Create from './yokeTypes/Create'
import Edit from './yokeTypes/Edit'
import AuditService from '../../services/audits.service'
import AuditTimeline from '@/components/AuditTimeline'

const YokeTypes = () => {
  const dispatch = useDispatch()
  const [view, setView] = useState({ name: 'list', title: 'Listar Tipos de Cotilla' })
  const [data, setData] = useState({})
  const [yokeType, setYokeType] = useState({})
  const [loading, setLoading] = useState(false)
  const [errors, setErrors] = useState({})
  const [timeline, setTimeline] = useState({ audits: [], pagination: null })

  useEffect(() => {
    setLoading(true)
    setYokeType('')
    if (view.name === 'edit' && view.yoke_type?.id) {
      findYokeType(view.yoke_type.id)
    }
    if (view.name === 'list') {
      dispatch({ type: 'set', action: 'Listar Tipos de Cotilla' })
    }
  }, [view])

  const changeView = (newView) => {
    setTimeline({ audits: [], pagination: null })
    setErrors({})
    dispatch({ type: 'set', action: newView.title })
    setLoading(true)
    setView(newView)
  }

  const fetchYokeTypesRequest = useRef(0)

  const fetchYokeTypes = async (params) => {
    const request = ++fetchYokeTypesRequest.current
    try {
      const response = await YokeTypesService.all(params)
      if (request !== fetchYokeTypesRequest.current) return
      setData(response.data)
    } catch (error) {
      if (request !== fetchYokeTypesRequest.current) return
      setErrors(error.error)
      throw error
    } finally {
      if (request === fetchYokeTypesRequest.current) setLoading(false)
    }
  }

  const createYokeType = async (data) => {
    try {
      const response = await YokeTypesService.store(data)
      setErrors({})
      return response
    } catch (error) {
      setErrors(error.errors)
      throw error
    }
  }

  const editYokeType = async (id, data) => {
    try {
      const response = await YokeTypesService.update(id, data)
      setErrors({})
      return response
    } catch (error) {
      setErrors(error.errors)
      throw error
    }
  }

  const findYokeType = async (id) => {
    try {
      const response = await YokeTypesService.find(id)
      setYokeType(response.data.yoke_type)
      return response
    } catch (error) {
      throw error
    }
  }

  const deleteYokeType = async (id) => {
    try {
      const response = await YokeTypesService.destroy(id)
      return response
    } catch (error) {
      setErrors(error.error)
      throw error
    }
  }

  const restore = async (id) => {
    try {
      const response = await YokeTypesService.restore(id)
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
      const response = await AuditService.timeline('/typification/yoke_types', view.yoke_type.id, {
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
            onBack={() => changeView({ name: 'list', title: 'Listar Tipos de Cotilla' })}
          />
        )
      case 'create':
        return <Create onChangeView={changeView} onSubmit={createYokeType} errors={errors} />

      case 'edit':
        return (
          <Edit
            yoke_type={yokeType}
            onChangeView={changeView}
            onSubmit={editYokeType}
            errors={errors}
          />
        )

      default:
        return (
          <List
            data={data}
            loading={loading}
            fetchYokeTypes={fetchYokeTypes}
            onChangeView={changeView}
            deleteYokeType={deleteYokeType}
            restore={restore}
            errors={errors}
          />
        )
    }
  }

  return <div>{renderView()}</div>
}

export default YokeTypes
