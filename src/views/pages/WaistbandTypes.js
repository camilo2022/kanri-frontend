import { useState, useEffect, useRef } from 'react'
import { useDispatch } from 'react-redux'
import WaistbandTypesService from '../../services/waistband_types.service'
import List from './waistbandTypes/List'
import Create from './waistbandTypes/Create'
import Edit from './waistbandTypes/Edit'
import AuditService from '../../services/audits.service'
import AuditTimeline from '@/components/AuditTimeline'

const WaistbandTypes = () => {
  const dispatch = useDispatch()
  const [view, setView] = useState({ name: 'list', title: 'Listar Tipos de Pretina' })
  const [data, setData] = useState({})
  const [waistbandType, setWaistbandType] = useState({})
  const [loading, setLoading] = useState(false)
  const [errors, setErrors] = useState({})
  const [timeline, setTimeline] = useState({ audits: [], pagination: null })

  useEffect(() => {
    if (view.name === 'edit' && view.waistband_type?.id) {
      findWaistbandType(view.waistband_type.id)
    }
    setLoading(true)
    setWaistbandType('')
    if (view.name === 'list') {
      dispatch({ type: 'set', action: 'Listar Tipos de Pretina' })
    }
  }, [view])

  const changeView = (newView) => {
    setTimeline({ audits: [], pagination: null })
    setErrors({})
    dispatch({ type: 'set', action: newView.title })
    setLoading(true)
    setView(newView)
  }

  const fetchWaistbandTypesRequest = useRef(0)

  const fetchWaistbandTypes = async (params) => {
    const request = ++fetchWaistbandTypesRequest.current
    try {
      const response = await WaistbandTypesService.all(params)
      if (request !== fetchWaistbandTypesRequest.current) return
      setData(response.data)
    } catch (error) {
      if (request !== fetchWaistbandTypesRequest.current) return
      setErrors(error.error)
      throw error
    } finally {
      if (request === fetchWaistbandTypesRequest.current) setLoading(false)
    }
  }

  const createWaistbandType = async (data) => {
    try {
      const response = await WaistbandTypesService.store(data)
      setErrors({})
      return response
    } catch (error) {
      setErrors(error.errors)
      throw error
    }
  }

  const editWaistbandType = async (id, data) => {
    try {
      const response = await WaistbandTypesService.update(id, data)
      setErrors({})
      return response
    } catch (error) {
      setErrors(error.errors)
      throw error
    }
  }

  const findWaistbandType = async (id) => {
    try {
      const response = await WaistbandTypesService.find(id)
      setWaistbandType(response.data.waistband_type)
      return response
    } catch (error) {
      throw error
    }
  }

  const deleteWaistbandType = async (id) => {
    try {
      const response = await WaistbandTypesService.destroy(id)
      return response
    } catch (error) {
      setErrors(error.error)
      throw error
    }
  }

  const restore = async (id) => {
    try {
      const response = await WaistbandTypesService.restore(id)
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
        '/typification/waistband_types',
        view.waistband_type.id,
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
            onBack={() => changeView({ name: 'list', title: 'Listar Tipos de Pretina' })}
          />
        )
      case 'create':
        return <Create onChangeView={changeView} onSubmit={createWaistbandType} errors={errors} />

      case 'edit':
        return (
          <Edit
            waistband_type={waistbandType}
            onChangeView={changeView}
            onSubmit={editWaistbandType}
            errors={errors}
          />
        )

      default:
        return (
          <List
            data={data}
            loading={loading}
            fetchWaistbandTypes={fetchWaistbandTypes}
            onChangeView={changeView}
            deleteWaistbandType={deleteWaistbandType}
            restore={restore}
            errors={errors}
          />
        )
    }
  }

  return <div>{renderView()}</div>
}

export default WaistbandTypes
