import { useState, useEffect, useRef } from 'react'
import { CBadge, CCard, CFormInput, CSpinner } from '@coreui/react'
import AppTooltip from '@/components/AppTooltip'
import AuditTimelineButton from '@/components/AuditTimelineButton'
import { IoMdArrowDropright } from 'react-icons/io'
import { Plus, Search, Settings2 } from 'lucide-react'
import no_data from '../../../assets/images/no-data.png'
import { Toast } from '@/components/Toast'
import { useSelector } from 'react-redux'
import { thStyle, thStyleGroup } from '@/components/StyleManagementCollection'
import DataLoader from '@/components/DataLoader'
import { hasPermission } from '@/utils/permissions'
import { getNotificationIcon, notificationColorStyle } from '@/utils/notificationAppearance'

export const List = ({ data, loading, fetchNotificationTypes, onChangeView, errors }) => {
  const user_active = useSelector((state) => state.user)
  const [searchInput, setSearchInput] = useState('')
  const [searched, setSearched] = useState('')
  const searchRequest = useRef(0)

  useEffect(() => {
    const handler = setTimeout(() => {
      const request = ++searchRequest.current
      Promise.resolve(fetchNotificationTypes({ search: searchInput })).finally(() => {
        if (request !== searchRequest.current) return
        setSearched(searchInput)
      })
    }, 500)

    return () => clearTimeout(handler)
  }, [searchInput])

  useEffect(() => {
    if (Object.keys(errors).length !== 0) {
      Toast.fire({
        icon: 'error',
        title: errors.message,
      })
    }
  }, [errors])

  const columns = ['Evento', 'Icono', 'Título', 'Acciones', 'Acciones']

  const groups = (data?.events ?? [])
    .map((event) => ({
      event,
      alerts: (data?.notification_types ?? []).filter(
        (alert) => alert.settings.event === event.settings.key,
      ),
    }))
    .filter((group) => group.alerts.length > 0)

  const totalAlerts = groups.reduce((total, group) => total + group.alerts.length, 0)

  const triggerOf = (event, alert) =>
    event.settings.triggers.find((trigger) => trigger.key === alert.settings.trigger)

  const conditionText = (event, alert) => {
    const conditions = alert.settings.conditions ?? []

    if (conditions.length === 0) return 'Siempre'

    const fields = triggerOf(event, alert)?.fields ?? []

    return conditions
      .map((condition) => {
        const field = fields.find((item) => item.key === condition.field)
        const option = field?.options?.find((item) => (item.value ?? item) === condition.value)

        return `${field?.label ?? condition.field} ${condition.operator === '!=' ? '≠' : '='} ${option?.label ?? option ?? condition.value}`
      })
      .join(' y ')
  }

  const renderTile = (icon, color) => {
    const Icon = getNotificationIcon(icon)

    return (
      <span className="notif-icon notif-tile" style={notificationColorStyle(color)}>
        <Icon size={18} />
      </span>
    )
  }

  return (
    <CCard className="mb-4 p-3 p-md-4 shadow-sm border-0 animate-fade-in">
      <div className="list-header mb-3">
        <div className="d-flex align-items-center">
          <IoMdArrowDropright className="text-kanri-red" size={35} />
          <span className="fw-bold fs-5 font-montserrat">Eventos</span>
        </div>
      </div>
      <div className="list-summary">
        <div className="list-header-search">
          <Search size={15} className="list-header-search-icon" />
          <CFormInput
            className="font-inter"
            placeholder="Buscar evento o alerta..."
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value.toUpperCase())}
          />
          {searchInput !== searched && (
            <CSpinner size="sm" className="list-header-search-spinner" />
          )}
        </div>
        <small className="text-muted font-inter list-summary-legend">
          {totalAlerts > 0
            ? `${totalAlerts} ${totalAlerts === 1 ? 'alerta' : 'alertas'} en ${groups.length} ${groups.length === 1 ? 'evento' : 'eventos'}`
            : 'Sin registros'}
        </small>
      </div>
      <div className="bg-white border rounded-3 overflow-hidden border-kanri mb-4">
        <div className="table-responsive">
          <table className="table table-hover align-middle mb-0 text-center font-inter grid-table-management">
            <thead>
              <tr className="font-poppins">
                <th rowSpan={2} className="text-center align-middle text-uppercase" style={thStyle}>
                  <div className="sortable-header text-center">Evento</div>
                </th>
                <th colSpan={3} className="text-center align-middle text-uppercase" style={thStyle}>
                  <div className="sortable-header text-center">Alerta</div>
                </th>
                <th rowSpan={2} className="text-center align-middle text-uppercase" style={thStyle}>
                  <div className="sortable-header text-center">Acciones</div>
                </th>
              </tr>
              <tr className="font-poppins">
                {['Icono', 'Título', 'Acciones'].map((label) => (
                  <th
                    key={label}
                    className="text-center align-middle text-uppercase"
                    style={thStyleGroup}
                  >
                    {label}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={columns.length} className="py-5 border-0">
                    <DataLoader />
                  </td>
                </tr>
              ) : groups.length > 0 ? (
                groups.flatMap(({ event, alerts }) =>
                  alerts.map((alert, index) => (
                    <tr key={alert.id} className="list-row-fade">
                      {index === 0 && (
                        <td
                          className="table-cell table-cell-static text-center"
                          rowSpan={alerts.length}
                        >
                          <div className="d-flex flex-column align-items-center gap-1">
                            <span>{event.settings.label}</span>
                          </div>
                        </td>
                      )}
                      <td
                        className="table-cell text-center"
                        style={
                          index > 0 ? { borderLeft: '1px solid var(--kanri-gray-200)' } : undefined
                        }
                      >
                        <div className="d-flex justify-content-center">
                          {renderTile(alert.settings.icon, alert.settings.color)}
                        </div>
                      </td>
                      <td className="table-cell text-center">{alert.name}</td>
                      <td className="table-cell text-center">
                        <div className="d-flex gap-2 justify-content-center">
                          <AuditTimelineButton
                            permission="notification_types.audit"
                            disabled={!alert.has_audits}
                            onClick={() =>
                              onChangeView({
                                name: 'timeline',
                                title: 'Historial de cambios',
                                type: alert,
                              })
                            }
                          />
                          <AppTooltip content="Configurar" placement="top">
                            <button
                              className="action-btn edit-btn"
                              disabled={
                                !hasPermission(user_active, 'notification_types.find') ||
                                !hasPermission(user_active, 'notification_types.update')
                              }
                              onClick={() =>
                                onChangeView({
                                  name: 'settings',
                                  title: 'Configurar Alerta',
                                  type: alert,
                                })
                              }
                            >
                              <Settings2 size={18} strokeWidth={1.5} />
                            </button>
                          </AppTooltip>
                        </div>
                      </td>
                      {index === 0 && (
                        <td
                          className="table-cell table-cell-static text-center"
                          rowSpan={alerts.length}
                        >
                          <div className="d-flex justify-content-center">
                            <AppTooltip content="Nueva alerta" placement="top">
                              <button
                                className="action-btn restore-btn"
                                disabled={!hasPermission(user_active, 'notification_types.store')}
                                onClick={() =>
                                  onChangeView({ name: 'create', title: 'Nueva Alerta', event })
                                }
                              >
                                <Plus size={18} strokeWidth={1.5} />
                              </button>
                            </AppTooltip>
                          </div>
                        </td>
                      )}
                    </tr>
                  )),
                )
              ) : (
                <tr>
                  <td colSpan={columns.length} className="text-muted p-4">
                    <img src={no_data} className="img-fluid empty-state-img" />
                    <br />
                    No hay datos para mostrar
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </CCard>
  )
}

export default List
