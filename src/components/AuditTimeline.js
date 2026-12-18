import { useEffect } from 'react'
import { CBadge, CButton, CCard, CSpinner } from '@coreui/react'
import dayjs from 'dayjs'
import utc from 'dayjs/plugin/utc'
import { IoMdArrowDropright } from 'react-icons/io'
import {
  ArrowLeftCircle,
  FolderOpen,
  Hash,
  Link2,
  Pencil,
  Plus,
  Power,
  PowerOff,
  RefreshCw,
  RotateCcw,
  Trash2,
  Unlink,
} from 'lucide-react'
import { ChangeTable, hasChanges, parseDevice } from './AuditChanges'

dayjs.extend(utc)

const EVENTS = {
  created: { label: 'Creó', icon: Plus, className: 'audit-timeline-created', ofRecord: true },
  updated: { label: 'Editó', icon: Pencil, className: 'audit-timeline-updated', ofRecord: true },
  deleted: { label: 'Eliminó', icon: Trash2, className: 'audit-timeline-deleted', ofRecord: true },
  restored: {
    label: 'Restauró',
    icon: RotateCcw,
    className: 'audit-timeline-restored',
    ofRecord: true,
  },
  deactivated: {
    label: 'Desactivó',
    icon: PowerOff,
    className: 'audit-timeline-deleted',
    ofRecord: true,
  },
  activated: {
    label: 'Activó',
    icon: Power,
    className: 'audit-timeline-restored',
    ofRecord: true,
  },
  attach: { label: 'Asignó', icon: Link2, className: 'audit-timeline-attach' },
  detach: { label: 'Quitó', icon: Unlink, className: 'audit-timeline-detach' },
  sync: { label: 'Sincronizó', icon: RefreshCw, className: 'audit-timeline-sync' },
  units: { label: 'Registró unidades', icon: Hash, className: 'audit-timeline-units' },
}

const ORIGINS = {
  web: { label: 'Web', color: 'info' },
  mobile: { label: 'Móvil', color: 'success' },
  mcp: { label: 'MCP', color: 'primary' },
  assistant: { label: 'Asistente', color: 'warning' },
  ai: { label: 'Asistente', color: 'warning' },
  api: { label: 'API', color: 'secondary' },
  system: { label: 'Sistema', color: 'dark' },
}

const dayLabel = (date) =>
  new Intl.DateTimeFormat('es-CO', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    timeZone: 'UTC',
  }).format(dayjs.utc(date).toDate())

const timeLabel = (date) => {
  const time = dayjs.utc(date)
  return `${time.format('hh:mm:ss')} ${time.hour() < 12 ? 'a. m.' : 'p. m.'}`
}

const RELATION_EVENTS = ['attach', 'detach', 'sync']

const relationLabel = (audit) => {
  if (!RELATION_EVENTS.includes(audit.event)) return ''
  const names = [
    ...new Set(
      Object.keys({ ...audit.old_values, ...audit.new_values }).map((key) => key.toLowerCase()),
    ),
  ]
  if (names.length < 2) return names[0] ?? ''
  return `${names.slice(0, -1).join(', ')} y ${names[names.length - 1]}`
}

const routeOf = (url) => (url ? url.replace(/^https?:\/\/[^/]+/, '') : null)

