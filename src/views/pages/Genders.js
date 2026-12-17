import { useState, useEffect, useRef } from 'react'
import { useDispatch } from 'react-redux'
import GendersService from '../../services/genders.service'
import List from './genders/List'
import Create from './genders/Create'
import Edit from './genders/Edit'
import AuditService from '../../services/audits.service'
import AuditTimeline from '@/components/AuditTimeline'

const Genders = () => {
  const dispatch = useDispatch()
  const [view, setView] = useState({ name: 'list', title: 'Listar Géneros' })
  const [data, setData] = useState({})
  const [gender, setGender] = useState({})
  const [loading, setLoading] = useState(false)
  const [errors, setErrors] = useState({})
  const [timeline, setTimeline] = useState({ audits: [], pagination: null })

  useEffect(() => {
    if (view.name === 'edit' && view.gender?.id) {
      findGender(view.gender.id)
    }
    setLoading(true)
    setGender('')
    if (view.name === 'list') {
      dispatch({ type: 'set', action: 'Listar Géneros' })
    }
  }, [view])

  const changeView = (newView) => {
    setTimeline({ audits: [], pagination: null })
    setErrors({})
    dispatch({ type: 'set', action: newView.title })
    setLoading(true)
    setView(newView)
  }

  const fetchGendersRequest = useRef(0)

  const fetchGenders = async (params) => {
    const request = ++fetchGendersRequest.current
    try {
      const response = await GendersService.all(params)
      if (request !== fetchGendersRequest.current) return
      setData(response.data)
    } catch (error) {
      if (request !== fetchGendersRequest.current) return
      setErrors(error.error)
      throw error
    } finally {
      if (request === fetchGendersRequest.current) setLoading(false)
    }
  }

  const createGender = async (data) => {
    try {
      const response = await GendersService.store(data)
      setErrors({})
      return response
    } catch (error) {
      setErrors(error.errors)
      throw error
    }
  }

  const editGender = async (id, data) => {
    try {
      const response = await GendersService.update(id, data)
      setErrors({})
      return response
    } catch (error) {
      setErrors(error.errors)
      throw error
    }
  }

  const findGender = async (id) => {
    try {
      const response = await GendersService.find(id)
      setGender(response.data.gender)
      return response
    } catch (error) {
      throw error
    }
  }

  const deleteGender = async (id) => {
    try {
      const response = await GendersService.destroy(id)
      return response
    } catch (error) {
      setErrors(error.error)
      throw error
    }
  }

  const restore = async (id) => {
    try {
      const response = await GendersService.restore(id)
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
      const response = await AuditService.timeline('/genders', view.gender.id, {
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
            onBack={() => changeView({ name: 'list', title: 'Listar Géneros' })}
          />
        )
      case 'create':
        return <Create onChangeView={changeView} onSubmit={createGender} errors={errors} />

      case 'edit':
        return (
          <Edit gender={gender} onChangeView={changeView} onSubmit={editGender} errors={errors} />
        )

      default:
        return (
          <List
            data={data}
            loading={loading}
            fetchGenders={fetchGenders}
            onChangeView={changeView}
            deleteGender={deleteGender}
            restore={restore}
            errors={errors}
          />
        )
    }
  }

  return <div>{renderView()}</div>
}

export default Genders
