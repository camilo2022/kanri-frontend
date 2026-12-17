import { useState, useEffect, useRef } from 'react'
import { useDispatch } from 'react-redux'
import PermissionService from '../../services/permissions.service'
import RoleService from '../../services/roles.service'
import List from './permission/List'
import Create from './permission/Create'
import Edit from './permission/Edit'
import AuditService from '../../services/audits.service'
import AuditTimeline from '@/components/AuditTimeline'

const Permissions = () => {
  const dispatch = useDispatch()
  const [view, setView] = useState({ name: 'list', title: 'Listar Permisos' })
  const [data, setData] = useState({})
  const [permission, setPermission] = useState('')
  const [loading, setLoading] = useState(false)
  const [errors, setErrors] = useState({})
  const [timeline, setTimeline] = useState({ audits: [], pagination: null })
  const [roles, setRoles] = useState(null)

  useEffect(() => {
    setRoles(null)
    if (view.name === 'create') {
      allRoles()
    }
    if (view.name === 'edit') {
      findPermission(view.permission.id)
      allRoles()
    }
    setLoading(true)
    setPermission('')
    if (view.name === 'list') {
      dispatch({ type: 'set', action: 'Listar Permisos' })
    }
  }, [view])

  const changeView = (newView) => {
    setTimeline({ audits: [], pagination: null })
    setErrors({})
    dispatch({ type: 'set', action: newView.title })
    setLoading(true)
    setView(newView)
  }

  const fetchPermissionsRequest = useRef(0)

  const fetchPermissions = async (params) => {
    const request = ++fetchPermissionsRequest.current
    try {
      const response = await PermissionService.all(params)
      if (request !== fetchPermissionsRequest.current) return
      setData(response.data)
    } catch (error) {
      if (request !== fetchPermissionsRequest.current) return
      setErrors(error.error)
      throw error
    } finally {
      if (request === fetchPermissionsRequest.current) setLoading(false)
    }
  }

  const createPermission = async (data) => {
    try {
      const response = await PermissionService.store(data)
      setErrors({})
      return response
    } catch (error) {
      setErrors(error.errors)
      throw error
    }
  }

  const editPermission = async (id, data) => {
    try {
      const response = await PermissionService.update(id, data)
      setErrors({})
      return response
    } catch (error) {
      setErrors(error.errors)
      throw error
    }
  }

  const findPermission = async (id) => {
    try {
      const response = await PermissionService.find(id)
      setPermission(response.data.permission)
      return response
    } catch (error) {
      throw error
    }
  }

  const allRoles = async (params) => {
    setLoading(true)
    try {
      const response = await RoleService.all(params)
      setRoles(response.data.roles)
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
      const response = await AuditService.timeline(
        '/authorization/permissions',
        view.permission.id,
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
            onBack={() => changeView({ name: 'list', title: 'Listar Permisos' })}
          />
        )
      case 'create':
        return (
          <Create
            onChangeView={changeView}
            onSubmit={createPermission}
            errors={errors}
            roles={roles}
          />
        )

      case 'edit':
        return (
          <Edit
            roles={roles}
            permission={permission}
            onChangeView={changeView}
            onSubmit={editPermission}
            errors={errors}
          />
        )

      default:
        return (
          <List
            data={data}
            loading={loading}
            fetchPermissions={fetchPermissions}
            onChangeView={changeView}
            errors={errors}
          />
        )
    }
  }

  return <div>{renderView()}</div>
}

export default Permissions
