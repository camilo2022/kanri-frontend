import { useState, useEffect, useRef } from 'react'
import { useDispatch } from 'react-redux'
import AuditService from '../../services/audits.service'
import UserService from '../../services/users.service'
import RoleService from '../../services/roles.service'
import EmployeesService from '../../services/employees.service'
import ProcessesService from '../../services/processes.service'
import List from './user/List'
import Create from './user/Create'
import Edit from './user/Edit'
import AuditTimeline from '@/components/AuditTimeline'
import ManagementPermissions from './user/ManagementPermissions'
import ManagementWorkflow from './user/ManagementWorkflow'

const Users = () => {
  const dispatch = useDispatch()
  const [view, setView] = useState({ name: 'list', title: 'Listar Usuario', user: null })
  const [data, setData] = useState({})
  const [roles, setRoles] = useState({})
  const [processes, setProcesses] = useState({})
  const [employees, setEmployees] = useState({})
  const [user, setUser] = useState()
  const [loading, setLoading] = useState(false)
  const [errors, setErrors] = useState({})
  const [timeline, setTimeline] = useState({ audits: [], pagination: null })

  useEffect(() => {
    setLoading(true)
    setUser('')
    setTimeline({ audits: [], pagination: null })
    if (view.name === 'management_permissions' && view.user?.id) {
      findUser(view.user.id)
      allRoles()
    }
    if (view.name === 'management_processes' && view.user?.id) {
      findUser(view.user.id)
      allProcesses()
    }
    if (view.name === 'create') {
      allEmployees({ with_user: false })
    }
    if (view.name === 'edit' && view.user?.id) {
      findUser(view.user.id)
    }
    if (view.name === 'list') {
      dispatch({ type: 'set', action: 'Listar Usuarios' })
    }
  }, [view])

  const changeView = (newView) => {
    setErrors({})
    setLoading(true)
    setView(newView)
    dispatch({ type: 'set', action: newView.title })
  }

  const fetchUsersRequest = useRef(0)

  const fetchUsers = async (params) => {
    const request = ++fetchUsersRequest.current
    try {
      const response = await UserService.all(params)
      if (request !== fetchUsersRequest.current) return
      setData(response.data)
    } catch (error) {
      if (request !== fetchUsersRequest.current) return
      setErrors(error.error)
      throw error
    } finally {
      if (request === fetchUsersRequest.current) setLoading(false)
    }
  }

  const createUser = async (data) => {
    try {
      const response = await UserService.store(data)
      setErrors({})
      return response
    } catch (error) {
      setErrors(error.errors)
      throw error
    }
  }

  const editUser = async (id, data) => {
    try {
      const response = await UserService.update(id, data)
      setErrors({})
      return response
    } catch (error) {
      setErrors(error.errors)
      throw error
    }
  }

  const findUser = async (id) => {
    try {
      const response = await UserService.find(id)
      setUser(response.data.user)
      return response
    } catch (error) {
      throw error
    }
  }

  const deleteUser = async (id) => {
    try {
      const response = await UserService.destroy(id)
      return response
    } catch (error) {
      throw error
    }
  }

  const restore = async (id) => {
    try {
      const response = await UserService.restore(id)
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

  const allEmployees = async (params) => {
    setLoading(true)
    try {
      const response = await EmployeesService.all(params)
      setEmployees(response.data.employees)
    } catch (error) {
      setErrors(error.error)
    } finally {
      setLoading(false)
    }
  }

  const allProcesses = async (params) => {
    setLoading(true)
    try {
      const response = await ProcessesService.all(params)
      setProcesses(response.data.processes)
    } catch (error) {
      setErrors(error.error)
    } finally {
      setLoading(false)
    }
  }

  const assign = async (id, permission_id) => {
    try {
      const response = await UserService.assign(id, permission_id)
      setUser(response.data.user)
      return response
    } catch (error) {
      setErrors(error.error)
      throw error
    }
  }

  const remove = async (id, permission_id) => {
    try {
      const response = await UserService.remove(id, permission_id)
      setUser(response.data.user)
      return response
    } catch (error) {
      throw error
    }
  }

  const assign_workflow = async (id, data) => {
    try {
      const response = await UserService.assign_workflow(id, data)
      setUser(response.data.user)
      return response
    } catch (error) {
      setErrors(error.error)
      throw error
    }
  }

  const remove_workflow = async (id, data) => {
    try {
      const response = await UserService.remove_workflow(id, data)
      setUser(response.data.user)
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
      const response = await AuditService.timeline('/users', view.user.id, {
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
            onBack={() => changeView({ name: 'list', title: 'Listar Usuarios' })}
          />
        )

      case 'create':
        return (
          <Create
            onChangeView={changeView}
            onSubmit={createUser}
            errors={errors}
            employees={employees}
          />
        )

      case 'edit':
        return <Edit user={user} onChangeView={changeView} onSubmit={editUser} errors={errors} />

      case 'management_permissions':
        return (
          <ManagementPermissions
            user={user}
            onChangeView={changeView}
            errors={errors}
            roles={roles}
            assign={assign}
            remove={remove}
          />
        )

      case 'management_processes':
        return (
          <ManagementWorkflow
            user={user}
            onChangeView={changeView}
            errors={errors}
            processes={processes}
            assign={assign_workflow}
            remove={remove_workflow}
          />
        )

      default:
        return (
          <List
            data={data}
            loading={loading}
            fetchUsers={fetchUsers}
            onChangeView={changeView}
            deleteUser={deleteUser}
            restore={restore}
            errors={errors}
          />
        )
    }
  }

  return <div>{renderView()}</div>
}

export default Users
