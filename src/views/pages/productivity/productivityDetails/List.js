import { Fragment, useState } from 'react'
import { CCollapse, CSpinner } from '@coreui/react'
import { Eye, EyeOff, Undo2 } from 'lucide-react'
import AppTooltip from '@/components/AppTooltip'
import { thStyle, thStyleGroup } from '@/components/StyleManagementCollection'
import no_data from '@/assets/images/no-data.png'
import { destinationsOf, detailMetrics, employeesOf, unitsOf } from '@/utils/productivityMetrics'

const formatTime = (value) => {
  if (!value) return '—'
  const time = String(value).length > 8 ? String(value).slice(11, 16) : String(value).slice(0, 5)
  const [hours, minutes] = time.split(':').map(Number)
  return `${hours % 12 || 12}:${String(minutes).padStart(2, '0')} ${hours >= 12 ? 'PM' : 'AM'}`
}

const formatMinutes = (minutes) => {
  if (minutes === null || minutes === undefined) return '—'
  const value = Math.round(Number(minutes) || 0)
  if (value < 60) return `${value} min`
  return `${Math.floor(value / 60)} h${value % 60 ? ` ${value % 60} min` : ''}`
}

const formatNumber = (value) =>
  value === null || value === undefined ? '—' : Number(value).toLocaleString('es-CO')

const EFFICIENCY = { GOOD: 90, FAIR: 70 }

const efficiencyClass = (efficiency) =>
  efficiency >= EFFICIENCY.GOOD
    ? 'status-badge-review'
    : efficiency >= EFFICIENCY.FAIR
      ? 'status-badge-pending'
      : 'status-badge-rejected'

const allSizes = (destinations) => {
  const sizes = new Map()
  ;(destinations ?? []).forEach((destination) =>
    destination.sizes.forEach((size) => {
      if (!sizes.has(size.size_id)) sizes.set(size.size_id, { id: size.size_id, name: size.name })
    }),
  )
  return [...sizes.values()].sort((a, b) => a.id - b.id)
}

const tableProps = {
  className: 'table align-middle mb-0 w-100',
  style: { borderCollapse: 'separate', borderSpacing: 0 },
}

const cell = 'table-cell py-2 px-2 text-center align-middle fs-sm'

const COLUMNS = [
  'REFERENCIA',
  'TIPO DE PRENDA',
  'PUESTO',
  'HORA INICIO',
  'HORA FIN',
  'TIEMPO',
  'TIEMPO EN PARADAS',
  'ESTADO',
  'PRODUCIDO',
  'EFICIENCIA',
  'ACCIONES',
]

const detailStatus = (detail, shift) => {
  if (detail.end) return 'Terminada'
  if (detail.settings?.scanned_at) return 'En curso'
  const shiftEnd = shift ? new Date(`${shift.date}T${shift.end_time}`) : null
  return shiftEnd && shiftEnd <= new Date() ? 'No ejecutada' : 'Programada'
}

const STATUS_CLASS = {
  Programada: 'status-badge-pending',
  'En curso': 'status-badge-approved',
  Terminada: 'status-badge-empty',
  'No ejecutada': 'status-badge-rejected',
}

const hasValue = (value) => value !== null && value !== undefined

const prepare = (detail, shift) => {
  const metrics = detailMetrics(detail, { shift })
  const finished = !!detail.end && !!detail.settings?.scanned_at
  return {
    ...detail,
    employees: employeesOf(detail),
    destinations: destinationsOf(detail),
    units: unitsOf(detail),
    stops: detail.settings?.scanned_at ? metrics.stops : [],
    duration_minutes: finished ? metrics.duration_minutes : null,
    stop_minutes: finished ? metrics.stop_minutes : null,
    worked_minutes: finished ? metrics.worked_minutes : null,
    standard_minutes: finished ? metrics.standard_minutes : null,
    efficiency: finished ? metrics.efficiency : null,
  }
}

const produced = (detail) =>
  hasValue(detail.units)
    ? detail.settings?.scheduled
      ? `${formatNumber(detail.units)} / ${formatNumber(detail.settings?.scheduled.units)}`
      : formatNumber(detail.units)
    : detail.settings?.scheduled
      ? `0 / ${formatNumber(detail.settings?.scheduled.units)}`
      : '—'

const referenceOf = (detail) =>
  [detail.production_order?.technical_sheet?.product?.code, detail.production_order?.cut]
    .filter(Boolean)
    .join('-') || '—'

