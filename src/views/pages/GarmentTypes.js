import { useState, useEffect, useRef } from 'react'
import { useDispatch } from 'react-redux'
import GarmentTypesService from '../../services/garment_types.service'
import List from './garmentTypes/List'
import Create from './garmentTypes/Create'
import Edit from './garmentTypes/Edit'
import AuditService from '../../services/audits.service'
import AuditTimeline from '@/components/AuditTimeline'

const GarmentTypes = () => {
  const dispatch = useDispatch()
  const [view, setView] = useState({ name: 'list', title: 'Listar Tipos de Prenda' })
  const [data, setData] = useState({})
  const [garmentType, setGarmentType] = useState({})
  const [loading, setLoading] = useState(false)
  const [errors, setErrors] = useState({})
  const [timeline, setTimeline] = useState({ audits: [], pagination: null })

  useEffect(() => {
    if (view.name === 'edit' && view.garment_type?.id) {
      findGarmentType(view.garment_type.id)
    }
    setLoading(true)
    setGarmentType('')
    if (view.name === 'list') {
      dispatch({ type: 'set', action: 'Listar Tipos de Prenda' })
    }
  }, [view])

  const changeView = (newView) => {
    setTimeline({ audits: [], pagination: null })
    setErrors({})
    dispatch({ type: 'set', action: newView.title })
    setLoading(true)
    setView(newView)
  }

  const fetchGarmentTypesRequest = useRef(0)

  const fetchGarmentTypes = async (params) => {
    const request = ++fetchGarmentTypesRequest.current
    try {
      const response = await GarmentTypesService.all(params)
      if (request !== fetchGarmentTypesRequest.current) return
      setData(response.data)
    } catch (error) {
      if (request !== fetchGarmentTypesRequest.current) return
      setErrors(error.error)
      throw error
    } finally {
      if (request === fetchGarmentTypesRequest.current) setLoading(false)
    }
  }

  const createGarmentType = async (data) => {
    try {
      const response = await GarmentTypesService.store(data)
      setErrors({})
      return response
    } catch (error) {
      setErrors(error.errors)
      throw error
    }
  }

  const editGarmentType = async (id, data) => {
    try {
      const response = await GarmentTypesService.update(id, data)
      setErrors({})
      return response
    } catch (error) {
      setErrors(error.errors)
      throw error
    }
  }

  const findGarmentType = async (id) => {
    try {
      const response = await GarmentTypesService.find(id)
      setGarmentType(response.data.garment_type)
      return response
    } catch (error) {
      throw error
    }
  }

  const deleteGarmentType = async (id) => {
    try {
      const response = await GarmentTypesService.destroy(id)
      return response
    } catch (error) {
      setErrors(error.error)
      throw error
    }
  }

  const restore = async (id) => {
    try {
      const response = await GarmentTypesService.restore(id)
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
        '/typification/garment_types',
        view.garment_type.id,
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
            onBack={() => changeView({ name: 'list', title: 'Listar Tipos de Prenda' })}
          />
        )
      case 'create':
        return <Create onChangeView={changeView} onSubmit={createGarmentType} errors={errors} />

      case 'edit':
        return (
          <Edit
            garment_type={garmentType}
            onChangeView={changeView}
            onSubmit={editGarmentType}
            errors={errors}
          />
        )

      default:
        return (
          <List
            data={data}
            loading={loading}
            fetchGarmentTypes={fetchGarmentTypes}
            onChangeView={changeView}
            deleteGarmentType={deleteGarmentType}
            restore={restore}
            errors={errors}
          />
        )
    }
  }

  return <div>{renderView()}</div>
}

export default GarmentTypes
