import { useState, useEffect, useRef } from 'react'
import { useDispatch } from 'react-redux'
import ModuleService from '../../services/modules.service'
import RoleService from '../../services/roles.service'
import List from './module/List'
import Edit from './module/Edit'
import Create from './module/Create'
import Submodules from './Submodules'
import AuditService from '../../services/audits.service'
import AuditTimeline from '@/components/AuditTimeline'

const Modules = () => {
  const dispatch = useDispatch()
  const [view, setView] = useState({ name: 'list', title: 'Listar Módulos' })
  const [data, setData] = useState({})
  const [module, setModule] = useState({})
  const [loading, setLoading] = useState(false)
  const [errors, setErrors] = useState({})
  const [timeline, setTimeline] = useState({ audits: [], pagination: null })
  const [roles, setRoles] = useState(null)

  useEffect(() => {
    if (view.name === 'show' && view.module?.id) {
      findModule(view.module.id)
    }
    if (view.name === 'create' || view.name === 'edit') {
      allRoles()
    }
    setLoading(true)
    setModule('')
    if (view.name === 'list') {
      dispatch({ type: 'set', action: 'Listar Módulos' })
    }
  }, [view])

  const changeView = (newView) => {
    setTimeline({ audits: [], pagination: null })
    setErrors({})
    dispatch({ type: 'set', action: newView.title })
    setLoading(true)
    setView(newView)
  }

  const fetchModulesRequest = useRef(0)

  const fetchModules = async (params) => {
    const request = ++fetchModulesRequest.current
    try {
      const response = await ModuleService.all(params)
      if (request !== fetchModulesRequest.current) return
      setData(response.data)
    } catch (error) {
      if (request !== fetchModulesRequest.current) return
      setErrors(error.error)
      throw error
    } finally {
      if (request === fetchModulesRequest.current) setLoading(false)
    }
  }

  const createModule = async (data) => {
    try {
      const response = await ModuleService.store(data)
      setErrors({})
      return response
    } catch (error) {
      setErrors(error.errors)
      throw error
    }
  }

  const editModule = async (id, data) => {
    try {
      const response = await ModuleService.update(id, data)
      setErrors({})
      return response
    } catch (error) {
      setErrors(error.errors)
      throw error
    }
  }

  const findModule = async (id) => {
    try {
      const response = await ModuleService.find(id)
      setModule(response.data.module)
      return response
    } catch (error) {
      throw error
    }
  }

  const deleteModule = async (id) => {
    try {
      const response = await ModuleService.destroy(id)
      return response
    } catch (error) {
      setErrors(error.error)
      throw error
    }
  }

  const restore = async (id) => {
    try {
      const response = await ModuleService.restore(id)
      return response
    } catch (error) {
      setErrors(error.error)
      throw error
    }
  }

  const allRoles = async () => {
    try {
      const response = await RoleService.all()
      setRoles(response.data.roles)
    } catch (error) {
      setErrors(error.error)
    }
  }

  const fetchTimeline = async (page) => {
    try {
      setLoading(true)
      setErrors({})
      const response = await AuditService.timeline('/navegation/modules', view.module.id, {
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
            onBack={() => changeView({ name: 'list', title: 'Listar Módulos' })}
          />
        )
      case 'create':
        return (
          <Create onChangeView={changeView} onSubmit={createModule} errors={errors} roles={roles} />
        )

      case 'edit':
        return (
          <Edit
            module={view.module}
            onChangeView={changeView}
            onSubmit={editModule}
            errors={errors}
            roles={roles}
          />
        )

      case 'show':
        return <Submodules module={module} />

      default:
        return (
          <List
            data={data}
            loading={loading}
            fetchModules={fetchModules}
            onChangeView={changeView}
            deleteModule={deleteModule}
            restore={restore}
            errors={errors}
          />
        )
    }
  }

  return <div>{renderView()}</div>
}

export default Modules
