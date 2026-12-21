import { useState, useEffect, useRef } from 'react'
import { useDispatch } from 'react-redux'
import NotificationTypesService from '../../services/notification_types.service'
import CatalogsService from '../../services/catalogs.service'
import AuditService from '../../services/audits.service'
import AuditTimeline from '@/components/AuditTimeline'
import LoadingForm from '@/components/LoadingForm'
import List from './notificationTypes/List'
import Settings from './notificationTypes/Settings'

const NotificationTypes = () => {
  const dispatch = useDispatch()
  const [view, setView] = useState({ name: 'list', title: 'Listar Eventos' })
  const [data, setData] = useState({})
  const [notificationType, setNotificationType] = useState(null)
  const [modelTypes, setModelTypes] = useState(null)
  const [formats, setFormats] = useState(null)
  const [settingsReady, setSettingsReady] = useState(false)
  const [loading, setLoading] = useState(false)
  const [errors, setErrors] = useState({})
  const [timeline, setTimeline] = useState({ audits: [], pagination: null })

  useEffect(() => {
    if (view.name === 'list') {
      setLoading(true)
      dispatch({ type: 'set', action: 'Listar Eventos' })
    }
    if (view.name === 'create') {
      setSettingsReady(false)
    }
    if (view.name === 'settings') {
      setNotificationType(null)
      setModelTypes(null)
      setFormats(null)
      setSettingsReady(false)
      fetchSettingsData(view.type.id)
    }
  }, [view])

  const changeView = (newView) => {
    setTimeline({ audits: [], pagination: null })
    setErrors({})
    dispatch({ type: 'set', action: newView.title })
    setLoading(true)
    setView(newView)
  }

  const fetchNotificationTypesRequest = useRef(0)

  const fetchNotificationTypes = async (params) => {
    const request = ++fetchNotificationTypesRequest.current
    try {
      const response = await NotificationTypesService.all(params)
      if (request !== fetchNotificationTypesRequest.current) return
      setData(response.data)
    } catch (error) {
      if (request !== fetchNotificationTypesRequest.current) return
      setErrors(error)
      throw error
    } finally {
      if (request === fetchNotificationTypesRequest.current) setLoading(false)
    }
  }

  const fetchSettingsData = async (id) => {
    try {
      const response = await NotificationTypesService.find(id)
      setNotificationType(response.data.notification_type)
      setModelTypes(response.data.model_types)
      setFormats(response.data.formats)
    } catch (error) {
      setErrors(error)
    }
  }

  const fetchCatalog = (url) => CatalogsService.fetchByUrl(url)

  const updateNotificationType = async (id, settings) => {
    const response = await NotificationTypesService.update(id, { settings })
    setErrors({})
    return response
  }

  const storeNotificationType = async (id, data) => {
    const { name, ...settings } = data
    const response = await NotificationTypesService.store({ name, settings })
    setErrors({})
    return response
  }

  const fetchTimeline = async (page) => {
    try {
      setLoading(true)
      setErrors({})
      const response = await AuditService.timeline('/notification_types', view.type.id, {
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
            onBack={() => changeView({ name: 'list', title: 'Listar Eventos' })}
          />
        )
      case 'create':
        return (
          <>
            {!settingsReady && (
              <LoadingForm
                title="Cargando formulario"
                subtitle="Un momento mientras se carga la información..."
                height="400px"
              />
            )}
            <Settings
              notificationType={{
                id: null,
                name: '',
                settings: {
                  icon: 'FaBell',
                  color: '#3B82F6',
                  title: '',
                  message: '',
                  recipients: [],
                  variables: [],
                },
                recipients: {},
              }}
              event={view.event}
              modelTypes={data.model_types}
              formats={data.formats}
              fetchCatalog={fetchCatalog}
              onReady={() => setSettingsReady(true)}
              onChangeView={changeView}
              onSubmit={storeNotificationType}
            />
          </>
        )
      case 'settings':
        return (
          <>
            {(!notificationType || !modelTypes || !formats || !settingsReady) && (
              <LoadingForm
                title="Cargando formulario"
                subtitle="Un momento mientras se carga la información..."
                height="400px"
              />
            )}
            {notificationType && modelTypes && formats && (
              <Settings
                notificationType={notificationType}
                modelTypes={modelTypes}
                formats={formats}
                fetchCatalog={fetchCatalog}
                onReady={() => setSettingsReady(true)}
                onChangeView={changeView}
                onSubmit={updateNotificationType}
              />
            )}
          </>
        )
      default:
        return (
          <List
            data={data}
            loading={loading}
            fetchNotificationTypes={fetchNotificationTypes}
            onChangeView={changeView}
            errors={errors}
          />
        )
    }
  }

  return <div>{renderView()}</div>
}

export default NotificationTypes
