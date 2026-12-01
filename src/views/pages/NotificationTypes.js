import { useState, useEffect } from 'react'
import { useDispatch } from 'react-redux'
import { notificationTypeSamples } from '@/utils/notificationSamples'
import List from './notificationTypes/List'
import Settings from './notificationTypes/Settings'

const NotificationTypes = () => {
  const dispatch = useDispatch()
  const [view, setView] = useState({ name: 'list', title: 'Listar Tipos de Notificación' })
  const [types, setTypes] = useState(notificationTypeSamples)

  useEffect(() => {
    dispatch({ type: 'set', action: view.title })
  }, [view])

  const changeView = (newView) => setView(newView)

  const saveSettings = (id, settings) =>
    setTypes((prev) =>
      prev.map((type) =>
        type.id === id
          ? {
              ...type,
              settings,
              channels: settings.channels.map((channel) => ({
                id: channel.notification_channel_id,
                name: 'Sistema',
              })),
            }
          : type,
      ),
    )

  switch (view.name) {
    case 'settings':
      return (
        <Settings
          type={types.find((item) => item.id === view.type.id)}
          onChangeView={changeView}
          onSave={saveSettings}
        />
      )
    default:
      return <List types={types} onChangeView={changeView} />
  }
}

export default NotificationTypes
