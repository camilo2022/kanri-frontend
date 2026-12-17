import { useState, useEffect, useRef } from 'react'
import { useDispatch } from 'react-redux'
import RiskManagersService from '../../services/risk_managers.service'
import List from './riskManagers/List'
import Create from './riskManagers/Create'
import Edit from './riskManagers/Edit'
import AuditService from '../../services/audits.service'
import AuditTimeline from '@/components/AuditTimeline'

const RiskManagers = () => {
  const dispatch = useDispatch()
  const [view, setView] = useState({
    name: 'list',
    title: 'Listar Administradoras de Riegos',
  })
  const [data, setData] = useState({})
  const [riskManager, setRiskManager] = useState({})
  const [loading, setLoading] = useState(false)
  const [errors, setErrors] = useState({})
  const [timeline, setTimeline] = useState({ audits: [], pagination: null })

  useEffect(() => {
    if (view.name === 'edit' && view.risk_manager?.id) {
      findRiskManager(view.risk_manager.id)
    }
    setLoading(true)
    setRiskManager('')
    if (view.name === 'list') {
      dispatch({ type: 'set', action: 'Listar Administradoras de Riesgos' })
    }
  }, [view])

  const changeView = (newView) => {
    setTimeline({ audits: [], pagination: null })
    setErrors({})
    dispatch({ type: 'set', action: newView.title })
    setLoading(true)
    setView(newView)
  }

  const fetchRiskManagersRequest = useRef(0)

  const fetchRiskManagers = async (params) => {
    const request = ++fetchRiskManagersRequest.current
    try {
      const response = await RiskManagersService.all(params)
      if (request !== fetchRiskManagersRequest.current) return
      setData(response.data)
    } catch (error) {
      if (request !== fetchRiskManagersRequest.current) return
      setErrors(error.error)
      throw error
    } finally {
      if (request === fetchRiskManagersRequest.current) setLoading(false)
    }
  }

  const createRiskManager = async (data) => {
    try {
      const response = await RiskManagersService.store(data)
      setErrors({})
      return response
    } catch (error) {
      setErrors(error.errors)
      throw error
    }
  }

  const editRiskManager = async (id, data) => {
    try {
      const response = await RiskManagersService.update(id, data)
      setErrors({})
      return response
    } catch (error) {
      setErrors(error.errors)
      throw error
    }
  }

  const findRiskManager = async (id) => {
    try {
      const response = await RiskManagersService.find(id)
      setRiskManager(response.data.risk_manager)
      return response
    } catch (error) {
      throw error
    }
  }

  const deleteRiskManager = async (id) => {
    try {
      const response = await RiskManagersService.destroy(id)
      return response
    } catch (error) {
      setErrors(error.error)
      throw error
    }
  }

  const restore = async (id) => {
    try {
      const response = await RiskManagersService.restore(id)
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
      const response = await AuditService.timeline('/risk_managers', view.risk_manager.id, {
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
            onBack={() => changeView({ name: 'list', title: 'Listar Administradoras de Riegos' })}
          />
        )
      case 'create':
        return <Create onChangeView={changeView} onSubmit={createRiskManager} errors={errors} />

      case 'edit':
        return (
          <Edit
            riskManager={riskManager}
            onChangeView={changeView}
            onSubmit={editRiskManager}
            errors={errors}
          />
        )

      default:
        return (
          <List
            data={data}
            loading={loading}
            fetchRiskManagers={fetchRiskManagers}
            onChangeView={changeView}
            deleteRiskManager={deleteRiskManager}
            restore={restore}
            errors={errors}
          />
        )
    }
  }

  return <div>{renderView()}</div>
}

export default RiskManagers
