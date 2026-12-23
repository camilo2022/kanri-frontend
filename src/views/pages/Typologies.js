import { useState, useEffect, useRef } from 'react'
import { useDispatch } from 'react-redux'
import TypologiesService from '../../services/typologies.service'
import ProcessesService from '../../services/processes.service'
import List from './typologies/List'
import Create from './typologies/Create'
import Edit from './typologies/Edit'
import AuditService from '../../services/audits.service'
import AuditTimeline from '@/components/AuditTimeline'

const Typologies = () => {
  const dispatch = useDispatch()
  const [view, setView] = useState({ name: 'list', title: 'Listar Tipologías' })
  const [data, setData] = useState()
  const [typology, setTypology] = useState({})
  const [loading, setLoading] = useState(false)
  const [errors, setErrors] = useState({})
  const [timeline, setTimeline] = useState({ audits: [], pagination: null })
  const [processes, setProcesses] = useState()

  useEffect(() => {
    setLoading(true)
    setTypology('')
    setProcesses(null)
    fetchProcesses()
    if (view.name === 'list') {
      dispatch({ type: 'set', action: 'Listar Tipologías' })
    }
    if (view.name === 'edit' && view.typology?.id) {
      findTypology(view.typology.id)
    }
  }, [view])

  const changeView = (newView) => {
    setTimeline({ audits: [], pagination: null })
    setErrors({})
    dispatch({ type: 'set', action: newView.title })
    setLoading(true)
    setView(newView)
  }

  const fetchProcesses = async (params) => {
    try {
      const response = await ProcessesService.all(params)
      setProcesses(response.data.processes)
    } catch (error) {
      setErrors(error.error)
      throw error
    }
  }

  const fetchTypologiesRequest = useRef(0)

  const fetchTypologies = async (params) => {
    const request = ++fetchTypologiesRequest.current
    try {
      const response = await TypologiesService.all(params)
      if (request !== fetchTypologiesRequest.current) return
      setData(response.data)
    } catch (error) {
      if (request !== fetchTypologiesRequest.current) return
      setErrors(error.error)
      throw error
    } finally {
      if (request === fetchTypologiesRequest.current) setLoading(false)
    }
  }

  const createTypology = async (data) => {
    try {
      const response = await TypologiesService.store(data)
      setErrors({})
      return response
    } catch (error) {
      setErrors(error.errors)
      throw error
    }
  }

  const editTypology = async (id, data) => {
    try {
      const response = await TypologiesService.update(id, data)
      setErrors({})
      return response
    } catch (error) {
      setErrors(error.errors)
      throw error
    }
  }

  const findTypology = async (id) => {
    try {
      const response = await TypologiesService.find(id)
      setTypology(response.data.typology)
      return response
    } catch (error) {
      throw error
    }
  }

  const deleteTypology = async (id) => {
    try {
      const response = await TypologiesService.destroy(id)
      return response
    } catch (error) {
      setErrors(error.error)
      throw error
    }
  }

  const restore = async (id) => {
    try {
      const response = await TypologiesService.restore(id)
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
      const response = await AuditService.timeline('/typification/typologies', view.typology.id, {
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
            onBack={() => changeView({ name: 'list', title: 'Listar Tipologías' })}
          />
        )
      case 'create':
        return (
          <Create
            onChangeView={changeView}
            onSubmit={createTypology}
            errors={errors}
            processes={processes}
          />
        )

      case 'edit':
        return (
          <Edit
            typology={typology}
            onChangeView={changeView}
            onSubmit={editTypology}
            errors={errors}
            processes={processes}
          />
        )

      default:
        return (
          <List
            errors={errors}
            data={data}
            loading={loading}
            fetchTypologies={fetchTypologies}
            onChangeView={changeView}
            deleteTypology={deleteTypology}
            restore={restore}
          />
        )
    }
  }

  return <div>{renderView()}</div>
}

export default Typologies
