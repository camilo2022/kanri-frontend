import { useState, useEffect, useRef } from 'react'
import { useDispatch } from 'react-redux'
import CollectionsService from '../../services/collections.service'
import List from './collections/List'
import Create from './collections/Create'
import Edit from './collections/Edit'
import AuditService from '../../services/audits.service'
import AuditTimeline from '@/components/AuditTimeline'

const Collections = () => {
  const dispatch = useDispatch()
  const [view, setView] = useState({ name: 'list', title: 'Listar Colecciones' })
  const [data, setData] = useState({})
  const [collection, setCollection] = useState({})
  const [loading, setLoading] = useState(false)
  const [errors, setErrors] = useState({})
  const [timeline, setTimeline] = useState({ audits: [], pagination: null })

  useEffect(() => {
    setLoading(true)
    setCollection('')
    if (view.name === 'edit' && view.collection?.id) {
      findCollection(view.collection.id)
    }
    if (view.name === 'list') {
      dispatch({ type: 'set', action: 'Listar Colecciones' })
    }
  }, [view])

  const changeView = (newView) => {
    setTimeline({ audits: [], pagination: null })
    setErrors({})
    dispatch({ type: 'set', action: newView.title })
    setLoading(true)
    setView(newView)
  }

  const fetchCollectionsRequest = useRef(0)

  const fetchCollections = async (params) => {
    const request = ++fetchCollectionsRequest.current
    try {
      const response = await CollectionsService.all(params)
      if (request !== fetchCollectionsRequest.current) return
      setData(response.data)
    } catch (error) {
      if (request !== fetchCollectionsRequest.current) return
      setErrors(error.error)
      throw error
    } finally {
      if (request === fetchCollectionsRequest.current) setLoading(false)
    }
  }

  const createCollection = async (data) => {
    try {
      const response = await CollectionsService.store(data)
      setErrors({})
      return response
    } catch (error) {
      setErrors(error.errors)
      throw error
    }
  }

  const settingCollections = async (id, data) => {
    try {
      const response = await CollectionsService.setting(id, data)
      setErrors({})
      return response
    } catch (error) {
      setErrors(error.errors)
      throw error
    }
  }

  const editCollection = async (id, data) => {
    try {
      const response = await CollectionsService.update(id, data)
      setErrors({})
      return response
    } catch (error) {
      setErrors(error.errors)
      throw error
    }
  }

  const findCollection = async (id) => {
    try {
      const response = await CollectionsService.find(id)
      setCollection(response.data.collection)
      return response
    } catch (error) {
      throw error
    }
  }

  const deleteCollection = async (id) => {
    try {
      const response = await CollectionsService.destroy(id)
      return response
    } catch (error) {
      setErrors(error.error)
      throw error
    }
  }

  const restore = async (id) => {
    try {
      const response = await CollectionsService.restore(id)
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
      const response = await AuditService.timeline('/collections', view.collection.id, {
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
            onBack={() => changeView({ name: 'list', title: 'Listar Colecciones' })}
          />
        )
      case 'create':
        return <Create onChangeView={changeView} onSubmit={createCollection} errors={errors} />

      case 'edit':
        return (
          <Edit
            collection={collection}
            onChangeView={changeView}
            onSubmit={editCollection}
            errors={errors}
          />
        )

      default:
        return (
          <List
            data={data}
            loading={loading}
            fetchCollections={fetchCollections}
            onChangeView={changeView}
            deleteCollection={deleteCollection}
            restore={restore}
            settingCollections={settingCollections}
            errors={errors}
          />
        )
    }
  }

  return <div>{renderView()}</div>
}

export default Collections