const Item = ({ audit, showRecord }) => {
  const event = EVENTS[audit.event] || EVENTS.updated
  const origin = ORIGINS[audit.origin]
  const Icon = event.icon

  return (
    <div className="audit-timeline-item">
      <span className={`audit-timeline-icon ${event.className}`}>
        <Icon size={16} />
      </span>
      <div className="audit-timeline-card">
        <div className="audit-timeline-header">
          <span>
            <strong>{audit.user}</strong> {event.label.toLowerCase()}
            {relationLabel(audit) && ` ${relationLabel(audit)}`}
            {event.ofRecord && !showRecord && ' el registro'}
            {showRecord && audit.record && (
              <>
                {' · '}
                <strong>{audit.record}</strong>
              </>
            )}
            {origin && (
              <CBadge color={origin.color} className="ms-2">
                {origin.label}
              </CBadge>
            )}
          </span>
          <span className="audit-timeline-time">
            {audit.started_at && `${timeLabel(audit.started_at)} a `}
            {timeLabel(audit.created_at)}
          </span>
        </div>
        {audit.clicks && (
          <div className="audit-timeline-clicks">
            {audit.clicks.plus} {audit.clicks.plus === 1 ? 'clic' : 'clics'} de +1 ·{' '}
            {audit.clicks.minus} {audit.clicks.minus === 1 ? 'clic' : 'clics'} de −1
          </div>
        )}
        {hasChanges(audit) && <ChangeTable audit={audit} />}
        <div className="audit-timeline-footer">
          <span>
            <strong>IP:</strong> {audit.ip_address || 'No registrada'}
          </span>
          <span>
            <strong>Navegador:</strong> {parseDevice(audit.user_agent) || 'No registrado'}
          </span>
          <span className="text-break">
            <strong>Ruta:</strong>{' '}
            <span className="font-monospace">{routeOf(audit.url) || 'No registrada'}</span>
          </span>
        </div>
      </div>
    </div>
  )
}

const Days = ({ audits, showRecord }) => {
  const days = []
  audits.forEach((audit) => {
    const key = dayjs.utc(audit.created_at).format('YYYY-MM-DD')
    const last = days[days.length - 1]
    if (last && last.key === key) last.items.push(audit)
    else days.push({ key, label: dayLabel(audit.created_at), items: [audit] })
  })

  return (
    <div className="audit-timeline font-inter">
      {days.map((day) => (
        <section key={day.key}>
          <div className="audit-timeline-day">
            <span>{day.label}</span>
          </div>
          {day.items.map((audit) => (
            <Item key={audit.id} audit={audit} showRecord={showRecord} />
          ))}
        </section>
      ))}
      <div className="audit-timeline-end" />
    </div>
  )
}

const AuditTimeline = ({ timeline, loading, errors, fetchTimeline, onBack }) => {
  const { audits, pagination } = timeline
  const hasMore = pagination && pagination.current_page < pagination.total_pages
  const records = [...new Set(audits.map((audit) => audit.record).filter(Boolean))]

  useEffect(() => {
    fetchTimeline(1)
  }, [])

  return (
    <CCard className="mb-4 p-3 p-md-4 shadow-sm border-0">
      <div className="d-flex align-items-center justify-content-between flex-wrap gap-2 mb-3">
        <div className="d-flex align-items-center">
          <IoMdArrowDropright className="text-kanri-red" size={35} />
          <div className="font-montserrat d-flex flex-column lh-1">
            <span className="fw-bold fs-5 font-montserrat">Historial de cambios</span>
            {records.length === 1 && (
              <span className="list-parent-label">
                <FolderOpen size={13} />
                Registro: <strong>{records[0]}</strong>
              </span>
            )}
          </div>
        </div>
        <CButton
          className="d-flex align-items-center gap-2 font-poppins btn-primary-revolve"
          onClick={onBack}
        >
          <ArrowLeftCircle size={16} /> Volver
        </CButton>
      </div>
      {errors?.message && <p className="text-danger font-inter">{errors.message}</p>}
      {!loading && pagination && !errors?.message && audits.length === 0 && (
        <p className="text-center text-muted font-inter py-4 m-0">
          Este registro no tiene cambios guardados.
        </p>
      )}
      {audits.length > 0 && <Days audits={audits} showRecord={records.length > 1} />}
      {loading && (
        <div className="text-center py-3">
          <CSpinner color="primary" />
        </div>
      )}
      {hasMore && !loading && (
        <div className="text-center mt-3">
          <CButton
            color="primary"
            variant="outline"
            onClick={() => fetchTimeline(pagination.current_page + 1)}
          >
            Ver más
          </CButton>
        </div>
      )}
    </CCard>
  )
}

export default AuditTimeline
