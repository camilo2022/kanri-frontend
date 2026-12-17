import { useState, useEffect, useRef } from 'react'
import { useDispatch } from 'react-redux'
import PersonTypesService from '../../services/person_types.service'
import List from './personTypes/List'
import Create from './personTypes/Create'
import Edit from './personTypes/Edit'
import DocumentTypes from './DocumentTypes'
import AuditService from '../../services/audits.service'
import AuditTimeline from '@/components/AuditTimeline'

const PersonTypes = () => {
  const dispatch = useDispatch()
  const [view, setView] = useState({ name: 'list', title: 'Listar Tipos de Persona' })
  const [data, setData] = useState({})
  const [personType, setPersonType] = useState({})
  const [loading, setLoading] = useState(false)
  const [errors, setErrors] = useState({})
  const [timeline, setTimeline] = useState({ audits: [], pagination: null })

  useEffect(() => {
    setLoading(true)
    setPersonType('')
    if (view.name === 'list') {
      dispatch({ type: 'set', action: 'Listar Tipos de Persona' })
    }
    if (view.name === 'edit' && view.person_type?.id) {
      findPersonType(view.person_type.id)
    }
    if (view.name === 'show' && view.person_type?.id) {
      findPersonType(view.person_type.id)
    }
  }, [view])

  const changeView = (newView) => {
    setTimeline({ audits: [], pagination: null })
    setErrors({})
    dispatch({ type: 'set', action: newView.title })
    setLoading(true)
    setView(newView)
  }

  const fetchPersonTypesRequest = useRef(0)

  const fetchPersonTypes = async (params) => {
    const request = ++fetchPersonTypesRequest.current
    try {
      const response = await PersonTypesService.all(params)
      if (request !== fetchPersonTypesRequest.current) return
      setData(response.data)
    } catch (error) {
      if (request !== fetchPersonTypesRequest.current) return
      setErrors(error.error)
      throw error
    } finally {
      if (request === fetchPersonTypesRequest.current) setLoading(false)
    }
  }

  const createPersonType = async (data) => {
    try {
      const response = await PersonTypesService.store(data)
      setErrors({})
      return response
    } catch (error) {
      setErrors(error.errors)
      throw error
    }
  }

  const editPersonType = async (id, data) => {
    try {
      const response = await PersonTypesService.update(id, data)
      setErrors({})
      return response
    } catch (error) {
      setErrors(error.errors)
      throw error
    }
  }

  const findPersonType = async (id) => {
    try {
      const response = await PersonTypesService.find(id)
      setPersonType(response.data.person_type)
      return response
    } catch (error) {
      throw error
    }
  }

  const deletePersonType = async (id) => {
    try {
      const response = await PersonTypesService.destroy(id)
      return response
    } catch (error) {
      setErrors(error.error)
      throw error
    }
  }

  const restore = async (id) => {
    try {
      const response = await PersonTypesService.restore(id)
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
        '/typification/person_types',
        view.person_type.id,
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
            onBack={() => changeView({ name: 'list', title: 'Listar Tipos de Persona' })}
          />
        )
      case 'create':
        return <Create onChangeView={changeView} onSubmit={createPersonType} errors={errors} />

      case 'edit':
        return (
          <Edit
            person_type={personType}
            onChangeView={changeView}
            onSubmit={editPersonType}
            errors={errors}
          />
        )

      case 'show':
        return <DocumentTypes person_type_id={personType.id} />

      default:
        return (
          <List
            errors={errors}
            data={data}
            loading={loading}
            fetchPersonTypes={fetchPersonTypes}
            onChangeView={changeView}
            deletePersonType={deletePersonType}
            restore={restore}
          />
        )
    }
  }

  return <div>{renderView()}</div>
}

export default PersonTypes
