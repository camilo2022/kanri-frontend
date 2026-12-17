import { useState, useEffect, useRef } from 'react'
import { useDispatch } from 'react-redux'
import BackTypesService from '../../services/back_types.service'
import List from './backTypes/List'
import Create from './backTypes/Create'
import Edit from './backTypes/Edit'
import AuditService from '../../services/audits.service'
import AuditTimeline from '@/components/AuditTimeline'

const BackTypes = () => {
  const dispatch = useDispatch()
  const [view, setView] = useState({ name: 'list', title: 'Listar Tipos de Trasero' })
  const [data, setData] = useState({})
  const [backType, setBackType] = useState({})
  const [loading, setLoading] = useState(false)
  const [errors, setErrors] = useState({})
  const [timeline, setTimeline] = useState({ audits: [], pagination: null })

  useEffect(() => {
    if (view.name === 'edit' && view.back_type?.id) {
      findBackType(view.back_type.id)
    }
    setLoading(true)
    setBackType('')
    if (view.name === 'list') {
      dispatch({ type: 'set', action: 'Listar Tipos de Trasero' })
    }
  }, [view])

  const changeView = (newView) => {
    setTimeline({ audits: [], pagination: null })
    setErrors({})
    dispatch({ type: 'set', action: newView.title })
    setLoading(true)
    setView(newView)
  }

  const fetchBackTypesRequest = useRef(0)

  const fetchBackTypes = async (params) => {
    const request = ++fetchBackTypesRequest.current
    try {
      const response = await BackTypesService.all(params)
      if (request !== fetchBackTypesRequest.current) return
      setData(response.data)
    } catch (error) {
      if (request !== fetchBackTypesRequest.current) return
      setErrors(error.error)
      throw error
    } finally {
      if (request === fetchBackTypesRequest.current) setLoading(false)
    }
  }

  const createBackType = async (data) => {
    try {
      const response = await BackTypesService.store(data)
      setErrors({})
      return response
    } catch (error) {
      setErrors(error.errors)
      throw error
    }
  }

  const editBackType = async (id, data) => {
    try {
      const response = await BackTypesService.update(id, data)
      setErrors({})
      return response
    } catch (error) {
      setErrors(error.errors)
      throw error
    }
  }

  const findBackType = async (id) => {
    try {
      const response = await BackTypesService.find(id)
      setBackType(response.data.back_type)
      return response
    } catch (error) {
      throw error
    }
  }

  const deleteBackType = async (id) => {
    try {
      const response = await BackTypesService.destroy(id)
      return response
    } catch (error) {
      setErrors(error.error)
      throw error
    }
  }

  const restore = async (id) => {
    try {
      const response = await BackTypesService.restore(id)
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
      const response = await AuditService.timeline('/typification/back_types', view.back_type.id, {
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
            onBack={() => changeView({ name: 'list', title: 'Listar Tipos de Trasero' })}
          />
        )
      case 'create':
        return <Create onChangeView={changeView} onSubmit={createBackType} errors={errors} />

      case 'edit':
        return (
          <Edit
            back_type={backType}
            onChangeView={changeView}
            onSubmit={editBackType}
            errors={errors}
          />
        )

      default:
        return (
          <List
            data={data}
            loading={loading}
            fetchBackTypes={fetchBackTypes}
            onChangeView={changeView}
            deleteBackType={deleteBackType}
            restore={restore}
            errors={errors}
          />
        )
    }
  }

  return <div>{renderView()}</div>
}

export default BackTypes
