import { useState, useEffect, useRef } from 'react'
import { useDispatch } from 'react-redux'
import GroupsService from '../../services/groups.service'
import List from './groups/List'
import Create from './groups/Create'
import Edit from './groups/Edit'
import AuditService from '../../services/audits.service'
import AuditTimeline from '@/components/AuditTimeline'

const Groups = () => {
  const dispatch = useDispatch()
  const [view, setView] = useState({ name: 'list', title: 'Listar Grupos' })
  const [data, setData] = useState({})
  const [group, setGroup] = useState({})
  const [loading, setLoading] = useState(false)
  const [errors, setErrors] = useState({})
  const [timeline, setTimeline] = useState({ audits: [], pagination: null })

  useEffect(() => {
    if (view.name === 'edit' && view.group?.id) {
      findGroup(view.group.id)
    }
    setLoading(true)
    setGroup('')
    if (view.name === 'list') {
      dispatch({ type: 'set', action: 'Listar Grupos' })
    }
  }, [view])

  const changeView = (newView) => {
    setTimeline({ audits: [], pagination: null })
    setErrors({})
    dispatch({ type: 'set', action: newView.title })
    setLoading(true)
    setView(newView)
  }

  const fetchGroupsRequest = useRef(0)

  const fetchGroups = async (params) => {
    const request = ++fetchGroupsRequest.current
    try {
      const response = await GroupsService.all(params)
      if (request !== fetchGroupsRequest.current) return
      setData(response.data)
    } catch (error) {
      if (request !== fetchGroupsRequest.current) return
      setErrors(error.error)
      throw error
    } finally {
      if (request === fetchGroupsRequest.current) setLoading(false)
    }
  }

  const createGroup = async (data) => {
    try {
      const response = await GroupsService.store(data)
      setErrors({})
      return response
    } catch (error) {
      setErrors(error.errors)
      throw error
    }
  }

  const editGroup = async (id, data) => {
    try {
      const response = await GroupsService.update(id, data)
      setErrors({})
      return response
    } catch (error) {
      setErrors(error.errors)
      throw error
    }
  }

  const findGroup = async (id) => {
    try {
      const response = await GroupsService.find(id)
      setGroup(response.data.group)
      return response
    } catch (error) {
      throw error
    }
  }

  const deleteGroup = async (id) => {
    try {
      const response = await GroupsService.destroy(id)
      return response
    } catch (error) {
      setErrors(error.error)
      throw error
    }
  }

  const restore = async (id) => {
    try {
      const response = await GroupsService.restore(id)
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
      const response = await AuditService.timeline('/classification/groups', view.group.id, {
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
            onBack={() => changeView({ name: 'list', title: 'Listar Grupos' })}
          />
        )
      case 'create':
        return <Create onChangeView={changeView} onSubmit={createGroup} errors={errors} />

      case 'edit':
        return <Edit group={group} onChangeView={changeView} onSubmit={editGroup} errors={errors} />

      default:
        return (
          <List
            data={data}
            loading={loading}
            fetchGroups={fetchGroups}
            onChangeView={changeView}
            deleteGroup={deleteGroup}
            restore={restore}
            errors={errors}
          />
        )
    }
  }

  return <div>{renderView()}</div>
}

export default Groups
