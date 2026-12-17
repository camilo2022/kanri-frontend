import { useState, useEffect, useRef } from 'react'
import { useDispatch } from 'react-redux'
import BloodTypesService from '../../services/blood_types.service'
import List from './bloodTypes/List'
import Create from './bloodTypes/Create'
import Edit from './bloodTypes/Edit'
import AuditService from '../../services/audits.service'
import AuditTimeline from '@/components/AuditTimeline'

const BloodTypes = () => {
  const dispatch = useDispatch()
  const [view, setView] = useState({ name: 'list', title: 'Listar Tipos de Sangre' })
  const [data, setData] = useState({})
  const [bloodType, setBloodType] = useState({})
  const [loading, setLoading] = useState(false)
  const [errors, setErrors] = useState({})
  const [timeline, setTimeline] = useState({ audits: [], pagination: null })

  useEffect(() => {
    if (view.name === 'edit' && view.blood_type?.id) {
      findBloodType(view.blood_type.id)
    }
    setLoading(true)
    setBloodType('')
    if (view.name === 'list') {
      dispatch({ type: 'set', action: 'Listar Tipos de Sangre' })
    }
  }, [view])

  const changeView = (newView) => {
    setTimeline({ audits: [], pagination: null })
    setErrors({})
    dispatch({ type: 'set', action: newView.title })
    setLoading(true)
    setView(newView)
  }

  const fetchBloodTypesRequest = useRef(0)

  const fetchBloodTypes = async (params) => {
    const request = ++fetchBloodTypesRequest.current
    try {
      const response = await BloodTypesService.all(params)
      if (request !== fetchBloodTypesRequest.current) return
      setData(response.data)
    } catch (error) {
      if (request !== fetchBloodTypesRequest.current) return
      setErrors(error.error)
      throw error
    } finally {
      if (request === fetchBloodTypesRequest.current) setLoading(false)
    }
  }

  const createBloodType = async (data) => {
    try {
      const response = await BloodTypesService.store(data)
      setErrors({})
      return response
    } catch (error) {
      setErrors(error.errors)
      throw error
    }
  }

  const editBloodType = async (id, data) => {
    try {
      const response = await BloodTypesService.update(id, data)
      setErrors({})
      return response
    } catch (error) {
      setErrors(error.errors)
      throw error
    }
  }

  const findBloodType = async (id) => {
    try {
      const response = await BloodTypesService.find(id)
      setBloodType(response.data.blood_type)
      return response
    } catch (error) {
      throw error
    }
  }

  const deleteBloodType = async (id) => {
    try {
      const response = await BloodTypesService.destroy(id)
      return response
    } catch (error) {
      setErrors(error.error)
      throw error
    }
  }

  const restore = async (id) => {
    try {
      const response = await BloodTypesService.restore(id)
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
        '/typification/blood_types',
        view.blood_type.id,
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
            onBack={() => changeView({ name: 'list', title: 'Listar Tipos de Sangre' })}
          />
        )
      case 'create':
        return <Create onChangeView={changeView} onSubmit={createBloodType} errors={errors} />

      case 'edit':
        return (
          <Edit
            bloodType={bloodType}
            onChangeView={changeView}
            onSubmit={editBloodType}
            errors={errors}
          />
        )

      default:
        return (
          <List
            data={data}
            loading={loading}
            fetchBloodTypes={fetchBloodTypes}
            onChangeView={changeView}
            deleteBloodType={deleteBloodType}
            restore={restore}
            errors={errors}
          />
        )
    }
  }

  return <div>{renderView()}</div>
}

export default BloodTypes
