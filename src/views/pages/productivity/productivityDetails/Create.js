import { useEffect, useRef, useState } from 'react'
import {
  CButton,
  CCard,
  CCol,
  CProgress,
  CRow,
  CSpinner,
  CTable,
  CTableBody,
  CTableDataCell,
  CTableHead,
  CTableHeaderCell,
  CTableRow,
  CModal,
  CModalBody,
  CModalFooter,
  CModalTitle,
  CFormInput,
} from '@coreui/react'
import {
  AlertTriangle,
  ArrowLeftCircle,
  ArrowRight,
  Ban,
  CheckCircle2,
  Clock,
  Factory,
  Info,
  Lock,
  Minus,
  PauseCircle,
  Play,
  PlayCircle,
  Plus,
  RefreshCcw,
  RotateCcw,
  ScanLine,
  Search,
  Users,
  X,
} from 'lucide-react'
import { IoMdArrowDropright } from 'react-icons/io'
import QrScanner from '@/components/QrScanner'
import AppTooltip from '@/components/AppTooltip'
import { Toast } from '@/components/Toast'
import Swal from 'sweetalert2'
import Select from 'react-select'
import { thStyle, getSelectStyles } from '@/components/StyleManagementCollection'
import no_data from '@/assets/images/no-data.png'
import ModalFinishProductivityDetail from '@/components/ModalFinishProductivityDetail'
import useModalPresence from '@/hooks/useModalPresence'
import useWorkstationSocket from '@/hooks/useWorkstationSocket'
import EfficiencyFace, { efficiencyLevel } from '@/components/EfficiencyFace'
import { customFilterOption } from '@/utils/filterOption'
import ModalHeader from '@/components/ModalHeader'
import CellError from '@/components/CellError'
import { deadPersonMinutes } from '@/utils/productivityMetrics'

const UUID = '[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}'

const productionOrderUuid = (text) => {
  const order = String(text).match(
    new RegExp(`(?:production_orders|technical_sheets)/pdf/(${UUID})`, 'i'),
  )
  if (order) return { uuid: order[1] }
  return { error: 'Ese código no es el QR de una ficha técnica ni de una orden de producción.' }
}

const formatTime = (time) => {
  if (!time) return ''
  const [hours, minutes] = time.split(':')
  return `${hours % 12 || 12}:${minutes} ${hours >= 12 ? 'PM' : 'AM'}`
}

const toDate = (value) => (value ? new Date(String(value).replace(' ', 'T')) : null)

const formatDateTime = (value) => (value ? formatTime(String(value).slice(11, 16)) : '—')

const formatDate = (value) =>
  value ? String(value).slice(0, 10).split('-').reverse().join('/') : ''

const FallingClock = ({ value }) => (
  <span className="ws-time-clock" aria-label={value}>
    {value.split('').map((char, index) =>
      char === ':' ? (
        <span key={`sep-${index}`} className="ws-digit-sep">
          :
        </span>
      ) : (
        <span key={`${index}-${char}`} className="ws-digit-box">
          <span className="ws-digit">{char}</span>
        </span>
      ),
    )}
  </span>
)

const formatClock = (seconds) => {
  const value = Math.max(Math.floor(seconds), 0)
  return [Math.floor(value / 3600), Math.floor((value % 3600) / 60), value % 60]
    .map((part) => String(part).padStart(2, '0'))
    .join(':')
}

const formatNumber = (value) => Number(value ?? 0).toLocaleString('es-CO')

const clockOf = (date) =>
  formatTime(
    `${String(date.getHours()).padStart(2, '0')}:${String(date.getMinutes()).padStart(2, '0')}`,
  )

const hourMessages = {
  done: '¡Meta cumplida!',
  super: '¡Wow! Van por encima de la meta',
  high: '¡Ya casi! Están muy cerca',
  medium: '¡Van cerca, sigan así!',
  low: '¡Vamos, aún se puede!',
  zero: 'Arrancó el trabajo: ¡a sumar!',
}

// Meta de la referencia en curso: lo que ya debería llevar desde su inicio oficial hasta ahora (o hasta el fin del turno),
// tiempo trabajado × personas ÷ minutos por unidad, sin el tiempo de las paradas. Crece con el reloj y es un entero: con
// decimal mayor que 0,5 sube y con 0,5 o menos baja. El porcentaje es lo hecho sobre esa meta
const hourStatus = (productivityDetail, stops, now) => {
  const hour = productivityDetail?.hour
  if (!hour) return null
  const start = toDate(productivityDetail.start).getTime()
  const shiftEnd = toDate(productivityDetail.shift_end)?.getTime() ?? Infinity
  const standard = Number(hour.standard_minutes) || 0
  const people = Number(hour.people) || 1
  const unitsAt = (hour.units_at ?? []).map((at) => toDate(at).getTime())
  const ranges = stops
    .filter((stop) => stop.start)
    .map((stop) => ({
      from: toDate(stop.start).getTime(),
      to: stop.end ? toDate(stop.end).getTime() : now.getTime(),
      people: Number(stop.people) || null,
    }))

  const until = Math.max(start, Math.min(now.getTime(), shiftEnd))
  const minutes = Math.max(
    0,
    (until - start) / 60000 - deadPersonMinutes(ranges, people, start, until) / people,
  )
  const goal = standard > 0 ? Math.max(0, Math.ceil((minutes * people) / standard - 0.5)) : 0
  const units = unitsAt.length
  const percent = goal > 0 ? Math.round((units / goal) * 10000) / 100 : null
  return {
    from: new Date(start),
    goal,
    units,
    percent,
    progress: Math.min(percent ?? 0, 100),
    missing: Math.max(goal - units, 0),
    level: efficiencyLevel(percent ?? 0),
    message: hourMessages[(percent ?? 0) >= 100 ? 'done' : efficiencyLevel(percent ?? 0)],
  }
}

const durationParts = (minutes) => {
  const value = Math.ceil(Number(minutes) || 0)
  return { hours: Math.floor(value / 60), minutes: value % 60 }
}

const TeamChip = ({ employee, place, borrowed, children }) => (
  <span
    className={`${borrowed ? 'ws-borrowed-chip' : 'ws-own-chip'} d-flex align-items-center gap-2 fs-sm rounded-2 px-2 py-1`}
  >
    <span>
      <span className="fw-semibold text-kanri-strong">{employee.name}</span>
      <span className={`fw-semibold ${borrowed ? 'ws-borrowed-from' : 'ws-own-from'}`}>
        {' '}
        · {String(place ?? '').toUpperCase()}
      </span>
    </span>
    {children}
  </span>
)

const TeamGrid = ({ employees, wsName, replacementOf, options, onReplace, onUndo, busy }) => (
  <div className="ws-team">
    <div className="d-flex flex-column gap-2">
      <span className="ws-team-title">Grupo planeado</span>
      <div className="d-flex flex-wrap gap-2">
        {employees.map((employee) =>
          employee.busy_in ? (
            <span
              key={employee.id}
              className="d-flex align-items-center gap-2 fs-sm border rounded-2 px-2 py-1 text-kanri-muted"
            >
              <span className="text-decoration-line-through">{employee.name}</span>
              <span className="d-flex align-items-center gap-1 fs-2xs text-nowrap ws-team-busy">
                <Lock size={13} /> Ocupado en {employee.busy_in}
              </span>
            </span>
          ) : (
            <TeamChip
              key={employee.id}
              employee={employee}
              place={employee.borrowed_from ?? wsName}
              borrowed={!!employee.borrowed_from}
            />
          ),
        )}
      </div>
    </div>
    <div className="ws-team-divider" />
    <div className="d-flex flex-column gap-2">
      <span className="ws-team-title">Grupo que va a trabajar</span>
      <div className="d-flex flex-wrap align-items-center gap-2">
        {employees.map((employee) =>
          !employee.busy_in ? (
            <TeamChip
              key={employee.id}
              employee={employee}
              place={employee.borrowed_from ?? wsName}
              borrowed={!!employee.borrowed_from}
            />
          ) : replacementOf(employee) ? (
            <TeamChip
              key={employee.id}
              employee={replacementOf(employee)}
              place={`${replacementOf(employee).workstation ?? ''} · en lugar de ${employee.name}`}
              borrowed
            >
              <button
                type="button"
                className="btn btn-sm p-0 border-0 text-kanri-muted d-flex"
                aria-label={`Quitar el reemplazo de ${employee.name}`}
                disabled={busy}
                onClick={() => onUndo(employee)}
              >
                <X size={16} />
              </button>
            </TeamChip>
          ) : (
            <div key={employee.id} className="ws-team-select">
              <Select
                options={options}
                value={null}
                onChange={(option) => option && onReplace(employee, option.value)}
                isDisabled={busy}
                isSearchable
                placeholder={`En lugar de ${employee.name}...`}
                noOptionsMessage={() => 'No hay personas libres en este momento'}
                menuPortalTarget={document.body}
                menuPosition="fixed"
                classNamePrefix="react-select"
                className="font-inter select-placeholder-sm"
                styles={getSelectStyles()}
              />
            </div>
          ),
        )}
      </div>
    </div>
  </div>
)

const SiblingsPanel = ({ siblings }) =>
  siblings?.length > 0 && (
    <div className="d-flex flex-column gap-2 font-inter">
      <span className="ws-data-label">Esta referencia en otros módulos</span>
      {siblings.map((sibling) => (
        <div
          key={sibling.id}
          className="d-flex justify-content-between align-items-center gap-2 fs-sm border rounded-2 px-2 py-1"
        >
          <span className="fw-semibold text-kanri-strong">{sibling.model?.name}</span>
          <span className="text-kanri-muted">
            {sibling.end ? 'Terminado' : sibling.settings?.scanned_at ? 'En curso' : 'Programado'}
          </span>
          <span className="fw-semibold">
            {formatNumber(
              Object.values(sibling.produced ?? {}).reduce(
                (total, units) => total + Number(units),
                0,
              ),
            )}
            {sibling.settings?.scheduled?.units !== undefined &&
              ` / ${formatNumber(sibling.settings.scheduled.units)}`}
          </span>
        </div>
      ))}
    </div>
  )

const CompanionsPanel = ({ rows }) =>
  rows.length > 1 && (
    <div className="d-flex flex-column gap-2 font-inter">
      <span className="ws-data-label">El +1 suma en</span>
      {rows.map((row) => (
        <div
          key={row.id}
          className="d-flex justify-content-between align-items-center gap-2 fs-sm border rounded-2 px-2 py-1"
        >
          <span className="fw-semibold text-kanri-strong">{row.name}</span>
          <span className="text-kanri-muted">
            {!row.counters?.current
              ? 'Lote completo'
              : row.units_limit?.available < 1
                ? `Esperando a ${row.units_limit.from}`
                : 'Sumando'}
          </span>
          <span className="fw-semibold">
            {formatNumber(row.produced)}
            {row.scheduled?.units !== undefined && ` / ${formatNumber(row.scheduled.units)}`}
          </span>
        </div>
      ))}
    </div>
  )

