import { Fragment, useState } from 'react'
import { CSpinner } from '@coreui/react'
import { Eye, EyeOff } from 'lucide-react'
import AppTooltip from '@/components/AppTooltip'
import { thStyle, thStyleGroup } from '@/components/StyleManagementCollection'
import no_data from '@/assets/images/no-data.png'

// "2026-10-24 07:00:00" o "07:00:00" → "7:00 AM"
const formatTime = (value) => {
  if (!value) return '—'
  const time = String(value).length > 8 ? String(value).slice(11, 16) : String(value).slice(0, 5)
  const [hours, minutes] = time.split(':').map(Number)
  return `${hours % 12 || 12}:${String(minutes).padStart(2, '0')} ${hours >= 12 ? 'PM' : 'AM'}`
}

// Minutos → "1 h 15 min" / "45 min"
const formatMinutes = (minutes) => {
  if (minutes === null || minutes === undefined) return '—'
  const value = Math.round(Number(minutes) || 0)
  if (value < 60) return `${value} min`
  return `${Math.floor(value / 60)} h${value % 60 ? ` ${value % 60} min` : ''}`
}

const formatNumber = (value) =>
  value === null || value === undefined ? '—' : Number(value).toLocaleString('es-CO')

// Color del estado (mismas clases de estado del resto del sistema)
const statusClass = (status) =>
  ({
    Aprobado: 'status-badge-approved',
    Pendiente: 'status-badge-pending',
    Rechazado: 'status-badge-rejected',
    Cancelado: 'status-badge-empty',
    'En curso': 'status-badge-review',
  })[status] || 'status-badge-empty'

// Rangos de la eficiencia (en %): desde GOOD es buena (azul), desde FAIR más o menos (amarillo), debajo mala (rojo)
const EFFICIENCY = { GOOD: 90, FAIR: 70 }

const efficiencyClass = (efficiency) =>
  efficiency >= EFFICIENCY.GOOD
    ? 'status-badge-review'
    : efficiency >= EFFICIENCY.FAIR
      ? 'status-badge-pending'
      : 'status-badge-rejected'

// Tallas de todos los destinos, sin repetir
const allSizes = (destinations) => {
  const sizes = new Map()
  ;(destinations ?? []).forEach((destination) =>
    destination.sizes.forEach((size) => {
      if (!sizes.has(size.size_id)) sizes.set(size.size_id, { id: size.size_id, name: size.name })
    }),
  )
  // En el orden de las tallas (04, 08, 10…): un destino puede no tener todas, porque las tallas en 0 no se guardan
  return [...sizes.values()].sort((a, b) => a.id - b.id)
}

const tableProps = {
  className: 'table align-middle mb-0 w-100',
  style: { borderCollapse: 'separate', borderSpacing: 0 },
}

const cell = 'py-2 px-2 text-center border-end border-light align-middle fs-sm'

const COLUMNS = [
  'REFERENCIA',
  'TIPO DE PRENDA',
  'HORA INICIO',
  'HORA FIN',
  'TIEMPO',
  'PRODUCIDO',
  'EFICIENCIA',
  'ACCIONES',
]

