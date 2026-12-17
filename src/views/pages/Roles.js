import { useState, useEffect, useRef } from 'react'
import { useDispatch } from 'react-redux'
import RoleService from '../../services/roles.service'
import PermissionService from '../../services/permissions.service'
import List from './role/List'
import Edit from './role/Edit'
import Create from './role/Create'
import Show from './role/Show'
import AuditService from '../../services/audits.service'
import AuditTimeline from '@/components/AuditTimeline'

const Roles = () => {
  const dispatch = useDispatch()
  const [view, setView] = useState({ name: 'list', title: 'Listar Roles' })
  const [data, setData] = useState({})
  const [role, setRole] = useState('')
  const [permissions, setPermissions] = useState({})
  const [loading, setLoading] = useState(false)
  const [errors, setErrors] = useState({})
  const [timeline, setTimeline] = useState({ audits: [], pagination: null })

  useEffect(() => {
    if (view.name === 'show' && view.role?.id) {
      findRole(view.role.id)
    }
    setLoading(true)
    setRole('')
    if (view.name === 'list') {
      dispatch({ type: 'set', action: 'Listar Roles' })
    }
  }, [view])

  const changeView = (newView) => {
    setTimeline({ audits: [], pagination: null })
    setErrors({})
    dispatch({ type: 'set', action: newView.title })
    setLoading(true)
    setView(newView)
  }

  const fetchRolesRequest = useRef(0)

  const fetchRoles = async (params) => {
    const request = ++fetchRolesRequest.current
    try {
      const response = await RoleService.all(params)
      if (request !== fetchRolesRequest.current) return
      setData(response.data)
    } catch (error) {
      if (request !== fetchRolesRequest.current) return
      setErrors(error.error)
      throw error
    } finally {
      if (request === fetchRolesRequest.current) setLoading(false)
    }
  }

  const createRole = async (data) => {
    try {
      const response = await RoleService.store(data)
      setErrors({})
      return response
    } catch (error) {
      setErrors(error.errors)
      throw error
    }
  }

  const editRole = async (id, data) => {
    try {
      const response = await RoleService.update(id, data)
      setErrors({})
      return response
    } catch (error) {
      setErrors(error.errors)
      throw error
    }
  }

  const findRole = async (id) => {
    try {
      const response = await RoleService.find(id)
      setRole(response.data.role)
      return response
    } catch (error) {
      throw error
    }
  }

  const allPermissions = async (params) => {
    setLoading(true)
    try {
      const response = await PermissionService.all(params)
      setPermissions(response.data)
    } catch (error) {
      setErrors(error.error)
    } finally {
      setLoading(false)
    }
  }

  const fetchTimeline = async (page) => {
    try {
      setLoading(true)
      setErrors({})
      const response = await AuditService.timeline('/authorization/roles', view.rol.id, {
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
            onBack={() => changeView({ name: 'list', title: 'Listar Roles' })}
          />
        )
      case 'create':
        return <Create onChangeView={changeView} onSubmit={createRole} errors={errors} />

      case 'edit':
        return (
          <Edit role={view.rol} onChangeView={changeView} onSubmit={editRole} errors={errors} />
        )

      case 'show':
        return (
          <Show
            role={role}
            loading={loading}
            onChangeView={changeView}
            errors={errors}
            permissions={permissions}
            allPermissions={allPermissions}
          />
        )

      default:
        return (
          <List
            data={data}
            loading={loading}
            fetchRoles={fetchRoles}
            onChangeView={changeView}
            errors={errors}
          />
        )
    }
  }

  return <div>{renderView()}</div>
}

export default Roles