const groupByReference = (details) =>
  details.reduce((groups, detail, index) => {
    const key = detail.production_order_id ?? detail.production_order?.id ?? `row-${index}`
    const group = groups.find((item) => item.key === key)
    if (group) group.entries.push({ detail, index })
    else groups.push({ key, entries: [{ detail, index }] })
    return groups
  }, [])

const DetailRow = ({ detail, status, people }) => {
  const sizes = allSizes(detail.destinations)
  const quantity = (destination, sizeId) =>
    destination.sizes.find((size) => size.size_id === sizeId)?.quantity
  const destinationTotal = (destination) =>
    destination.sizes.reduce((total, size) => total + size.quantity, 0)
  const sizeTotal = (sizeId) =>
    detail.destinations.reduce(
      (total, destination) => total + (quantity(destination, sizeId) ?? 0),
      0,
    )

  return (
    <div
      className="p-3 d-flex flex-column gap-3 bg-white"
      style={{ borderLeft: '4px solid var(--kanri-navy)' }}
    >
      {status === 'En curso' && (
        <span className="fs-sm text-kanri-muted font-inter">
          Este trabajo sigue en curso: lo producido y la eficiencia se verán cuando se finalice.
        </span>
      )}

      <div className="d-flex flex-wrap align-items-center gap-2 fs-sm font-inter">
        <span className="fw-semibold text-kanri-strong">Grupo de trabajo:</span>
        {(detail.employees ?? []).length
          ? detail.employees.map((employee) => (
              <span
                key={employee.id}
                className={`${employee.borrowed_from ? 'ws-borrowed-chip' : 'ws-own-chip'} fs-sm rounded-2 px-2 py-1`}
              >
                <span className="fw-semibold text-kanri-strong">
                  {[employee.person?.names, employee.person?.last_names]
                    .filter(Boolean)
                    .join(' ') || '—'}
                </span>
                {employee.person?.document && (
                  <span className="text-kanri-muted">
                    {' · '}
                    {employee.person.document}
                  </span>
                )}
                <span
                  className={`fw-semibold ${employee.borrowed_from ? 'ws-borrowed-from' : 'ws-own-from'}`}
                >
                  {' · '}
                  {String(employee.borrowed_from ?? detail.model?.name ?? '').toUpperCase()}
                </span>
                {employee.replaces && (
                  <span className="text-kanri-muted">
                    {' · reemplazó a '}
                    {[
                      people[employee.replaces]?.person?.names,
                      people[employee.replaces]?.person?.last_names,
                    ]
                      .filter(Boolean)
                      .join(' ') || 'una persona ocupada'}
                  </span>
                )}
              </span>
            ))
          : '—'}
      </div>

      <span className="fs-sm font-inter">
        <span className="fw-semibold text-kanri-strong">Iniciado: </span>
        {formatTime(detail.start)}
        {detail.settings?.scanned_at && (
          <span className="text-kanri-muted">
            {' '}
            · escaneado a las {formatTime(detail.settings?.scanned_at)}
          </span>
        )}
      </span>

      {detail.destinations.length > 0 && (
        <div className="bg-white border rounded-3 overflow-hidden border-kanri table-responsive">
          <table {...tableProps}>
            <thead className="bg-kanri-gray-50">
              <tr className="font-poppins">
                <th rowSpan={2} className="text-center" style={{ ...thStyle, minWidth: '100px' }}>
                  -
                </th>
                <th rowSpan={2} className="text-center" style={{ ...thStyle, minWidth: '130px' }}>
                  REFERENCIA
                </th>
                <th colSpan={sizes.length} className="text-center" style={{ ...thStyleGroup }}>
                  TALLAS
                </th>
                <th rowSpan={2} className="text-center" style={{ ...thStyle, minWidth: '90px' }}>
                  TOTAL
                </th>
              </tr>
              <tr className="font-poppins">
                {sizes.map((size) => (
                  <th
                    key={size.id}
                    className="text-center"
                    style={{ ...thStyleGroup, minWidth: '80px' }}
                  >
                    {size.name}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {detail.destinations.map((destination) => (
                <tr
                  key={destination.production_order_detail_id ?? destination.destination}
                  className="font-inter"
                >
                  <td className="text-center" style={{ ...thStyle, minWidth: '100px' }}>
                    {destination.destination || '-'}
                  </td>
                  <td className={`${cell}`}>{destination.reference || '-'}</td>
                  {sizes.map((size) => (
                    <td key={size.id} className={cell}>
                      {formatNumber(quantity(destination, size.id) ?? 0)}
                    </td>
                  ))}
                  <td className={`${cell} fw-bold`}>
                    {formatNumber(destinationTotal(destination))}
                  </td>
                </tr>
              ))}
              <tr className="font-poppins">
                <td colSpan={2} className="text-center" style={{ ...thStyle }}>
                  TOTALES:
                </td>
                {sizes.map((size) => (
                  <td
                    key={size.id}
                    className="table-cell py-3 px-2 text-center fw-bold font-inter fs-sm"
                  >
                    {formatNumber(sizeTotal(size.id))}
                  </td>
                ))}
                <td className="text-primary table-cell py-3 px-2 text-center fw-bold font-inter fs-sm">
                  {formatNumber(detail.units)}
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      )}

      {detail.stops.length > 0 && (
        <div className="bg-white border rounded-3 overflow-hidden border-kanri table-responsive">
          <table {...tableProps}>
            <thead className="bg-kanri-gray-50">
              <tr className="font-poppins">
                {['PARADA', 'TIPO', 'INICIO', 'FIN', 'DURACIÓN'].map((label) => (
                  <th key={label} className="text-center" style={{ ...thStyle, minWidth: '100px' }}>
                    {label}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {detail.stops.map((stop, index) => (
                <tr key={stop.id ?? `${stop.stop_id}-${index}`} className="font-inter">
                  <td className={`${cell}`}>{stop.name}</td>
                  <td className={cell}>
                    {stop.type === 'programmed' ? 'Programada' : 'No programada'}
                  </td>
                  <td className={cell}>{formatTime(stop.start)}</td>
                  <td className={cell}>{stop.end ? formatTime(stop.end) : 'En curso'}</td>
                  <td className={cell}>{formatMinutes(stop.minutes)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}

const List = ({ loading, data, shift, onReprocess, canReprocess = false }) => {
  const [expanded, setExpanded] = useState(null)
  const details = (data?.productivity_details ?? []).map((detail) => prepare(detail, shift))
  const people = Object.fromEntries(
    details.flatMap((detail) => detail.employees).map((employee) => [employee.id, employee]),
  )

  if (loading) {
    return (
      <div className="d-flex flex-column align-items-center justify-content-center p-5 border rounded-3 border-kanri">
        <CSpinner size="sm" className="text-kanri-navy" />
        <span className="font-inter fs-sm fw-semibold mt-3 text-kanri-muted">
          Cargando los registros de trabajo...
        </span>
      </div>
    )
  }

  return (
    <div
      className="font-inter bg-white"
      style={{
        border: '1px solid var(--kanri-gray-200)',
        borderRadius: '8px',
        overflow: 'hidden',
      }}
    >
      <div className="table-responsive">
        <table {...tableProps}>
          <thead className="bg-kanri-gray-50">
            <tr className="font-poppins">
              {COLUMNS.map((label) => (
                <th
                  key={label}
                  className="text-center align-middle"
                  style={{ ...thStyle, minWidth: label === 'REFERENCIA' ? '150px' : '105px' }}
                >
                  {label}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {details.length ? (
              groupByReference(details).map((group) => {
                const span = group.entries.length
                const first = group.entries[0].detail
                // En una cadena en secuencia solo produce el último puesto: lo producido va una sola vez para la referencia
                const withUnits = group.entries.filter(({ detail }) => hasValue(detail.units))
                const sharedProduced = span > 1 && withUnits.length <= 1
                return (
                  <Fragment key={group.key}>
                    {group.entries.map(({ detail, index }, position) => {
                      const open = expanded === index
                      const status = detailStatus(detail, shift)
                      const stopMinutes = hasValue(detail.stop_minutes)
                        ? Number(detail.stop_minutes)
                        : (detail.stops ?? []).reduce(
                            (total, stop) =>
                              total +
                              (hasValue(stop.minutes)
                                ? Number(stop.minutes)
                                : Math.max(
                                    0,
                                    (new Date(String(stop.end).replace(' ', 'T')) -
                                      new Date(String(stop.start).replace(' ', 'T'))) /
                                      60000,
                                  )),
                            0,
                          )
                      const color = detail.model?.settings?.color
                      const tint = color
                        ? { backgroundColor: `color-mix(in srgb, ${color} 9%, white)` }
                        : undefined
                      return (
                        <tr key={detail.id ?? `${detail.start}-${index}`} className="font-inter">
                          {position === 0 && (
                            <td rowSpan={span} className={`${cell} text-kanri-strong`}>
                              {referenceOf(first)}
                            </td>
                          )}
                          {position === 0 && (
                            <td rowSpan={span} className={cell}>
                              {first.production_order?.technical_sheet?.garment_type?.name ?? '—'}
                            </td>
                          )}
                          <td
                            className={cell}
                            style={
                              color
                                ? {
                                    ...tint,
                                    borderLeft: `4px solid color-mix(in srgb, ${color} 80%, black)`,
                                  }
                                : undefined
                            }
                          >
                            {detail.model?.name ?? '—'}
                            {(detail.settings?.reprocesses ?? []).length > 0 && (
                              <span className="d-block fs-2xs">
                                Reproceso:{' '}
                                {(detail.settings?.reprocesses ?? []).reduce(
                                  (total, item) => total + Number(item.units ?? 0),
                                  0,
                                )}{' '}
                                u
                              </span>
                            )}
                          </td>
                          <td className={cell} style={tint}>
                            {formatTime(detail.start)}
                          </td>
                          <td className={cell} style={tint}>
                            {hasValue(detail.end) ? formatTime(detail.end) : '—'}
                          </td>
                          <td className={cell} style={tint}>
                            {hasValue(detail.duration_minutes)
                              ? `${formatNumber(Math.round(detail.duration_minutes))} min`
                              : '—'}
                          </td>
                          <td className={cell}>
                            {stopMinutes > 0 ? (
                              <span className="text-danger fw-semibold">
                                {formatMinutes(stopMinutes)}
                                <span className="d-block fs-2xs text-kanri-muted fw-normal">
                                  {(detail.stops ?? []).length}{' '}
                                  {(detail.stops ?? []).length === 1 ? 'parada' : 'paradas'}
                                </span>
                              </span>
                            ) : (
                              '—'
                            )}
                          </td>
                          <td className={cell}>
                            <span
                              className={`status-badge ${STATUS_CLASS[status]} font-inter fs-xs text-nowrap`}
                            >
                              {status}
                            </span>
                          </td>
                          {sharedProduced ? (
                            position === 0 && (
                              <td rowSpan={span} className={`${cell} fw-bold`}>
                                {produced(withUnits[0]?.detail ?? first)}
                              </td>
                            )
                          ) : (
                            <td className={`${cell} fw-bold`}>{produced(detail)}</td>
                          )}
                          <td className={cell}>
                            {hasValue(detail.efficiency) ? (
                              <span
                                className={`status-badge ${efficiencyClass(detail.efficiency)} font-inter fs-xs fw-bold`}
                              >
                                {`${Number(detail.efficiency).toLocaleString('es-CO')} %`}
                              </span>
                            ) : (
                              '—'
                            )}
                          </td>
                          <td className={cell}>
                            <div className="d-flex gap-2 justify-content-center">
                              <AppTooltip
                                content={open ? 'Ocultar detalle' : 'Ver detalle'}
                                placement="top"
                              >
                                <button
                                  type="button"
                                  className="action-btn show-btn"
                                  aria-expanded={open}
                                  onClick={() => setExpanded(open ? null : index)}
                                >
                                  {open ? (
                                    <EyeOff size={18} strokeWidth={1.5} />
                                  ) : (
                                    <Eye size={18} strokeWidth={1.5} />
                                  )}
                                </button>
                              </AppTooltip>
                              {onReprocess && hasValue(detail.settings?.scanned_at) && (
                                <AppTooltip content="Reproceso" placement="top">
                                  <button
                                    type="button"
                                    className="action-btn gestion-btn"
                                    disabled={!canReprocess}
                                    onClick={() => onReprocess(detail)}
                                  >
                                    <Undo2 size={18} strokeWidth={1.5} />
                                  </button>
                                </AppTooltip>
                              )}
                            </div>
                          </td>
                        </tr>
                      )
                    })}
                    {group.entries.map(({ detail, index }) => (
                      <tr key={`detail-${detail.id ?? index}`}>
                        <td
                          colSpan={COLUMNS.length}
                          className={`p-0 ${expanded === index ? 'border-bottom' : 'border-0'}`}
                        >
                          <CCollapse className="smooth-collapse" visible={expanded === index}>
                            <DetailRow
                              detail={detail}
                              status={detailStatus(detail, shift)}
                              people={people}
                            />
                          </CCollapse>
                        </td>
                      </tr>
                    ))}
                  </Fragment>
                )
              })
            ) : (
              <tr>
                <td colSpan={COLUMNS.length} className="p-4 text-center">
                  <div className="d-flex flex-column align-items-center text-kanri-muted fs-sm">
                    <img src={no_data} alt="" className="img-fluid empty-state-img mb-2" />
                    En este turno todavía no se ha registrado trabajo.
                  </div>
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  )
}

export default List