const GroupPicker = ({ groups, busy, onPick }) => (
  <div className="d-flex flex-column gap-2">
    <span className="fw-bold font-montserrat text-kanri-strong">¿Qué grupo eres?</span>
    <div className="row g-2">
      {groups.map((group, index) => (
        <div key={group.id} className="col-12 col-md-6">
          <button
            type="button"
            disabled={busy}
            onClick={() => onPick(group.id)}
            className="bg-kanri-navy text-white border-0 rounded-3 p-3 text-start w-100 h-100 d-flex flex-column gap-1 font-inter"
          >
            <span className="fw-bold font-montserrat">
              GRUPO {index + 1} · {group.start}
            </span>
            <span className="fs-sm d-flex align-items-center gap-1">
              <Users size={14} className="flex-shrink-0" />
              {group.employees.map((employee) => employee.name).join(', ')}
            </span>
            {group.units !== null && group.units !== undefined && (
              <span className="fs-sm">Meta: {formatNumber(group.units)} unidades</span>
            )}
          </button>
        </div>
      ))}
    </div>
  </div>
)

const dateParts = (date) => {
  if (!date) return { weekday: '', day: '' }
  const value = new Date(`${date}T00:00:00`)
  const weekday = value.toLocaleDateString('es-CO', { weekday: 'long' })
  return {
    weekday: weekday.charAt(0).toUpperCase() + weekday.slice(1),
    day: value.toLocaleDateString('es-CO', { day: 'numeric', month: 'long' }),
  }
}

const shiftProgress = (shift, now) => {
  const toMinutes = (time) => {
    const [hours, minutes] = String(time ?? '0:0')
      .split(':')
      .map(Number)
    return hours * 60 + minutes
  }
  const start = toMinutes(shift?.start_time)
  const end = toMinutes(shift?.end_time)
  const current = now.getHours() * 60 + now.getMinutes()
  const total = Math.max(end - start, 1)
  const percentage = Math.min(Math.max(((current - start) / total) * 100, 0), 100)
  const left = end - current
  const text =
    left <= 0
      ? 'El turno ya terminó'
      : left < 60
        ? `Faltan ${left} min para terminar`
        : `Faltan ${Math.floor(left / 60)} h ${left % 60} min para terminar`
  return { percentage: Math.round(percentage), text }
}

const BorrowOption = ({ data, isDisabled, innerProps }) => (
  <div
    {...innerProps}
    className="d-flex align-items-center justify-content-between gap-2 text-kanri-body fs-sm"
    style={{
      padding: '9px 12px',
      cursor: isDisabled ? 'not-allowed' : 'pointer',
      opacity: isDisabled ? 0.55 : 1,
      backgroundColor: isDisabled ? 'var(--kanri-gray-50)' : 'var(--kanri-surface)',
    }}
    onMouseEnter={(e) => {
      if (!isDisabled) e.currentTarget.style.backgroundColor = 'var(--kanri-gray-50)'
    }}
    onMouseLeave={(e) => {
      if (!isDisabled) e.currentTarget.style.backgroundColor = 'var(--kanri-surface)'
    }}
  >
    <span>
      <span className="fw-semibold">{data.name}</span>
      <span className="d-block fs-2xs text-kanri-muted">{data.workstation ?? '—'}</span>
    </span>
    {data.busy && (
      <span className="d-flex align-items-center gap-1 fs-2xs text-kanri-muted text-nowrap">
        <Lock size={13} /> Ocupado en {data.busy_in}
      </span>
    )}
  </div>
)

const capacityFor = (rule, people, byUnits) => {
  if (!rule || people < 1) return null
  const capacities = rule.capacities ?? []
  if (!byUnits) return capacities.find((capacity) => Number(capacity.people) === people) ?? null
  const base = capacities[0]
  return base
    ? { people, time: base.time / people, time_unit: base.time_unit, base_time: base.time }
    : null
}

const nextShiftDay = (date, now) => {
  const day = new Date(`${date}T00:00:00`)
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate())
  const days = Math.round((day - today) / 86400000)
  if (days === 0) return 'Hoy'
  if (days === 1) return 'Mañana'
  return `El ${day.toLocaleDateString('es-CO', { weekday: 'long', day: 'numeric', month: 'long' })}`
}

const countdown = (start, now) => {
  const minutes = Math.ceil((start - now) / 60000)
  if (minutes <= 0) return 'Está por empezar…'
  if (minutes < 60) return `Empieza en ${minutes} min`
  if (minutes < 1440) {
    return `Empieza en ${Math.floor(minutes / 60)} h${minutes % 60 ? ` ${minutes % 60} min` : ''}`
  }
  const days = Math.floor(minutes / 1440)
  return `Empieza en ${days} ${days === 1 ? 'día' : 'días'}`
}

const errorMessage = (error, fallback) =>
  Object.values(error?.errors ?? {})?.[0]?.[0] || error?.message || fallback

const withTaps = (detail, taps) => {
  if (!detail?.counters || !taps) return detail
  const total = taps > 0 ? taps : Math.min(-taps, Number(detail.produced ?? 0))
  let left = total
  const rows = detail.counters.details.map((row) => ({ ...row }))
  ;(taps > 0 ? rows : [...rows].reverse()).forEach((row) => {
    const take = Math.max(0, Math.min(left, taps > 0 ? row.received - row.produced : row.produced))
    row.produced += taps > 0 ? take : -take
    left -= take
  })
  const moved = (total - left) * Math.sign(taps)
  return {
    ...detail,
    produced: Number(detail.produced ?? 0) + moved,
    units_limit: detail.units_limit
      ? { ...detail.units_limit, available: detail.units_limit.available - moved }
      : detail.units_limit,
    counters: {
      ...detail.counters,
      details: rows,
      produced: Number(detail.counters.produced ?? 0) + moved,
      current: rows.find((row) => row.produced < row.received)?.movement_detail_id ?? null,
    },
  }
}

