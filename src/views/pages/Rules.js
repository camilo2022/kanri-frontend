import { useState, useEffect, useRef } from 'react'
import { useDispatch } from 'react-redux'
import RulesService from '../../services/rules.service'
import ProcessesService from '../../services/processes.service'
import CatalogsService from '../../services/catalogs.service'
import List from './rules/List'
import Create from './rules/Create'
import Edit from './rules/Edit'
import AuditService from '../../services/audits.service'
import AuditTimeline from '@/components/AuditTimeline'

const Rules = () => {
  const dispatch = useDispatch()
  const [view, setView] = useState({ name: 'list', title: 'Listar Reglas' })
  const [data, setData] = useState({})
  const [rule, setRule] = useState({})
  const [loading, setLoading] = useState(false)
  const [errors, setErrors] = useState({})
  const [timeline, setTimeline] = useState({ audits: [], pagination: null })
  const [models, setModels] = useState([])
  const [processes, setProcesses] = useState([])
  const [item, setItem] = useState({})

  useEffect(() => {
    setLoading(true)
    setRule('')
    if (view.name === 'create') {
      setItem(null)
      setModels(null)
      setProcesses(null)
      fetchRules()
      fetchProcesses({ in_production_order: true })
    }
    if (view.name === 'edit' && view.rule?.id) {
      setProcesses(null)
      find(view.rule.id)
      fetchProcesses({ in_production_order: true })
    }
    /*
      if (view.name === 'list') {
      dispatch({ type: 'set', action: 'Listar Tipos de Trasero' })
    }*/
  }, [view])

  const changeView = (newView) => {
    setTimeline({ audits: [], pagination: null })
    setErrors({})
    dispatch({ type: 'set', action: newView.title })
    setLoading(true)
    setView(newView)
  }

  const fetchRulesRequest = useRef(0)

  const fetchRules = async (params) => {
    const request = ++fetchRulesRequest.current
    try {
      const response = await RulesService.all(params)
      if (request !== fetchRulesRequest.current) return
      setData(response.data)
      setItem(response.data.item)
      setModels(response.data.model_types)
    } catch (error) {
      if (request !== fetchRulesRequest.current) return
      setErrors(error.error)
      throw error
    } finally {
      if (request === fetchRulesRequest.current) setLoading(false)
    }
  }

  const setting = async (id, data) => {
    try {
      const response = await RulesService.setting(id, data)
      return response
    } catch (error) {
      setErrors(error.error)
      throw error
    }
  }

  const store = async (data) => {
    try {
      const response = await RulesService.store(data)
      setErrors({})
      return response
    } catch (error) {
      setErrors(error.errors)
      throw error
    }
  }

  const fetchProcessesRequest = useRef(0)

  const fetchProcesses = async (params) => {
    const request = ++fetchProcessesRequest.current
    try {
      const response = await ProcessesService.all(params)
      if (request !== fetchProcessesRequest.current) return
      setData(response.data)
      setProcesses(response.data.processes)
    } catch (error) {
      if (request !== fetchProcessesRequest.current) return
      setErrors(error.error)
      throw error
    } finally {
      if (request === fetchProcessesRequest.current) setLoading(false)
    }
  }

  const find = async (id) => {
    try {
      const response = await RulesService.find(id)
      setRule(response.data.rule)
      return response
    } catch (error) {
      throw error
    }
  }

  const update = async (id, data) => {
    try {
      const response = await RulesService.update(id, data)
      setErrors({})
      return response
    } catch (error) {
      setErrors(error.errors)
      throw error
    }
  }

  const destroy = async (id) => {
    try {
      const response = await RulesService.destroy(id)
      return response
    } catch (error) {
      setErrors(error.error)
      throw error
    }
  }

  const restore = async (id) => {
    try {
      const response = await RulesService.restore(id)
      return response
    } catch (error) {
      setErrors(error.error)
      throw error
    }
  }

  const fetchCatalog = (url, params) => CatalogsService.fetchByUrl(url, params)

  const fetchTimeline = async (page) => {
    try {
      setLoading(true)
      setErrors({})
      const response = await AuditService.timeline('/rules', view.rule.id, {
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
            onBack={() => changeView({ name: 'list', title: 'Listar Reglas' })}
          />
        )
      case 'create':
        return (
          <Create
            fetchCatalog={fetchCatalog}
            onChangeView={changeView}
            onSubmit={store}
            errors={errors}
            processes={processes}
            item={item}
            models={models}
          />
        )

      case 'edit':
        return (
          <Edit
            fetchCatalog={fetchCatalog}
            rule={rule}
            onChangeView={changeView}
            onSubmit={update}
            errors={errors}
            processes={processes}
            item={item}
            models={models}
          />
        )

      default:
        return (
          <List
            data={data}
            loading={loading}
            fetchRules={fetchRules}
            onChangeView={changeView}
            destroy={destroy}
            restore={restore}
            item={item}
            models={models}
            setting={setting}
          />
        )
    }
  }

  return <div>{renderView()}</div>
}

export default Rules
