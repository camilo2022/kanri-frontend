import { useState, useEffect, useRef } from 'react'
import { useDispatch } from 'react-redux'
import ColorsService from '../../services/colors.service'
import List from './colors/List'
import Create from './colors/Create'
import Edit from './colors/Edit'
import AuditService from '../../services/audits.service'
import AuditTimeline from '@/components/AuditTimeline'

const Colors = () => {
  const dispatch = useDispatch()
  const [view, setView] = useState({ name: 'list', title: 'Listar Colores' })
  const [data, setData] = useState({})
  const [color, setColor] = useState({})
  const [loading, setLoading] = useState(false)
  const [errors, setErrors] = useState({})
  const [timeline, setTimeline] = useState({ audits: [], pagination: null })

  useEffect(() => {
    setLoading(true)
    setColor('')
    if (view.name === 'edit' && view.color?.id) {
      findColor(view.color.id)
    }
    if (view.name === 'list') {
      dispatch({ type: 'set', action: 'Listar Colores' })
    }
  }, [view])

  const changeView = (newView) => {
    setTimeline({ audits: [], pagination: null })
    setErrors({})
    dispatch({ type: 'set', action: newView.title })
    setLoading(true)
    setView(newView)
  }

  const fetchColorsRequest = useRef(0)

  const fetchColors = async (params) => {
    const request = ++fetchColorsRequest.current
    try {
      const response = await ColorsService.all(params)
      if (request !== fetchColorsRequest.current) return
      setData(response.data)
    } catch (error) {
      if (request !== fetchColorsRequest.current) return
      setErrors(error.error)
      throw error
    } finally {
      if (request === fetchColorsRequest.current) setLoading(false)
    }
  }

  const createColor = async (data) => {
    try {
      const response = await ColorsService.store(data)
      setErrors({})
      return response
    } catch (error) {
      setErrors(error.errors)
      throw error
    }
  }

  const editColor = async (id, data) => {
    try {
      const response = await ColorsService.update(id, data)
      setErrors({})
      return response
    } catch (error) {
      setErrors(error.errors)
      throw error
    }
  }

  const findColor = async (id) => {
    try {
      const response = await ColorsService.find(id)
      setColor(response.data.color)
      return response
    } catch (error) {
      throw error
    }
  }

  const deleteColor = async (id) => {
    try {
      const response = await ColorsService.destroy(id)
      return response
    } catch (error) {
      setErrors(error.error)
      throw error
    }
  }

  const restore = async (id) => {
    try {
      const response = await ColorsService.restore(id)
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
      const response = await AuditService.timeline('/colors', view.color.id, {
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
            onBack={() => changeView({ name: 'list', title: 'Listar Colores' })}
          />
        )
      case 'create':
        return <Create onChangeView={changeView} onSubmit={createColor} errors={errors} />

      case 'edit':
        return <Edit color={color} onChangeView={changeView} onSubmit={editColor} errors={errors} />

      default:
        return (
          <List
            data={data}
            loading={loading}
            fetchColors={fetchColors}
            onChangeView={changeView}
            deleteColor={deleteColor}
            restore={restore}
            errors={errors}
          />
        )
    }
  }

  return <div>{renderView()}</div>
}

export default Colors