const ModalStop = ({ visible, onClose, stops, busy, onSelect, now, shiftEnd }) => {
  const [search, setSearch] = useState('')

  const matches = (stop) =>
    search
      .toLowerCase()
      .split(' ')
      .every((word) => stop.name.toLowerCase().includes(word))

  const groups = [
    {
      key: 'programmed',
      title: 'PARADAS PROGRAMADAS',
      help: 'Terminan solas con su duración',
      icon: Clock,
      button: 'edit-btn',
      items: (stops?.programmed ?? []).filter(matches),
      total: (stops?.programmed ?? []).length,
    },
    {
      key: 'unprogrammed',
      title: 'PARADAS NO PROGRAMADAS',
      help: 'Se terminan con «Terminar parada»',
      icon: PauseCircle,
      button: 'delete-btn',
      items: (stops?.unprogrammed ?? []).filter(matches),
      total: (stops?.unprogrammed ?? []).length,
    },
  ]

  return (
    <CModal
      visible={visible}
      onClose={onClose}
      alignment="center"
      size="lg"
      scrollable
      className="font-montserrat"
    >
      <ModalHeader className="modal-header-soft">
        <CModalTitle className="modal-title-soft">Registrar parada</CModalTitle>
      </ModalHeader>
      <CModalBody className="p-3 p-md-4 font-inter d-flex flex-column gap-3">
        <div className="d-flex flex-column flex-md-row justify-content-between align-items-md-center gap-2">
          <p className="fs-sm text-kanri-muted mb-0">
            ¿Qué detuvo el trabajo? Toca <strong>+</strong> en la parada; empieza ahora.
          </p>
          <div className="position-relative ws-stop-search">
            <Search size={15} className="position-absolute text-kanri-muted ws-stop-search-icon" />
            <CFormInput
              size="sm"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Buscar parada..."
              className="ps-4 font-inter"
            />
          </div>
        </div>
        <CRow className="g-3">
          {groups.map(({ key, title, help, icon: Icon, button, items, total }) => (
            <CCol xs={12} md={6} key={key}>
              <div className="bg-white border rounded-3 overflow-hidden border-kanri h-100">
                <div
                  className="table-card-header px-3 py-2 flex-row flex-nowrap align-items-center"
                  style={{ borderBottom: '1px solid var(--kanri-gray-200)' }}
                >
                  <div className="d-flex align-items-center gap-2 flex-grow-1">
                    <div className="bg-white p-2 rounded shadow-sm">
                      <Icon className="text-kanri-red" size={18} />
                    </div>
                    <div className="d-flex flex-column">
                      <span
                        className="fw-semibold font-montserrat text-kanri-strong"
                        style={{ fontSize: '.82rem' }}
                      >
                        {title}
                      </span>
                      <span className="fs-2xs text-kanri-muted">{help}</span>
                    </div>
                  </div>
                  <span className="status-badge status-badge-review font-inter fs-xs flex-shrink-0">
                    {total}
                  </span>
                </div>
                <div className="ws-stop-table">
                  <table
                    className="table table-hover align-middle mb-0 w-100"
                    style={{ borderCollapse: 'separate', borderSpacing: 0 }}
                  >
                    <thead className="bg-kanri-gray-50">
                      <tr className="font-poppins">
                        <th className="text-center" style={{ ...thStyle }}>
                          PARADA
                        </th>
                        {key === 'programmed' && (
                          <th className="text-center" style={{ ...thStyle, width: '110px' }}>
                            DURACIÓN
                          </th>
                        )}
                        <th className="text-center" style={{ ...thStyle, width: '70px' }}>
                          +
                        </th>
                      </tr>
                    </thead>
                    <tbody>
                      {items.length ? (
                        items.map((stop) => {
                          const late =
                            key === 'programmed' &&
                            !!shiftEnd &&
                            new Date(now.getTime() + stop.minutes * 60000) > shiftEnd
                          return (
                            <tr key={stop.id} className="font-inter fs-sm">
                              <td className="table-cell fw-semibold">
                                {stop.name}
                                {late && (
                                  <span className="d-block fs-2xs fw-normal text-kanri-muted">
                                    Terminaría después del fin del turno
                                  </span>
                                )}
                              </td>
                              {key === 'programmed' && (
                                <td className="table-cell text-center">
                                  <span className="status-badge status-badge-pending fs-xs">
                                    {stop.minutes} min
                                  </span>
                                </td>
                              )}
                              <td className="table-cell">
                                <div className="d-flex justify-content-center">
                                  <button
                                    type="button"
                                    className={`action-btn ${button}`}
                                    disabled={busy || late}
                                    aria-label={`Registrar ${stop.name}`}
                                    onClick={() => onSelect(stop.id)}
                                  >
                                    <Plus size={16} strokeWidth={2.5} />
                                  </button>
                                </div>
                              </td>
                            </tr>
                          )
                        })
                      ) : (
                        <tr>
                          <td
                            colSpan={key === 'programmed' ? 3 : 2}
                            className="p-3 text-center text-kanri-muted fs-sm"
                          >
                            {total
                              ? 'Ninguna coincide con la búsqueda.'
                              : 'No hay paradas de este tipo.'}
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </CCol>
          ))}
        </CRow>
      </CModalBody>
      <CModalFooter className="modal-footer-soft">
        <CButton color="secondary" size="sm" className="font-inter fw-medium" onClick={onClose}>
          Cancelar
        </CButton>
      </CModalFooter>
    </CModal>
  )
}

const shiftDay = (date) => String(date ?? '').slice(0, 10)

const localDay = (date) =>
  `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`

const workstationType = (ws) =>
  ws?.subprocess
    ? 'App\\Models\\Operation'
    : ws?.process
      ? 'App\\Models\\Subprocess'
      : 'App\\Models\\Process'

const stationOf = (ws, productivityDetail, now) => {
  const subprocess = ws.subprocess?.[0] ?? null
  const process = subprocess?.process?.[0] ?? ws.process?.[0] ?? ws
  const path = [process !== ws ? process.name : null, subprocess?.name].filter(Boolean).join(' › ')
  const shifts = (process.productivities ?? []).map((item) => ({
    ...item,
    date: shiftDay(item.date),
  }))
  const today = localDay(now)
  const time = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}:${String(now.getSeconds()).padStart(2, '0')}`
  const shift = productivityDetail
    ? shifts.find((item) => `${item.date} ${item.end_time}` === productivityDetail.shift_end)
    : shifts.find((item) => item.date === today && item.start_time <= time && item.end_time > time)
  const next = shifts.find(
    (item) => item.date > today || (item.date === today && item.start_time > time),
  )
  return { workstation: ws, process, path, shift: shift ?? null, next: next ?? null }
}

const stopCatalog = (stops) => {
  const programmed = (stop) => !!stop.stop_type?.[0]?.settings?.has_defined_time_range
  return {
    programmed: stops.filter(programmed).map((stop) => ({
      id: stop.id,
      name: stop.name,
      minutes: Number(stop.settings?.range_time ?? 0),
    })),
    unprogrammed: stops
      .filter((stop) => !programmed(stop) && !stop.settings?.waiting_units)
      .map((stop) => ({ id: stop.id, name: stop.name })),
  }
}

const Create = ({
  token,
  onBack,
  onChangeWorkstation,
  onFinished,
  workstation,
  stops: stopList,
  reference,
  start,
  startStop,
  endStop,
  finish,
  plus,
  minus,
}) => {
  const [station, setStation] = useState(null)
  const [loading, setLoading] = useState(true)
  const [stationError, setStationError] = useState(null)

  const [scanning, setScanning] = useState(false)
  const [cameraError, setCameraError] = useState(null)
  const [loadingReference, setLoadingReference] = useState(false)
  const [referenceError, setReferenceError] = useState(null)
  const [scanned, setScanned] = useState(null)
  const [removedEmployees, setRemovedEmployees] = useState([])
  const [addedEmployees, setAddedEmployees] = useState([])
  const [replacements, setReplacements] = useState({})
  const [choosingGroup, setChoosingGroup] = useState(false)

  const [productivityDetail, setProductivityDetail] = useState(null)
  const [productivityDetails, setProductivityDetails] = useState([])
  const [referenceOptions, setReferenceOptions] = useState([])
  const [result, setResult] = useState(null)
  const [finishedMessage, setFinishedMessage] = useState(null)

  useEffect(() => {
    if (!finishedMessage) return
    Toast.fire({ icon: 'success', title: finishedMessage })
    setFinishedMessage(null)
  }, [finishedMessage])
  const [acting, setActing] = useState(false)
  const [tapping, setTapping] = useState(false)
  const [tapError, setTapError] = useState(null)
  const taps = useRef([])
  const draining = useRef(false)
  const busy = acting || tapping
  const [stopModal, setStopModal] = useState(false)
  const [finishModal, setFinishModal] = useState(false)
  const showFinishModal = useModalPresence(finishModal)
  const [finishError, setFinishError] = useState(null)
  const [finishErrors, setFinishErrors] = useState({})

  const [now, setNow] = useState(() => new Date())
  const [pops, setPops] = useState([])
  const [faceBump, setFaceBump] = useState(0)
  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), productivityDetail ? 1000 : 10000)
    return () => clearInterval(timer)
  }, [productivityDetail])

  const [nextShift, setNextShift] = useState(null)
  const [reload, setReload] = useState(0)
  const [processId, setProcessId] = useState(null)
  const [workstationKey, setWorkstationKey] = useState(null)

  useEffect(() => {
    if (!token) {
      setLoading(false)
      return
    }
    const load = async () => {
      try {
        setLoading(true)
        const [response, catalog] = await Promise.all([workstation(token), stopList()])
        const detail = response.data?.productivity_detail ?? null
        const list = response.data?.productivity_details ?? []
        const found = stationOf(response.data.workstation, detail ?? list[0] ?? null, new Date())
        setProductivityDetail(detail)
        setProductivityDetails(list)
        setReferenceOptions(response.data?.reference_options ?? [])
        setProcessId(found.process?.id ?? null)
        setWorkstationKey(`${workstationType(found.workstation)}:${found.workstation?.id}`)
        if (!found.shift) {
          setStation(null)
          setStationError(
            `No hay un turno abierto en este momento para el proceso ${found.process.name}.`,
          )
          setNextShift(found.next)
          return
        }
        setStationError(null)
        setNextShift(null)
        setStation({ ...found, stops: stopCatalog(catalog.data?.stops ?? []) })
      } catch (error) {
        setStationError(errorMessage(error, 'No se pudo abrir el puesto de trabajo.'))
        setNextShift(null)
      } finally {
        setLoading(false)
      }
    }
    load()
  }, [token, reload])

  const live = useRef({})
  useEffect(() => {
    live.current = {
      detailId: productivityDetail?.id ?? null,
      orderId: (productivityDetail ?? scanned)?.production_order?.id ?? null,
      idle: !productivityDetail && !scanned && !stopModal && !finishModal && !busy,
    }
  })

  const syncStation = async () => {
    if (!token || draining.current) return
    const viewed = live.current.detailId
    try {
      const response = await workstation(token, viewed, false)
      const detail = response.data?.productivity_detail ?? null
      if (live.current.detailId !== viewed || draining.current) return
      setProductivityDetails(response.data?.productivity_details ?? [])
      if (!viewed) {
        if (detail) {
          setProductivityDetail(detail)
          setScanned(null)
          setResult(null)
        }
        return
      }
      if (detail?.id === viewed) {
        setProductivityDetail(detail)
        return
      }
      setStopModal(false)
      setFinishModal(false)
      setProductivityDetail(null)
      Toast.fire({ icon: 'info', title: 'Este trabajo ya se finalizó en otra pantalla.' })
      const fresh = await workstation(token, null, false)
      if (live.current.detailId) return
      setProductivityDetails(fresh.data?.productivity_details ?? [])
      if (fresh.data?.productivity_detail) setProductivityDetail(fresh.data.productivity_detail)
    } catch {
      return
    }
  }

  const syncRef = useRef(null)
  useEffect(() => {
    syncRef.current = syncStation
  })

  const syncTimer = useRef(null)
  const queueSync = () => {
    clearTimeout(syncTimer.current)
    syncTimer.current = setTimeout(() => syncRef.current?.(), 400)
  }
  useEffect(() => () => clearTimeout(syncTimer.current), [])

  useWorkstationSocket(
    processId,
    (event) => {
      if (!event.model_id) {
        if (live.current.idle) setReload((value) => value + 1)
        else queueSync()
        return
      }
      if (
        `${event.model_type}:${event.model_id}` === workstationKey ||
        (event.production_order_id && event.production_order_id === live.current.orderId)
      )
        queueSync()
    },
    queueSync,
  )

  useEffect(() => {
    const onVisible = () => {
      if (document.visibilityState !== 'visible') return
      clearTimeout(syncTimer.current)
      syncTimer.current = setTimeout(() => syncRef.current?.(), 400)
    }
    document.addEventListener('visibilitychange', onVisible)
    return () => document.removeEventListener('visibilitychange', onVisible)
  }, [])

  useEffect(() => {
    if (!nextShift) return
    const start = new Date(`${nextShift.date}T${nextShift.start_time}`)
    const timer = setInterval(() => {
      setNow(new Date())
      if (Date.now() >= start.getTime()) setReload((value) => value + 1)
    }, 15000)
    return () => clearInterval(timer)
  }, [nextShift])

  const handleScan = async (text) => {
    setScanning(false)
    setReferenceError(null)
    const { uuid, error } = productionOrderUuid(text)
    if (error) {
      setReferenceError(error)
      return
    }
    loadReference(uuid)
  }

  const loadReference = async (uuid, group = null) => {
    setReferenceError(null)
    setResult(null)
    setChoosingGroup(false)
    try {
      setLoadingReference(true)
      const response = await reference(token, uuid, group)
      setScanned(response.data)
      setRemovedEmployees([])
      setAddedEmployees([])
      setReplacements({})
    } catch (err) {
      setScanned(null)
      setReferenceError(errorMessage(err, 'No se pudo leer la ficha técnica.'))
    } finally {
      setLoadingReference(false)
    }
  }

  const openInProgress = async (id) => {
    try {
      setActing(true)
      const response = await workstation(token, id)
      setProductivityDetails(response.data?.productivity_details ?? [])
      setReferenceOptions(response.data?.reference_options ?? [])
      if (!response.data?.productivity_detail) {
        Toast.fire({ icon: 'info', title: 'Ese trabajo ya no está en curso.' })
        return
      }
      setProductivityDetail(response.data.productivity_detail)
      setScanned(null)
      setResult(null)
      setReferenceError(null)
    } catch (error) {
      Toast.fire({ icon: 'error', title: errorMessage(error, 'No se pudo abrir el trabajo.') })
    } finally {
      setActing(false)
    }
  }

  const startScan = () => {
    setCameraError(null)
    setReferenceError(null)
    setResult(null)
    setScanning(true)
  }

  const changeReference = () => {
    setScanned(null)
    setReferenceError(null)
    setCameraError(null)
    setRemovedEmployees([])
    setAddedEmployees([])
    setReplacements({})
  }

  const runAction = async (action, success) => {
    try {
      setActing(true)
      const response = await action()
      setProductivityDetail(response.data?.productivity_detail ?? null)
      setNow(new Date())
      if (success) Toast.fire({ icon: 'success', title: success })
      return true
    } catch (error) {
      Toast.fire({ icon: 'error', title: errorMessage(error, 'No se pudo completar la acción.') })
      queueSync()
      return false
    } finally {
      setActing(false)
    }
  }

  const handleStart = () =>
    runAction(
      () =>
        start(
          token,
          scanned.production_order.uuid,
          workingEmployees.map((employee) => employee.id),
          Object.fromEntries(
            busyMembers
              .filter((employee) => replacements[employee.id])
              .map((employee) => [replacements[employee.id], employee.id]),
          ),
        ),
      'Trabajo iniciado',
    )

  const handleStop = async (stopId) => {
    if (
      await runAction(() => startStop(token, stopId, productivityDetail?.id), 'Parada registrada')
    ) {
      setStopModal(false)
    }
  }

  const handleEndStop = () =>
    runAction(() => endStop(token, productivityDetail?.id), 'Parada terminada')

  const drainTaps = async () => {
    if (draining.current) return
    draining.current = true
    setTapping(true)
    const id = live.current.detailId
    let last = null
    try {
      while (taps.current.length) {
        const response = await (taps.current.shift() > 0 ? plus : minus)(token, id)
        if (live.current.detailId !== id) {
          taps.current = []
          last = null
          break
        }
        const queued = taps.current.reduce((sum, tap) => sum + tap, 0)
        last = response.data?.productivity_detail ?? null
        setProductivityDetail(withTaps(last, queued))
        setNow(new Date())
      }
      if (last?.counters && !last.counters.current && last.counters.received > 0) openFinish()
    } catch (error) {
      taps.current = []
      setTapError(errorMessage(error, 'No se pudo completar la acción.'))
    } finally {
      draining.current = false
      setTapping(false)
      queueSync()
    }
  }

  const tap = (unit) => {
    setTapError(null)
    if (taps.current.length && taps.current[taps.current.length - 1] === -unit) taps.current.pop()
    else taps.current.push(unit)
    setProductivityDetail((current) => withTaps(current, unit))
    drainTaps()
  }

  const handlePlus = () => {
    tap(1)
    const id = Date.now()
    setPops((current) => [...current, id])
    setFaceBump((current) => current + 1)
    setTimeout(() => setPops((current) => current.filter((pop) => pop !== id)), 900)
  }
  const handleMinus = () => tap(-1)

  const openFinish = async () => {
    try {
      setActing(true)
      const response = await workstation(token, productivityDetail?.id, false)
      setProductivityDetail(response.data?.productivity_detail ?? null)
      setProductivityDetails(response.data?.productivity_details ?? [])
      if (!response.data?.productivity_detail) {
        Toast.fire({ icon: 'info', title: 'Este puesto ya no tiene un trabajo en curso.' })
        return
      }
      setFinishError(null)
      setFinishErrors({})
      setFinishModal(true)
    } catch (error) {
      Toast.fire({ icon: 'error', title: errorMessage(error, 'No se pudo cargar el trabajo.') })
    } finally {
      setActing(false)
    }
  }

  const handleFinish = async (quantities, units = null, rolls = null, lotComplete = null) => {
    try {
      setActing(true)
      setFinishError(null)
      setFinishErrors({})
      const response = await finish(
        token,
        quantities,
        units,
        productivityDetail?.id,
        rolls,
        lotComplete,
      )
      const reference = [
        productivityDetail?.reference?.code,
        productivityDetail?.production_order?.lot,
      ]
        .filter(Boolean)
        .join('-')
      setResult(response.data)
      setProductivityDetail(null)
      setProductivityDetails((list) => list.filter((row) => row.id !== productivityDetail?.id))
      setScanned(null)
      setFinishModal(false)
      setFinishedMessage(
        productivityDetail?.creates_ingress && response.data?.movement_details?.length
          ? `Acción realizada: trabajo en la referencia ${reference} finalizado. El ingreso quedó pendiente de aprobación en Movimientos.`
          : `Acción realizada: trabajo de la referencia ${reference} finalizado en ${workstationNames || 'el puesto'}.`,
      )
      workstation(token)
        .then((fresh) => {
          setProductivityDetails(fresh.data?.productivity_details ?? [])
          setReferenceOptions(fresh.data?.reference_options ?? [])
        })
        .catch(() => null)
      onFinished?.()
    } catch (error) {
      setFinishErrors(error?.errors ?? {})
      if (
        !Object.keys(error?.errors ?? {}).some(
          (key) => key === 'lot_complete' || /^rolls\.\d+\./.test(key),
        )
      )
        setFinishError(errorMessage(error, 'No se pudo finalizar el trabajo.'))
      queueSync()
    } finally {
      setActing(false)
    }
  }

  const current = productivityDetail ?? scanned
  const rule = current?.rule
  const sequenceReady = scanned?.sequence?.ready !== false
  const registered = scanned?.registered ?? null
  const counters = scanned?.measurement === 'units' ? scanned?.counters : null
  const processName = station?.process?.name ?? 'este proceso'
  const pickingGroup =
    !productivityDetail && (scanned?.groups ?? []).length > 1 && (!scanned?.group || choosingGroup)
  const unitsBlock = !counters
    ? null
    : !counters.details?.length
      ? {
          title: `Esta referencia aún no ha llegado a ${processName}: no se puede iniciar.`,
          detail: `No hay traslados aprobados hacia ${processName}, así que no hay unidades para trabajar. Primero se debe trasladar y aprobar el lote en Movimientos.`,
        }
      : !counters.current
        ? {
            title: `Esta referencia ya está completa en ${processName}: no se puede iniciar.`,
            detail: `Ya se hicieron las ${formatNumber(counters.produced)} unidades recibidas.`,
          }
        : !productivityDetail && !scanned?.scheduled && !pickingGroup && !scanned?.free_start
          ? {
              title: `Esta referencia no está programada para ${station?.workstation?.name} en este turno: no se puede iniciar.`,
            }
          : null
  const busyMembers = scanned?.programmed
    ? (scanned.employees ?? []).filter((employee) => employee.busy_in)
    : []
  const replacementOf = (employee) =>
    (scanned?.replacements ?? []).find((option) => option.id === replacements[employee.id])
  const workingEmployees = [
    ...(scanned?.employees ?? []).filter(
      (employee) => !removedEmployees.includes(employee.id) && !busyMembers.includes(employee),
    ),
    ...busyMembers.map(replacementOf).filter(Boolean),
    ...(scanned?.borrowable ?? []).filter((employee) => addedEmployees.includes(employee.id)),
  ]
  const scannedCapacity =
    !productivityDetail && rule
      ? capacityFor(rule, workingEmployees.length, scanned?.measurement === 'units')
      : null
  const ruleShown = productivityDetail
    ? rule
    : rule && {
        ...rule,
        people: scannedCapacity?.people ?? null,
        time: scannedCapacity?.time ?? null,
        time_unit: scannedCapacity?.time_unit ?? null,
        base_time: scannedCapacity?.base_time ?? null,
      }
  // Con trabajo en curso, la tarjeta del tiempo estimado solo sale si la regla lo da; si no, el tiempo trabajando sube
  const showEstimate = !productivityDetail || (!!rule && !!ruleShown?.people)
  const staffBlock =
    !productivityDetail && scanned && !pickingGroup && !workingEmployees.length
      ? !(scanned.employees ?? []).length && !removedEmployees.length
        ? {
            title: `No hay empleados asociados a ${station?.workstation?.name}.`,
          }
        : {
            title: 'No hay personas para trabajar.',
          }
      : null
  const people = workingEmployees.length
  const capacities = [...(rule?.capacities ?? [])]
    .filter((capacity) => Number(capacity.people) > 0)
    .sort(
      (a, b) =>
        Math.abs(a.people - people) - Math.abs(b.people - people) ||
        Number(a.people) - Number(b.people),
    )
  const nearest = capacities[0]
  const personas = (count) => `${count} ${Number(count) === 1 ? 'persona' : 'personas'}`
  const capacityBlock =
    !productivityDetail && rule && people && !scannedCapacity
      ? scanned?.measurement === 'units'
        ? { title: 'No hay un tiempo por persona configurado para este trabajo.' }
        : {
            title: `No hay un tiempo de trabajo configurado para ${personas(people)}.`,
            detail: nearest
              ? `La más cercana es para ${personas(nearest.people)}: ${
                  Number(nearest.people) < people
                    ? `retira ${personas(people - nearest.people)}`
                    : `agrega ${personas(nearest.people - people)}`
                } del grupo de trabajo.`
              : 'La regla no tiene tiempos configurados; pide que la completen.',
            capacities: [...capacities].sort((a, b) => a.people - b.people),
            nearest,
          }
      : null
  const startBlock = unitsBlock ?? staffBlock ?? capacityBlock
  // El lote aún no termina en el puesto anterior de la cadena: ese aviso va antes que cualquier otro
  const sequenceBlock = !productivityDetail && !!scanned && !registered && !sequenceReady
  const byUnits =
    (ruleShown?.base_time !== null && ruleShown?.base_time !== undefined) ||
    scanned?.measurement === 'units'
  const multiplier = (productivityDetail ?? scanned)?.multiplier ?? null
  const factor = Number(multiplier?.factor) || 1
  const ruleTime = ruleShown?.base_time ?? rule?.capacities?.[0]?.time ?? null
  const perPerson = byUnits
    ? {
        time: ruleTime === null || ruleTime === undefined ? null : Number(ruleTime) * factor,
        rule_time: ruleTime,
        time_unit: ruleShown?.time_unit ?? rule?.capacities?.[0]?.time_unit,
      }
    : null
  // Con el +1, la meta de la programación (no es un tope); en ETIQUETADO, lo que le falta a la curva del lote
  const quota = productivityDetail
    ? (productivityDetail.scheduled?.units ??
      (productivityDetail.counts_at_finish
        ? (productivityDetail.destinations ?? []).reduce(
            (total, destination) =>
              total +
              (destination.sizes ?? []).reduce((sum, size) => sum + Number(size.quantity || 0), 0),
            0,
          )
        : undefined))
    : (scanned?.scheduled?.settings?.scheduled?.units ??
      (scanned?.counts_at_finish ? scanned?.pending_units : undefined))
  const together = (productivityDetail ? productivityDetail.companions : scanned?.companions) ?? []
  const siblings = (productivityDetail ? productivityDetail.siblings : scanned?.siblings)?.filter(
    (sibling) => !together.some((companion) => companion.id === sibling.id),
  )
  const plusRows = productivityDetail
    ? [{ ...productivityDetail, name: station?.workstation?.name }, ...together]
    : []
  const canPlusRow = (row) => !!row.counters?.current && !(row.units_limit?.available < 1)
  const plusOpen = plusRows.some(canPlusRow)
  const workstationNames = [station?.workstation?.name, ...together.map((row) => row.name)]
    .filter(Boolean)
    .join(' + ')
  const quotaMinutes =
    byUnits && quota !== null && quota !== undefined && perPerson?.time && ruleShown?.people
      ? ((perPerson.time_unit === 'seg' ? perPerson.time / 60 : perPerson.time) * quota) /
        ruleShown.people
      : null
  const quotaReached =
    !!productivityDetail &&
    quota !== null &&
    quota !== undefined &&
    Number(productivityDetail.produced) >= Number(quota)
  const canStart =
    !!station &&
    !!scanned &&
    !!rule &&
    !busy &&
    sequenceReady &&
    !registered &&
    !startBlock &&
    !pickingGroup &&
    workingEmployees.length > 0 &&
    busyMembers.every((employee) => replacements[employee.id])

  const header = (
    <div className="d-flex align-items-center justify-content-between gap-2 mb-3 mb-md-4">
      <div className="d-flex align-items-center">
        <IoMdArrowDropright className="text-kanri-red" size={32} />
        <span className="fw-bold fs-5 font-montserrat">Registrar Trabajo</span>
      </div>
      <div className="d-flex flex-wrap align-items-center justify-content-end gap-2">
        <span className="ws-clock-badge font-inter">
          <Clock size={14} />
          Hora actual:{' '}
          <strong>
            {formatTime(
              `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`,
            )}
          </strong>
        </span>
        {onChangeWorkstation && (
          <CButton
            color="secondary"
            size="sm"
            className="font-inter fw-medium"
            onClick={onChangeWorkstation}
          >
            Mi puesto
          </CButton>
        )}
        {onBack && (
          <CButton
            className="d-flex align-items-center gap-2 font-poppins btn-primary-revolve"
            onClick={onBack}
          >
            <ArrowLeftCircle size={16} /> Volver
          </CButton>
        )}
      </div>
    </div>
  )

  if (loading) {
    return (
      <CCard className="mb-4 p-3 p-md-4 shadow-sm border-0">
        {header}
        <div className="d-flex flex-column align-items-center justify-content-center py-5">
          <CSpinner size="sm" className="text-kanri-navy" />
          <span className="font-inter fs-sm fw-semibold mt-3 text-kanri-muted">
            Abriendo el puesto de trabajo...
          </span>
        </div>
      </CCard>
    )
  }

  if (!token || stationError) {
    return (
      <CCard className="mb-4 p-3 p-md-4 shadow-sm border-0">
        {header}
        <div className="ws-empty">
          <div className="ws-empty-icon">
            {token ? <AlertTriangle size={30} /> : <ScanLine size={30} />}
          </div>
          <span className="fw-bold font-montserrat text-kanri-strong">
            {token ? 'No se puede registrar trabajo' : 'Escanea el QR del puesto'}
          </span>
          <p className="font-inter fs-sm text-kanri-muted mb-3">
            {token ? stationError : 'Escanea el QR del puesto para registrar trabajo.'}
          </p>
          {token && nextShift && (
            <div className="ws-next-shift font-inter mb-3">
              <span className="ws-next-shift-icon">
                <Clock size={20} />
              </span>
              <div className="d-flex flex-column text-start">
                <span className="ws-data-label">Próximo turno</span>
                <span className="fw-bold text-kanri-strong">
                  {nextShiftDay(nextShift.date, now)} a las {formatTime(nextShift.start_time)}
                </span>
                <span className="fs-xs text-kanri-muted">
                  {countdown(new Date(`${nextShift.date}T${nextShift.start_time}`), now)}
                </span>
              </div>
            </div>
          )}
        </div>
      </CCard>
    )
  }

  const { workstation: ws, shift, path: parentPath } = station
  const progress = shiftProgress(shift, now)

  const elapsedMs = productivityDetail ? now - toDate(productivityDetail.start) : 0
  const openStop =
    productivityDetail?.open_stop &&
    (productivityDetail.open_stop.type !== 'programmed' ||
      now < toDate(productivityDetail.open_stop.end))
      ? productivityDetail.open_stop
      : null
  const stops = productivityDetail?.stops ?? []
  const stopMs = stops.reduce((total, stop) => {
    const from = toDate(stop.start)
    const to = stop.end ? Math.min(toDate(stop.end), now) : now
    return from ? total + Math.max(0, to - from) : total
  }, 0)
  const stopSeconds = stopMs / 1000
  const workedSeconds = Math.max(0, Math.floor((elapsedMs - stopMs) / 1000))
  const estimateMinutes =
    quotaMinutes ??
    (ruleShown?.time
      ? ruleShown.time_unit === 'seg'
        ? Number(ruleShown.time) / 60
        : Number(ruleShown.time)
      : null)
  const perUnit = byUnits && quotaMinutes === null
  const groupPeople = productivityDetail
    ? Number(productivityDetail.hour?.people) || (productivityDetail.employees ?? []).length
    : workingEmployees.length
  const groupPace =
    perUnit && perPerson?.time && groupPeople > 1
      ? Math.round((Number(perPerson.time) / groupPeople) * 10) / 10
      : null
  const finishAt =
    productivityDetail && estimateMinutes !== null && !perUnit
      ? new Date(
          toDate(productivityDetail.start).getTime() + (estimateMinutes * 60 + stopSeconds) * 1000,
        )
      : null
  const hourNow = hourStatus(productivityDetail, stops, now)
  const shiftOver = !!productivityDetail?.shift_end && now >= toDate(productivityDetail.shift_end)

  return (
    <CCard className="mb-4 p-3 p-md-4 shadow-sm border-0 animate-fade-in">
      {header}

      {productivityDetail && openStop && (
        <div className="ws-stop-strip font-inter mb-3">
          <div className="ws-stop-strip-info">
            <PauseCircle size={24} className="ws-stop-strip-icon flex-shrink-0" />
            <div className="d-flex flex-column">
              <span className="ws-stop-strip-title">
                {openStop.type === 'programmed'
                  ? 'PARADA PROGRAMADA'
                  : openStop.automatic
                    ? 'PARADA AUTOMÁTICA'
                    : 'EN PARADA'}{' '}
                · {openStop.name}
              </span>
              <span className="fs-xs">
                Desde las {formatDateTime(openStop.start)}
                {openStop.type === 'programmed' &&
                  ` · termina sola a las ${formatDateTime(openStop.end)}`}
                {openStop.automatic &&
                  ` · se quita sola cuando ${productivityDetail.units_limit?.from ?? 'el otro puesto'} suelte unidades`}
                {' · '}No se puede finalizar el trabajo en parada.
              </span>
            </div>
          </div>
          <div className="ws-stop-strip-actions">
            <span className="ws-stop-strip-clock">
              {openStop.type === 'programmed' && openStop.end
                ? formatClock(Math.max(0, toDate(openStop.end) - now) / 1000)
                : formatClock((now - toDate(openStop.start)) / 1000)}
            </span>
            {openStop.type !== 'programmed' && !openStop.automatic && (
              <CButton
                className="ws-stop-strip-button font-inter fw-semibold d-flex align-items-center justify-content-center gap-2 border-0 px-3 py-2"
                disabled={busy}
                onClick={handleEndStop}
              >
                <PlayCircle size={16} />
                Terminar parada
              </CButton>
            )}
          </div>
        </div>
      )}

      <div className={`ws-hero mb-2 ${productivityDetail && openStop ? 'ws-paused' : ''}`}>
        <div className="d-flex flex-column flex-xl-row justify-content-between align-items-xl-center gap-3">
          <div className="d-flex align-items-center gap-3">
            <div className="ws-hero-icon">
              <Factory size={24} />
            </div>
            <div className="d-flex flex-column">
              <span className="ws-hero-label">PROCESO ACTUAL</span>
              {parentPath && <span className="ws-hero-path">{parentPath}</span>}
              <span className="ws-hero-name">{workstationNames || ws.name}</span>
            </div>
          </div>
          <div className="ws-hero-cards">
            <div className="ws-shift ws-shift-card font-inter">
              <span className="ws-shift-badge">
                <span className="ws-shift-dot" />
                Turno disponible
              </span>
              <span className="ws-shift-day">{dateParts(shift.date).day}</span>
              <span className="fs-xs ws-shift-date">{dateParts(shift.date).weekday}</span>
            </div>
            <div className="ws-shift ws-shift-card ws-hours-card font-inter">
              <span className="fw-bold fs-xs ws-shift-date">HORARIO</span>
              <span className="ws-shift-hours">
                <Clock size={15} />
                {formatTime(shift.start_time)}
                <ArrowRight size={14} className="ws-shift-arrow" />
                {formatTime(shift.end_time)}
              </span>
              <div
                className="ws-shift-progress"
                role="progressbar"
                aria-valuenow={progress.percentage}
                aria-valuemin={0}
                aria-valuemax={100}
              >
                <span style={{ width: `${progress.percentage}%` }} />
              </div>
              <span className="fs-xs ws-shift-date">{progress.text}</span>
            </div>
            {shift.settings?.goal_hour && (
              <div className="ws-shift ws-goal font-inter">
                <span className="fw-bold fs-xs ws-shift-date">META POR HORA</span>
                <span className="ws-goal-value">{shift.settings.goal_hour}</span>
                <span className="fs-xs ws-shift-date">unidades</span>
              </div>
            )}
          </div>
        </div>
      </div>

      <CRow className={`gx-4 gy-4 mt-1 ${productivityDetail && openStop ? 'ws-paused-row' : ''}`}>
        <CCol
          xs={12}
          sm={productivityDetail ? 6 : 12}
          lg={productivityDetail ? 6 : 7}
          xl={productivityDetail ? (showEstimate ? 3 : 4) : 7}
        >
          <div className="h-100">
            {scanning ? (
              <div className="d-flex flex-column align-items-center gap-3">
                <QrScanner
                  onScan={handleScan}
                  accept={(text) => productionOrderUuid(text).error ?? null}
                  onError={(message) => {
                    setScanning(false)
                    setCameraError(message)
                  }}
                />
                <span className="font-inter fs-sm text-kanri-muted text-center">
                  Apunta la cámara al QR de la ficha técnica impresa
                </span>
                <CButton
                  size="sm"
                  color="secondary"
                  className="font-inter d-flex align-items-center gap-1"
                  onClick={() => setScanning(false)}
                >
                  <X size={14} />
                  Cancelar
                </CButton>
              </div>
            ) : loadingReference ? (
              <div className="d-flex flex-column align-items-center justify-content-center py-5">
                <CSpinner size="sm" className="text-kanri-navy" />
                <span className="font-inter fs-sm fw-semibold mt-3 text-kanri-muted">
                  Buscando la referencia...
                </span>
              </div>
            ) : current ? (
              <div className="font-inter h-100">
                <div className="ws-reference-card h-100">
                  {!productivityDetail && (
                    <AppTooltip content="Cambiar referencia" placement="top">
                      <button
                        type="button"
                        className="ws-reference-change"
                        aria-label="Cambiar referencia"
                        onClick={changeReference}
                      >
                        <RefreshCcw size={18} />
                      </button>
                    </AppTooltip>
                  )}
                  <span className="ws-reference-card-label">
                    {productivityDetail
                      ? 'Se está trabajando la referencia'
                      : 'Referencia escaneada'}
                  </span>
                  <span className="ws-reference-card-code">
                    {[current.reference?.code, current.production_order?.lot]
                      .filter(Boolean)
                      .join('-') || '—'}
                  </span>
                </div>
              </div>
            ) : (
              <button type="button" className="ws-scan-zone" onClick={startScan}>
                <span className="ws-scan-icon">
                  <ScanLine size={34} />
                </span>
                <span className="fw-bold font-montserrat text-kanri-strong">
                  {result ? 'Escanear siguiente referencia' : 'Seleccionar referencia'}
                </span>
                <span className="font-inter fs-sm text-kanri-muted">
                  Toca aquí y escanea el QR de la ficha técnica impresa
                </span>
              </button>
            )}
            {(cameraError || referenceError) && !scanning && (
              <div className="ws-alert mt-3 font-inter fs-sm">
                <AlertTriangle size={16} className="flex-shrink-0" />
                <span>{cameraError || referenceError}</span>
              </div>
            )}
            {!current && !scanning && !loadingReference && referenceOptions.length > 0 && (
              <div className="mt-3">
                <Select
                  options={referenceOptions}
                  value={null}
                  onChange={(option) => option && loadReference(option.value)}
                  placeholder="O busca la referencia..."
                  noOptionsMessage={() => 'No hay referencias disponibles'}
                  menuPortalTarget={document.body}
                  menuPosition="fixed"
                  isSearchable
                  classNamePrefix="react-select"
                  className="font-inter select-placeholder-sm"
                />
              </div>
            )}
            {!productivityDetail && !scanning && !scanned && productivityDetails.length > 0 && (
              <div className="d-flex flex-column gap-2 mt-3">
                <span className="fw-bold font-montserrat text-kanri-strong">
                  Trabajos en curso en este puesto
                </span>
                {productivityDetails.map((row) => (
                  <button
                    key={row.id}
                    type="button"
                    disabled={busy}
                    onClick={() => openInProgress(row.id)}
                    className="bg-kanri-navy text-white border-0 rounded-3 p-3 text-start w-100 d-flex flex-column gap-1 font-inter"
                  >
                    <span className="fw-bold font-montserrat">
                      {[row.reference?.code, row.production_order?.lot].filter(Boolean).join('-')}
                    </span>
                    <span className="fs-sm d-flex align-items-center gap-1">
                      <Users size={14} className="flex-shrink-0" />
                      {(row.employees ?? []).map((employee) => employee.name).join(', ')}
                    </span>
                    <span className="fs-sm">
                      {formatNumber(row.produced)}
                      {row.scheduled?.units !== undefined &&
                        ` / ${formatNumber(row.scheduled.units)}`}{' '}
                      unidades
                    </span>
                  </button>
                ))}
              </div>
            )}
          </div>
        </CCol>

        {showEstimate && (
          <CCol
            xs={12}
            sm={productivityDetail ? 6 : 12}
            lg={productivityDetail ? 6 : 5}
            xl={productivityDetail ? 3 : 5}
          >
            <div className="h-100">
              <div className="font-inter h-100">
                {!current ? (
                  <div className="d-flex flex-column align-items-center justify-content-center text-center text-kanri-muted fs-sm py-4 h-100">
                    <img src={no_data} alt="" className="img-fluid empty-state-img mb-2" />
                    Escanea la referencia para ver el tiempo de trabajo.
                  </div>
                ) : sequenceBlock ? (
                  <div className="ws-capacity-warning h-100">
                    <AlertTriangle size={34} />
                    <span className="fs-4 fw-bold">¡Espera! No puedes iniciar esta referencia</span>
                    <span>{scanned.sequence.message}</span>
                    <span className="fs-sm fw-semibold">
                      Primero debe terminar en el puesto anterior; después sí se trabaja aquí.
                    </span>
                  </div>
                ) : !rule ? (
                  <div className="ws-alert fs-sm">
                    <AlertTriangle size={16} className="flex-shrink-0" />
                    <span>
                      No hay un tiempo de trabajo configurado para esta referencia en este puesto.
                      Pide que lo configuren antes de iniciar.
                    </span>
                  </div>
                ) : (
                  <div className="d-flex flex-column gap-3 h-100">
                    {!productivityDetail &&
                      !perUnit &&
                      perPerson?.time !== null &&
                      perPerson?.time !== undefined && (
                        <div className="ws-rule-stats">
                          <div className="ws-rule-stat">
                            <span className="ws-rule-stat-value">1</span>
                            <span className="ws-data-label">Persona</span>
                          </div>
                          <div className="ws-rule-stat">
                            <span className="ws-rule-stat-value">
                              {formatNumber(perPerson.time)}
                              <small>{perPerson.time_unit === 'min' ? 'min' : 'seg'}</small>
                            </span>
                            <span className="ws-data-label">
                              {factor !== 1
                                ? `${formatNumber(perPerson.rule_time)} × ${formatNumber(factor)} ${multiplier.label.toLowerCase()}`
                                : 'Tiempo por persona'}
                            </span>
                          </div>
                        </div>
                      )}

                    {ruleShown.people ? (
                      <div className={`ws-rule-total ${productivityDetail ? 'flex-grow-1' : ''}`}>
                        <span className="ws-rule-total-label">
                          {perUnit
                            ? 'Tiempo por persona'
                            : byUnits
                              ? 'Tiempo total'
                              : 'Tiempo estimado'}
                        </span>
                        {perUnit ? (
                          <span className="ws-rule-total-value">
                            {formatNumber(perPerson.time)}
                            <small>{perPerson.time_unit === 'min' ? 'min' : 'seg'}</small>
                          </span>
                        ) : quotaMinutes !== null || estimateMinutes >= 60 ? (
                          <span className="ws-rule-total-value">
                            {durationParts(estimateMinutes).hours > 0 && (
                              <>
                                {durationParts(estimateMinutes).hours}
                                <small>h</small>{' '}
                              </>
                            )}
                            {durationParts(estimateMinutes).minutes}
                            <small>min</small>
                          </span>
                        ) : (
                          <span className="ws-rule-total-value">
                            {formatNumber(ruleShown.time)}
                            <small>{ruleShown.time_unit === 'min' ? 'min' : 'seg'}</small>
                          </span>
                        )}
                        <span className="ws-rule-total-detail">
                          {perUnit
                            ? factor !== 1
                              ? `Una prenda por persona: ${formatNumber(perPerson.rule_time)} × ${formatNumber(factor)} ${multiplier.label.toLowerCase()}`
                              : 'Lo que tarda una persona en una prenda'
                            : quotaMinutes !== null
                              ? `${formatNumber(quota)} unidades × ${formatNumber(perPerson.time)} ${perPerson.time_unit === 'min' ? 'min' : 'seg'} ÷ ${ruleShown.people} ${Number(ruleShown.people) === 1 ? 'persona' : 'personas'}`
                              : `Para ${ruleShown.people} ${Number(ruleShown.people) === 1 ? 'persona' : 'personas'}`}
                        </span>
                        {groupPace !== null && (
                          <span className="ws-rule-total-detail fw-bold">
                            Con {groupPeople} personas trabajando a la vez sale una prenda cada{' '}
                            {formatNumber(groupPace)}{' '}
                            {perPerson.time_unit === 'min' ? 'min' : 'seg'}
                          </span>
                        )}
                        {finishAt && (
                          <span className="ws-rule-total-detail fw-bold">
                            Deberían terminar a las {clockOf(finishAt)}
                            {stopSeconds > 0 && ' (con las paradas)'}
                          </span>
                        )}
                      </div>
                    ) : null}

                    {!productivityDetail && scanned && registered && (
                      <div className="ws-alert ws-alert-danger fs-sm">
                        <Ban size={18} className="flex-shrink-0" />
                        <div className="d-flex flex-column gap-1">
                          <span className="fw-semibold">
                            Esta referencia ya pasó por {ws.name}: no se puede volver a trabajar
                            aquí.
                          </span>
                          <span className="fs-xs">
                            {registered.end
                              ? `Se trabajó el ${formatDate(registered.start)} de ${formatDateTime(registered.start)} a ${formatDateTime(registered.end)}.`
                              : `Se está trabajando desde el ${formatDate(registered.start)} a las ${formatDateTime(registered.start)}.`}
                          </span>
                        </div>
                      </div>
                    )}

                    {!productivityDetail &&
                      scanned &&
                      !registered &&
                      capacityBlock &&
                      !staffBlock &&
                      !unitsBlock && (
                        <div className="ws-capacity-warning">
                          <Info size={34} />
                          <div className="d-flex flex-column align-items-center text-center gap-2">
                            <span>{capacityBlock.title}</span>
                            {capacityBlock.detail && (
                              <span className="fs-sm fw-normal">{capacityBlock.detail}</span>
                            )}
                            {capacityBlock.capacities?.length > 0 && (
                              <div className="d-flex flex-wrap justify-content-center gap-2">
                                {capacityBlock.capacities.map((capacity) => (
                                  <span
                                    key={capacity.people}
                                    className={`status-badge ${capacity === capacityBlock.nearest ? 'status-badge-approved fw-bold' : 'status-badge-empty'}`}
                                  >
                                    {personas(capacity.people)} · {formatNumber(capacity.time)}{' '}
                                    {capacity.time_unit === 'seg' ? 'seg' : 'min'}
                                  </span>
                                ))}
                              </div>
                            )}
                          </div>
                        </div>
                      )}

                    {!productivityDetail &&
                      scanned &&
                      !registered &&
                      startBlock &&
                      startBlock !== capacityBlock &&
                      !staffBlock && (
                        <div className="ws-alert ws-alert-danger fs-sm">
                          <Ban size={18} className="flex-shrink-0" />
                          <div className="d-flex flex-column gap-1">
                            <span className="fw-semibold">{startBlock.title}</span>
                            <span className="fs-xs">{startBlock.detail}</span>
                          </div>
                        </div>
                      )}

                    {!productivityDetail && scanned && !registered && !startBlock && (
                      <div className="ws-alert ws-alert-neutral fs-sm">
                        <Clock size={18} className="flex-shrink-0" />
                        <span className="fw-semibold">
                          El registro de trabajo iniciará a las {formatDateTime(scanned.start)}.
                        </span>
                      </div>
                    )}
                  </div>
                )}
              </div>
            </div>
          </CCol>
        )}

        {productivityDetail && (
          <CCol xs={12} sm={6} lg={6} xl={showEstimate ? 4 : 5}>
            <div className="ws-time-card ws-time-card-clock h-100 font-inter">
              <span className="ws-time-title">
                {openStop ? (
                  <>En pausa · {openStop.name}</>
                ) : (
                  <>
                    <span className="ws-time-pulse" /> Tiempo trabajando
                  </>
                )}
              </span>
              <FallingClock value={formatClock(workedSeconds)} />
              <span className="ws-time-since">
                Desde las {formatDateTime(productivityDetail.start)}
              </span>
            </div>
          </CCol>
        )}

        {productivityDetail && (
          <CCol xs={12} sm={6} lg={6} xl={showEstimate ? 2 : 3}>
            <div className="ws-time-card ws-time-card-clock ws-time-card-stops h-100 font-inter">
              <span className="ws-time-title">Tiempo en paradas</span>
              <svg
                viewBox="0 0 64 64"
                className={`ws-stop-clock ${openStop ? 'ws-stop-clock-running' : ''}`}
                aria-hidden="true"
              >
                <circle cx="32" cy="32" r="28" fill="none" stroke="#fff" strokeWidth="4" />
                {[0, 90, 180, 270].map((angle) => (
                  <line
                    key={angle}
                    x1="32"
                    y1="8"
                    x2="32"
                    y2="13"
                    stroke="#fff"
                    strokeWidth="3"
                    strokeLinecap="round"
                    transform={`rotate(${angle} 32 32)`}
                  />
                ))}
                <line
                  className="ws-stop-clock-hour"
                  x1="32"
                  y1="32"
                  x2="32"
                  y2="20"
                  stroke="#fff"
                  strokeWidth="4"
                  strokeLinecap="round"
                />
                <line
                  className="ws-stop-clock-minute"
                  x1="32"
                  y1="32"
                  x2="32"
                  y2="12"
                  stroke="#fff"
                  strokeWidth="3"
                  strokeLinecap="round"
                  style={
                    openStop
                      ? undefined
                      : { transform: `rotate(${((stopSeconds / 60) % 60) * 6}deg)` }
                  }
                />
                <circle cx="32" cy="32" r="3.5" fill="#fff" />
              </svg>
              <span className="ws-stop-minutes">
                {Math.round(stopSeconds / 60)}
                <small>min</small>
              </span>
              <span className="ws-time-since">
                {openStop
                  ? `En curso: ${openStop.name}`
                  : stops.length
                    ? `No cuentan como trabajo`
                    : 'Sin paradas'}
              </span>
            </div>
          </CCol>
        )}

        {!productivityDetail && scanned && rule && sequenceReady && !registered && !unitsBlock && (
          <CCol xs={12}>
            <div className="position-relative p-3 p-md-4 border rounded-3 border-kanri">
              <div className="position-absolute bg-white px-2 py-1 d-flex align-items-center gap-2 fw-bold font-montserrat section-legend-pos-lg fs-xs tracking-wide text-kanri-accent">
                <Users size={14} /> GRUPO DE TRABAJO
              </div>
              <div className="font-inter pt-2 d-flex flex-column gap-3">
                {staffBlock && (
                  <div className="ws-alert ws-alert-danger fs-sm">
                    <Ban size={18} className="flex-shrink-0" />
                    <div className="d-flex flex-column gap-1">
                      <span className="fw-semibold">{staffBlock.title}</span>
                      <span className="fs-xs">{staffBlock.detail}</span>
                    </div>
                  </div>
                )}
                {!pickingGroup && (scanned.groups ?? []).length > 1 && (
                  <AppTooltip content="Cambiar grupo" placement="top">
                    <button
                      type="button"
                      className="ws-reference-change ws-group-change"
                      aria-label="Cambiar grupo"
                      disabled={busy}
                      onClick={() => setChoosingGroup(true)}
                    >
                      <RefreshCcw size={18} />
                    </button>
                  </AppTooltip>
                )}
                {pickingGroup ? (
                  <GroupPicker
                    groups={scanned.groups}
                    busy={busy || loadingReference}
                    onPick={(group) => loadReference(scanned.production_order.uuid, group)}
                  />
                ) : scanned.programmed ? (
                  <TeamGrid
                    employees={scanned.employees ?? []}
                    wsName={ws.name}
                    replacementOf={replacementOf}
                    options={(scanned.replacements ?? [])
                      .filter((option) => !Object.values(replacements).includes(option.id))
                      .map((option) => ({
                        value: option.id,
                        label: `${option.name} · ${option.workstation ?? ''}`,
                      }))}
                    onReplace={(employee, id) =>
                      setReplacements((current) => ({ ...current, [employee.id]: id }))
                    }
                    onUndo={(employee) =>
                      setReplacements((current) => ({ ...current, [employee.id]: undefined }))
                    }
                    busy={busy}
                  />
                ) : (
                  <div className="d-flex flex-wrap gap-2">
                    {(scanned.employees ?? [])
                      .filter((employee) => !removedEmployees.includes(employee.id))
                      .map((employee) => (
                        <span
                          key={employee.id}
                          className={`${employee.borrowed_from ? 'ws-borrowed-chip' : 'ws-own-chip'} d-flex align-items-center gap-2 fs-sm rounded-2 px-2 py-1`}
                        >
                          <span>
                            <span className="fw-semibold text-kanri-strong">{employee.name}</span>
                            <span
                              className={`fw-semibold ${employee.borrowed_from ? 'ws-borrowed-from' : 'ws-own-from'}`}
                            >
                              {' '}
                              · {String(employee.borrowed_from ?? ws.name ?? '').toUpperCase()}
                            </span>
                          </span>
                          {!scanned.programmed && (
                            <button
                              type="button"
                              className="btn btn-sm p-0 border-0 text-kanri-muted d-flex"
                              aria-label={`Retirar a ${employee.name}`}
                              disabled={busy}
                              onClick={() =>
                                setRemovedEmployees((current) => [...current, employee.id])
                              }
                            >
                              <X size={16} />
                            </button>
                          )}
                        </span>
                      ))}
                    {(scanned.borrowable ?? [])
                      .filter((employee) => addedEmployees.includes(employee.id))
                      .map((employee) => (
                        <span
                          key={employee.id}
                          className="ws-borrowed-chip d-flex align-items-center gap-2 fs-sm rounded-2 px-2 py-1"
                        >
                          <span>
                            <span className="fw-semibold text-kanri-strong">{employee.name}</span>
                            <span className="fw-semibold ws-borrowed-from">
                              {' '}
                              · {String(employee.workstation ?? '').toUpperCase()}
                            </span>
                          </span>
                          <button
                            type="button"
                            className="btn btn-sm p-0 border-0 text-kanri-muted d-flex"
                            aria-label={`Quitar a ${employee.name}`}
                            disabled={busy}
                            onClick={() =>
                              setAddedEmployees((current) =>
                                current.filter((id) => id !== employee.id),
                              )
                            }
                          >
                            <X size={16} />
                          </button>
                        </span>
                      ))}
                  </div>
                )}

                {!scanned.programmed &&
                  (removedEmployees.length > 0 || (scanned.busy_employees ?? []).length > 0) && (
                    <div className="d-flex flex-wrap align-items-center gap-2">
                      {(scanned.busy_employees ?? []).map((employee) => (
                        <span
                          key={`busy-${employee.id}`}
                          className="d-flex align-items-center gap-2 fs-sm border rounded-2 px-2 py-1 text-kanri-muted"
                        >
                          <span>
                            <span className="text-decoration-line-through">{employee.name}</span>
                          </span>
                          <span className="d-flex align-items-center gap-1 fs-2xs text-nowrap">
                            <Lock size={13} /> Ocupado en {employee.busy_in}
                          </span>
                        </span>
                      ))}
                      {(scanned.employees ?? [])
                        .filter((employee) => removedEmployees.includes(employee.id))
                        .map((employee) => (
                          <span
                            key={employee.id}
                            className="d-flex align-items-center gap-2 fs-sm border rounded-2 px-2 py-1 text-kanri-muted"
                          >
                            <span>
                              <span className="text-decoration-line-through">{employee.name}</span>
                            </span>
                            <button
                              type="button"
                              className="btn btn-sm p-0 border-0 text-kanri-muted d-flex"
                              aria-label={`Devolver a ${employee.name}`}
                              title="Devolver"
                              disabled={busy}
                              onClick={() =>
                                setRemovedEmployees((current) =>
                                  current.filter((id) => id !== employee.id),
                                )
                              }
                            >
                              <RotateCcw size={14} />
                            </button>
                          </span>
                        ))}
                    </div>
                  )}

                {!scanned.programmed && (
                  <Select
                    options={(scanned.borrowable ?? [])
                      .filter((employee) => !addedEmployees.includes(employee.id))
                      .map((employee) => ({
                        ...employee,
                        value: employee.id,
                        label: `${employee.name} ${employee.workstation ?? ''}`,
                      }))}
                    value={null}
                    onChange={(option) =>
                      option && setAddedEmployees((current) => [...current, option.value])
                    }
                    isOptionDisabled={(option) => option.busy}
                    isDisabled={busy}
                    isSearchable
                    filterOption={customFilterOption}
                    placeholder={`Agregar persona de otro puesto de ${station?.process?.name ?? 'este proceso'}...`}
                    noOptionsMessage={() => 'No hay más personas en este proceso'}
                    menuPortalTarget={document.body}
                    menuPosition="fixed"
                    classNamePrefix="react-select"
                    className="font-inter select-placeholder-sm"
                    components={{ Option: BorrowOption }}
                    styles={getSelectStyles()}
                  />
                )}
              </div>
            </div>
          </CCol>
        )}

        {productivityDetail?.counters &&
          !productivityDetail.counters.current &&
          productivityDetail.counters.received > 0 &&
          !plusOpen && (
            <CCol xs={12}>
              <div className="ws-alert ws-alert-danger font-inter fs-5 fw-semibold text-center">
                ¡El lote ya se trabajó completo! Se hicieron las{' '}
                {formatNumber(productivityDetail.counters.received)} unidades. Ya no se puede
                trabajar más: finaliza este registro de trabajo.
              </div>
            </CCol>
          )}

        {productivityDetail?.units_limit &&
          productivityDetail.units_limit.available < 1 &&
          !plusOpen && (
            <CCol xs={12}>
              <div className="ws-alert ws-alert-danger font-inter fs-5 fw-semibold text-center">
                Ya hicieron todas las unidades disponibles (
                {formatNumber(productivityDetail.units_limit.limit)}).{' '}
                {productivityDetail.units_limit.from} todavía no ha soltado más.
              </div>
            </CCol>
          )}

        {productivityDetail?.counters && (
          <CCol xs={12} md={6} className="ws-counter-col">
            <div className="ws-counter-panel h-100">
              {productivityDetail.units_limit && (
                <div className="font-inter fs-sm">
                  Disponibles:{' '}
                  <strong className="text-kanri-strong">
                    {formatNumber(productivityDetail.units_limit.limit)}
                  </strong>{' '}
                  de {productivityDetail.units_limit.from}
                </div>
              )}
              {quota !== null && quota !== undefined && (
                <div className="d-flex justify-content-between align-items-center font-inter fs-sm">
                  <span>
                    Tu meta: <strong className="text-kanri-strong">{formatNumber(quota)}</strong> de{' '}
                    {formatNumber(productivityDetail.counters.received)} de la referencia
                  </span>
                  {quotaReached && (
                    <span className="fw-semibold text-success">
                      {Number(productivityDetail.produced) > Number(quota)
                        ? `¡Meta cumplida y ${formatNumber(Number(productivityDetail.produced) - Number(quota))} de más!`
                        : '¡Meta cumplida! Puedes seguir y ayudar'}
                    </span>
                  )}
                </div>
              )}
              {productivityDetail.total_at_finish ? (
                <div className="ws-alert ws-alert-neutral font-inter">
                  Este puesto no cuenta con +1: al finalizar digitas cuántas unidades hicieron.
                </div>
              ) : (
                <>
                  <button
                    type="button"
                    className={`ws-plus-btn ${tapError ? 'ws-plus-btn-error' : ''}`}
                    aria-label="Sumar una unidad"
                    disabled={acting || !plusOpen || !!openStop || shiftOver}
                    onClick={handlePlus}
                  >
                    <Plus size={64} strokeWidth={3} />
                    <span>1</span>
                    {tapError && (
                      <span className="ws-plus-error">
                        <CellError inline title="No se pudo contar" messages={[tapError]} />
                      </span>
                    )}
                    {pops.map((pop) => (
                      <span key={pop} className="ws-plus-pop">
                        +1
                      </span>
                    ))}
                  </button>
                  <button
                    type="button"
                    className="ws-minus-btn"
                    aria-label="Restar una unidad"
                    disabled={acting || !plusRows.some((row) => Number(row.produced) > 0)}
                    onClick={handleMinus}
                  >
                    <Minus size={22} strokeWidth={3} />
                    <span>1</span>
                  </button>
                </>
              )}
              <div className="d-flex flex-column gap-3 font-inter">
                {productivityDetail.counters.details.map((detail) => (
                  <div key={detail.movement_detail_id} className="d-flex flex-column gap-1">
                    <div className="d-flex justify-content-between fs-sm">
                      <span
                        className={
                          detail.movement_detail_id === productivityDetail.counters.current
                            ? 'fw-bold text-kanri-strong'
                            : 'text-kanri-muted'
                        }
                      >
                        {detail.destination}
                        {detail.movement_detail_id === productivityDetail.counters.current &&
                          ' · llenando'}
                      </span>
                      <span className="fw-semibold">
                        {formatNumber(detail.produced)} / {formatNumber(detail.received)}
                      </span>
                    </div>
                    <CProgress
                      height={8}
                      color={detail.produced >= detail.received ? 'success' : 'primary'}
                      value={detail.received ? (detail.produced / detail.received) * 100 : 0}
                    />
                  </div>
                ))}
              </div>
              <CompanionsPanel rows={plusRows} />
              <SiblingsPanel siblings={siblings} />
            </div>
          </CCol>
        )}

        {hourNow && (
          <CCol xs={12} md={6}>
            <div className={`ws-hour-panel ws-efficiency-${hourNow.level} h-100`}>
              <span className="ws-hour-title">
                Esta referencia · Iniciaste a las {clockOf(hourNow.from)}
              </span>
              <div className="ws-hour-face">
                <EfficiencyFace key={`${hourNow.level}-${faceBump}`} level={hourNow.level} />
              </div>
              <span className="ws-efficiency-value">
                {formatNumber(hourNow.units)}
                <small>de {formatNumber(hourNow.goal)}</small>
              </span>
              {hourNow.percent !== null && (
                <span className="ws-hour-percent">
                  {hourNow.percent.toLocaleString('es-CO', { maximumFractionDigits: 2 })} %
                </span>
              )}
              <span className="ws-efficiency-message">{hourNow.message}</span>
              <div
                className="ws-hour-progress"
                role="progressbar"
                aria-valuenow={hourNow.progress}
                aria-valuemin={0}
                aria-valuemax={100}
              >
                <span style={{ width: `${hourNow.progress}%` }} />
              </div>
              <div className="ws-hour-stats">
                <div className="ws-hour-stat">
                  <span className="ws-hour-stat-value">{formatNumber(hourNow.goal)}</span>
                  <span className="ws-hour-stat-label">Meta hasta ahora</span>
                </div>
                <div className="ws-hour-stat">
                  <span className="ws-hour-stat-value">{formatNumber(hourNow.missing)}</span>
                  <span className="ws-hour-stat-label">Faltan</span>
                </div>
              </div>
            </div>
          </CCol>
        )}

        {productivityDetail && (
          <CCol xs={12}>
            <div className="font-inter d-flex flex-column gap-4">
              {!openStop && shiftOver && (
                <div className="ws-alert fs-sm">
                  <Clock size={16} className="flex-shrink-0" />
                  <span>
                    El turno terminó a las {formatDateTime(productivityDetail.shift_end)}. Finaliza
                    el trabajo: el cierre oficial queda a esa hora.
                  </span>
                </div>
              )}

              <div className="row gx-4 gy-4">
                <div className="col-12 col-lg-6">
                  <div className="position-relative h-100 p-3 p-md-4 border rounded-3 border-kanri">
                    <div className="position-absolute bg-white px-2 py-1 d-flex align-items-center gap-2 fw-bold font-montserrat section-legend-pos-lg fs-xs tracking-wide text-kanri-accent">
                      <Users size={14} /> GRUPO DE TRABAJO
                    </div>
                    <div className="pt-2">
                      {(productivityDetail.employees ?? []).length ? (
                        <div className="d-flex flex-wrap gap-2">
                          {productivityDetail.employees.map((employee) => (
                            <span
                              key={employee.id}
                              className={`${employee.borrowed_from ? 'ws-borrowed-chip' : 'ws-own-chip'} d-flex align-items-center gap-2 fs-sm rounded-2 px-2 py-1`}
                            >
                              <span>
                                <span className="fw-semibold text-kanri-strong">
                                  {employee.name}
                                </span>
                                <span
                                  className={`fw-semibold ${employee.borrowed_from ? 'ws-borrowed-from' : 'ws-own-from'}`}
                                >
                                  {' '}
                                  · {String(employee.borrowed_from ?? ws.name ?? '').toUpperCase()}
                                </span>
                              </span>
                            </span>
                          ))}
                        </div>
                      ) : (
                        <span className="d-block fs-sm text-kanri-muted">—</span>
                      )}
                    </div>
                  </div>
                </div>
                <div className="col-12 col-lg-6">
                  <div className="position-relative h-100 p-3 p-md-4 border rounded-3 border-kanri">
                    <div className="position-absolute bg-white px-2 py-1 d-flex align-items-center gap-2 fw-bold font-montserrat section-legend-pos-lg fs-xs tracking-wide text-kanri-accent">
                      <PauseCircle size={14} /> PARADAS
                    </div>
                    <div className="pt-2">
                      {stops.length ? (
                        <div className="d-flex flex-column gap-3">
                          <div className="table-responsive">
                            <CTable align="middle" className="small border mb-0">
                              <CTableHead>
                                <CTableRow>
                                  {['PARADA', 'TIPO', 'INICIO', 'FIN'].map((label) => (
                                    <CTableHeaderCell
                                      key={label}
                                      className="table-light font-poppins fw-semibold"
                                      style={{ ...thStyle }}
                                    >
                                      {label}
                                    </CTableHeaderCell>
                                  ))}
                                </CTableRow>
                              </CTableHead>
                              <CTableBody>
                                {stops.map((stop, index) => (
                                  <CTableRow key={stop.id ?? `${stop.stop_id}-${index}`}>
                                    <CTableDataCell className="table-cell fw-semibold">
                                      {stop.name}
                                    </CTableDataCell>
                                    <CTableDataCell className="table-cell">
                                      {stop.type === 'programmed' ? 'Programada' : 'No programada'}
                                    </CTableDataCell>
                                    <CTableDataCell className="table-cell">
                                      {formatDateTime(stop.start)}
                                    </CTableDataCell>
                                    <CTableDataCell className="table-cell">
                                      {stop.end ? formatDateTime(stop.end) : 'En curso'}
                                    </CTableDataCell>
                                  </CTableRow>
                                ))}
                              </CTableBody>
                            </CTable>
                          </div>
                          {!openStop && !shiftOver && (
                            <div className="d-flex">
                              <CButton
                                size="sm"
                                color="secondary"
                                variant="outline"
                                className="font-inter fw-semibold d-flex align-items-center justify-content-center gap-2 ws-stop-btn"
                                disabled={busy}
                                onClick={() => setStopModal(true)}
                              >
                                <PauseCircle size={15} />
                                Registrar parada
                              </CButton>
                            </div>
                          )}
                        </div>
                      ) : (
                        <div className="ws-stops-empty">
                          <span className="ws-stops-empty-icon">
                            <CheckCircle2 size={30} />
                          </span>
                          <span className="fw-semibold text-kanri-strong">No hay paradas</span>
                          {!openStop && !shiftOver && (
                            <CButton
                              size="sm"
                              color="secondary"
                              variant="outline"
                              className="font-inter fw-semibold d-flex align-items-center justify-content-center gap-2 ws-stop-btn"
                              disabled={busy}
                              onClick={() => setStopModal(true)}
                            >
                              <PauseCircle size={15} />
                              Registrar parada
                            </CButton>
                          )}
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              </div>

              {productivityDetail.counters && (
                <div className="ws-units-summary">
                  <span className="ws-data-label">Unidades en este trabajo</span>
                  <span className="ws-units-summary-value">
                    {formatNumber(productivityDetail.produced)}
                  </span>
                  <span className="fs-sm">
                    El lote va en {formatNumber(productivityDetail.counters.produced)} de{' '}
                    {formatNumber(productivityDetail.counters.received)} unidades recibidas.
                  </span>
                  {!productivityDetail.counters.current && (
                    <span className="fs-sm fw-semibold text-success">
                      El lote está completo: finaliza el trabajo.
                    </span>
                  )}
                </div>
              )}
            </div>
          </CCol>
        )}
      </CRow>

      <div className="d-flex flex-column-reverse flex-md-row justify-content-end align-items-stretch align-items-md-center gap-2 mt-4">
        {productivityDetail ? (
          <div className="d-flex flex-column flex-md-row align-items-stretch align-items-md-center gap-2">
            <CButton
              className="ws-start-btn font-montserrat fw-bold text-white d-flex align-items-center justify-content-center gap-2 border-0"
              disabled={busy || (!!openStop && !openStop.automatic)}
              onClick={openFinish}
            >
              <span className="ws-start-icon">
                <CheckCircle2 size={16} />
              </span>
              Finalizar trabajo
            </CButton>
          </div>
        ) : (
          <CButton
            className="ws-start-btn font-montserrat fw-bold text-white d-flex align-items-center justify-content-center gap-2 border-0"
            disabled={!canStart}
            onClick={handleStart}
          >
            <span className="ws-start-icon">
              {busy ? <CSpinner size="sm" /> : <Play size={16} fill="currentColor" />}
            </span>
            Iniciar trabajo
          </CButton>
        )}
      </div>

      <ModalStop
        visible={stopModal}
        onClose={() => setStopModal(false)}
        stops={station.stops}
        busy={busy}
        onSelect={handleStop}
        now={now}
        shiftEnd={toDate(productivityDetail?.shift_end)}
      />

      {showFinishModal && (
        <ModalFinishProductivityDetail
          visible={finishModal}
          onClose={() => setFinishModal(false)}
          productivityDetail={productivityDetail}
          busy={busy}
          error={finishError}
          errors={finishErrors}
          onConfirm={handleFinish}
        />
      )}
    </CCard>
  )
}

export default Create
