import { useState, useEffect, useRef } from 'react'
import { useDispatch } from 'react-redux'
import SizesService from '../../services/sizes.service'
import List from './sizes/List'
import Create from './sizes/Create'
import Edit from './sizes/Edit'
import AuditService from '../../services/audits.service'
import AuditTimeline from '@/components/AuditTimeline'

const Sizes = () => {
  const dispatch = useDispatch()
  const [view, setView] = useState({ name: 'list', title: 'Listar Tallas' })
  const [data, setData] = useState({})
  const [size, setSize] = useState({})
  const [loading, setLoading] = useState(false)
  const [errors, setErrors] = useState({})
  const [timeline, setTimeline] = useState({ audits: [], pagination: null })

  useEffect(() => {
    if (view.name === 'edit' && view.size?.id) {
      findSize(view.size.id)
    }
    setLoading(true)
    setSize('')
    if (view.name === 'list') {
      dispatch({ type: 'set', action: 'Listar Tallas' })
    }
  }, [view])

  const changeView = (newView) => {
    setTimeline({ audits: [], pagination: null })
    setErrors({})
    dispatch({ type: 'set', action: newView.title })
    setLoading(true)
    setView(newView)
  }

  const fetchSizesRequest = useRef(0)

  const fetchSizes = async (params) => {
    const request = ++fetchSizesRequest.current
    try {
      const response = await SizesService.all(params)
      if (request !== fetchSizesRequest.current) return
      setData(response.data)
    } catch (error) {
      if (request !== fetchSizesRequest.current) return
      setErrors(error.error)
      throw error
    } finally {
      if (request === fetchSizesRequest.current) setLoading(false)
    }
  }

  const createSize = async (data) => {
    try {
      const response = await SizesService.store(data)
      setErrors({})
      return response
    } catch (error) {
      setErrors(error.errors)
      throw error
    }
  }

  const editSize = async (id, data) => {
    try {
      const response = await SizesService.update(id, data)
      setErrors({})
      return response
    } catch (error) {
      setErrors(error.errors)
      throw error
    }
  }

  const settingSizes = async (id, data) => {
    try {
      const response = await SizesService.setting(id, data)
      setErrors({})
      return response
    } catch (error) {
      setErrors(error.errors)
      throw error
    }
  }

  const findSize = async (id) => {
    try {
      const response = await SizesService.find(id)
      setSize(response.data.size)
      return response
    } catch (error) {
      throw error
    }
  }

  const deleteSize = async (id) => {
    try {
      const response = await SizesService.destroy(id)
      return response
    } catch (error) {
      setErrors(error.error)
      throw error
    }
  }

  const restore = async (id) => {
    try {
      const response = await SizesService.restore(id)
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
      const response = await AuditService.timeline('/sizes', view.size.id, {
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
            onBack={() => changeView({ name: 'list', title: 'Listar Tallas' })}
          />
        )
      case 'create':
        return <Create onChangeView={changeView} onSubmit={createSize} errors={errors} />

      case 'edit':
        return <Edit size={size} onChangeView={changeView} onSubmit={editSize} errors={errors} />

      default:
        return (
          <List
            data={data}
            loading={loading}
            fetchSizes={fetchSizes}
            onChangeView={changeView}
            deleteSize={deleteSize}
            restore={restore}
            settingSizes={settingSizes}
            errors={errors}
          />
        )
    }
  }

  return <div>{renderView()}</div>
}

export default Sizes