// Detalle de un trabajo (fila desplegable): datos del trabajo, unidades por destino y talla, y paradas
const WorkLogDetail = ({ log }) => {
  const sizes = allSizes(log.destinations)
  const quantity = (destination, sizeId) =>
    destination.sizes.find((size) => size.size_id === sizeId)?.quantity
  const destinationTotal = (destination) =>
    destination.sizes.reduce((total, size) => total + size.quantity, 0)
  const sizeTotal = (sizeId) =>
    log.destinations.reduce((total, destination) => total + (quantity(destination, sizeId) ?? 0), 0)

  return (
    // Fondo blanco (los encabezados de las tablas ya son grises) y una línea azul que lo amarra a su registro
    <div
      className="p-3 d-flex flex-column gap-3 bg-white"
      style={{ borderLeft: '4px solid var(--kanri-navy)' }}
    >
      {log.status === 'En curso' && (
        <span className="fs-sm text-kanri-muted font-inter">
          Este trabajo sigue en curso: lo producido y la eficiencia se verán cuando se finalice.
        </span>
      )}

      {/* Unidades por destino y talla (mismo diseño de Especificaciones de curva) */}
      {log.destinations.length > 0 && (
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
              {log.destinations.map((destination) => (
                <tr key={destination.production_order_detail_id} className="font-inter">
                  <td className="text-center" style={{ ...thStyle, minWidth: '100px' }}>
                    {destination.destination || '-'}
                  </td>
                  <td className={`${cell} text-muted`}>{destination.reference || '-'}</td>
                  {sizes.map((size) => (
                    <td key={size.id} className={cell}>
                      {formatNumber(quantity(destination, size.id))}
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
                    className="py-3 px-2 text-center border-end border-light fw-bold font-inter fs-sm"
                  >
                    {formatNumber(sizeTotal(size.id))}
                  </td>
                ))}
                <td className="text-primary py-3 px-2 text-center border-end border-light fw-bold font-inter fs-sm">
                  {formatNumber(log.units)}
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      )}

      {/* Paradas */}
      {log.stops.length > 0 && (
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
              {log.stops.map((stop, index) => (
                <tr key={`${stop.stop_id}-${index}`} className="font-inter">
                  <td className={`${cell} fw-semibold`}>{stop.name}</td>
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

/**
 * Registros de trabajo de un turno, en la página de Productividad debajo de la tabla de turnos (se abre con el
 * ojito del turno). Una fila por trabajo: referencia y lote, tipo de prenda, hora de inicio y de fin, tiempo, lo
 * producido y la eficiencia. El ojito de cada registro despliega su detalle (puesto, personas, unidades por destino
 * y talla con el estado del ingreso, y paradas).
 *
 * @param {Object} props
 * @param {boolean} props.loading - Mientras se consulta
 * @param {Object|null} props.data - Respuesta de la API: { productivity, work_logs }
 */
const ShiftWorkLogs = ({ loading, data }) => {
  const [expanded, setExpanded] = useState(null)
  const logs = data?.work_logs ?? []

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
    // Mismo contenedor sencillo de la tabla de turnos
    <div
      className="font-inter"
      style={{
        border: '1px solid #DBDFE6',
        borderRadius: '8px',
        overflow: 'hidden',
        backgroundColor: '#FFFFFF',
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
            {logs.length ? (
              logs.map((log, index) => {
                const open = expanded === index
                const inProgress = log.status === 'En curso'
                return (
                  <Fragment key={`${log.start}-${index}`}>
                    <tr className="font-inter">
                      <td className={`${cell} fw-bold`}>
                        {[log.reference, log.production_order?.lot].filter(Boolean).join('-') ||
                          '—'}
                      </td>
                      <td className={cell}>{log.garment_type ?? '—'}</td>
                      <td className={cell}>{formatTime(log.start)}</td>
                      <td className={cell}>
                        {inProgress ? (
                          <span
                            className={`status-badge ${statusClass(log.status)} font-inter fs-xs`}
                          >
                            En curso
                          </span>
                        ) : (
                          formatTime(log.end)
                        )}
                      </td>
                      <td className={cell}>
                        {log.duration_minutes === null || log.duration_minutes === undefined
                          ? '—'
                          : `${formatNumber(Math.round(log.duration_minutes))} min`}
                      </td>
                      <td className={`${cell} fw-bold`}>{formatNumber(log.units)}</td>
                      <td className={cell}>
                        {log.efficiency === null || log.efficiency === undefined ? (
                          '—'
                        ) : (
                          <span
                            className={`status-badge ${efficiencyClass(log.efficiency)} font-inter fs-xs fw-bold`}
                          >
                            {`${Number(log.efficiency).toLocaleString('es-CO')} %`}
                          </span>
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
                        </div>
                      </td>
                    </tr>
                    {open && (
                      <tr>
                        <td colSpan={COLUMNS.length} className="p-0 border-bottom">
                          <WorkLogDetail log={log} />
                        </td>
                      </tr>
                    )}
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

export default ShiftWorkLogs
