import { useState } from 'react'
import {
  CButton,
  CFormInput,
  CModal,
  CModalBody,
  CModalFooter,
  CModalHeader,
  CModalTitle,
  CSpinner,
} from '@coreui/react'
import { AlertTriangle, ChartSpline, CheckCircle2, ClipboardList, PauseCircle } from 'lucide-react'
import { thStyle, thStyleGroup } from '@/components/StyleManagementCollection'
import CardHeader from './CardHeader'

// "2026-10-24 07:00:00" → "7:00 AM"
const formatDateTime = (value) => {
  if (!value) return '—'
  const [hours, minutes] = String(value).slice(11, 16).split(':').map(Number)
  return `${hours % 12 || 12}:${String(minutes).padStart(2, '0')} ${hours >= 12 ? 'PM' : 'AM'}`
}

// Minutos → "1 h 15 min" / "45 min"
const formatMinutes = (minutes) => {
  const value = Math.round(Number(minutes) || 0)
  if (value < 60) return `${value} min`
  return `${Math.floor(value / 60)} h${value % 60 ? ` ${value % 60} min` : ''}`
}

const formatNumber = (value) => Number(value ?? 0).toLocaleString('es-CO')

// Unidades por destino y talla, precargadas con la curva actual de la orden: { [detalle]: { [talla]: '20' } }
const initialQuantities = (destinations) =>
  Object.fromEntries(
    (destinations ?? []).map((destination) => [
      destination.production_order_detail_id,
      Object.fromEntries(destination.sizes.map((size) => [size.size_id, String(size.quantity)])),
    ]),
  )

// Tallas de todos los destinos, sin repetir y en el orden en que aparecen (columnas de la tabla)
const allSizes = (destinations) => {
  const sizes = new Map()
  ;(destinations ?? []).forEach((destination) =>
    destination.sizes.forEach((size) => {
      if (!sizes.has(size.size_id)) sizes.set(size.size_id, { id: size.size_id, name: size.name })
    }),
  )
  return [...sizes.values()]
}

/**
 * Finalizar el trabajo en curso. Muestra el resumen de lo que pasó (referencia con su lote, total de unidades,
 * personas, hora de inicio y de fin, paradas y su tiempo) y la tabla de unidades por destino y talla con el mismo
 * diseño de «Especificaciones de curva» de la orden de producción, precargada con la curva para corregir lo que no
 * salió igual. El resumen viene calculado por el backend al abrir el modal (`work.preview`); al confirmar se
 * recalcula con la hora real y el ingreso queda pendiente de aprobación en Movimientos.
 *
 * Se monta al abrirlo (ver Register), así arranca siempre con la curva actual.
 *
 * @param {Object} props
 * @param {boolean} props.visible - Si el modal está abierto
 * @param {Function} props.onClose - Cierra el modal
 * @param {Object|null} props.work - Trabajo en curso (con `destinations` y `preview`)
 * @param {boolean} props.busy - Mientras se finaliza
 * @param {string|null} props.error - Mensaje de error de la API
 * @param {Function} props.onConfirm - Recibe [{ production_order_detail_id, size_id, quantity }]
 */
const ModalFinish = ({ visible, onClose, work, busy, error, onConfirm }) => {
  const [quantities, setQuantities] = useState(() => initialQuantities(work?.destinations))

  const destinations = work?.destinations ?? []
  const sizes = allSizes(destinations)
  const preview = work?.preview
  const stops = preview?.stops ?? []

  const quantity = (detailId, sizeId) => Number(quantities[detailId]?.[sizeId]) || 0
  const rowTotal = (detailId) =>
    sizes.reduce((total, size) => total + quantity(detailId, size.id), 0)
  const sizeTotal = (sizeId) =>
    destinations.reduce(
      (total, destination) => total + quantity(destination.production_order_detail_id, sizeId),
      0,
    )
  const total = destinations.reduce(
    (value, destination) => value + rowTotal(destination.production_order_detail_id),
    0,
  )

  // "BO001-A": referencia y lote, sin espacios
  const reference = [work?.reference?.code, work?.production_order?.lot].filter(Boolean).join('-')

  const change = (detailId, sizeId, value) => {
    if (!/^\d*$/.test(value)) return
    setQuantities((current) => ({
      ...current,
      [detailId]: { ...current[detailId], [sizeId]: value },
    }))
  }

  const confirm = () =>
    onConfirm(
      destinations.flatMap((destination) =>
        destination.sizes.map((size) => ({
          production_order_detail_id: destination.production_order_detail_id,
          size_id: size.size_id,
          quantity: quantity(destination.production_order_detail_id, size.size_id),
        })),
      ),
    )

  return (
    <CModal
      visible={visible}
      onClose={onClose}
      alignment="center"
      size="xl"
      className="font-montserrat"
    >
      <CModalHeader className="modal-header-soft">
        <CModalTitle className="modal-title-soft">Finalizar trabajo</CModalTitle>
      </CModalHeader>
      <CModalBody className="p-3 p-md-4 font-inter">
        {/* Resumen del trabajo */}
        <div className="bg-white border rounded-3 overflow-hidden border-kanri">
          <CardHeader icon={ClipboardList} title="RESUMEN DEL TRABAJO" />
          <div className="table-responsive">
            <table
              className="table align-middle mb-0 w-100"
              style={{ borderCollapse: 'separate', borderSpacing: 0 }}
            >
              <thead className="bg-kanri-gray-50">
                <tr className="font-poppins">
                  {['REFERENCIA', 'TOTAL', 'PERSONAS', 'HORA INICIO', 'HORA FIN'].map((label) => (
                    <th
                      key={label}
                      className="text-center align-middle"
                      style={{ ...thStyle, minWidth: '120px' }}
                    >
                      {label}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                <tr className="font-inter">
                  <td className="py-3 px-2 text-center border-end border-light align-middle fw-bold">
                    {reference || '—'}
                  </td>
                  <td className="py-3 px-2 text-center border-end border-light align-middle fw-bold text-primary">
                    {formatNumber(total)}
                  </td>
                  <td className="py-3 px-2 text-center border-end border-light align-middle fs-sm">
                    {preview?.people ?? work?.rule?.people ?? '—'}
                  </td>
                  <td className="py-3 px-2 text-center border-end border-light align-middle fs-sm">
                    {formatDateTime(preview?.start ?? work?.start)}
                  </td>
                  <td className="py-3 px-2 text-center align-middle fs-sm">
                    {formatDateTime(preview?.end)}
                    <span className="d-block fs-2xs text-kanri-muted">Al finalizar ahora</span>
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>

        {/* Paradas del trabajo */}
        <div className="bg-white border rounded-3 overflow-hidden mt-3 border-kanri">
          <CardHeader icon={PauseCircle} title="PARADAS">
            <span className="fs-sm fw-semibold text-kanri-strong">
              Tiempo en paradas: {formatMinutes(preview?.stop_minutes)}
            </span>
          </CardHeader>
          <div className="table-responsive">
            <table
              className="table align-middle mb-0 w-100"
              style={{ borderCollapse: 'separate', borderSpacing: 0 }}
            >
              <thead className="bg-kanri-gray-50">
                <tr className="font-poppins">
                  {['PARADA', 'TIPO', 'INICIO', 'FIN', 'DURACIÓN'].map((label) => (
                    <th
                      key={label}
                      className="text-center align-middle"
                      style={{ ...thStyle, minWidth: '110px' }}
                    >
                      {label}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {stops.length ? (
                  stops.map((stop, index) => (
                    <tr key={`${stop.type}-${stop.stop_id}-${index}`} className="font-inter fs-sm">
                      <td className="py-2 px-2 text-center border-end border-light align-middle fw-semibold">
                        {stop.name}
                      </td>
                      <td className="py-2 px-2 text-center border-end border-light align-middle">
                        {stop.type === 'programmed' ? 'Programada' : 'No programada'}
                      </td>
                      <td className="py-2 px-2 text-center border-end border-light align-middle">
                        {formatDateTime(stop.start)}
                      </td>
                      <td className="py-2 px-2 text-center border-end border-light align-middle">
                        {formatDateTime(stop.end)}
                      </td>
                      <td className="py-2 px-2 text-center align-middle">
                        {formatMinutes(stop.minutes)}
                      </td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan={5} className="font-inter p-3 text-center text-kanri-muted fs-sm">
                      No hubo paradas durante este trabajo.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* Unidades por destino y talla: mismo diseño de Especificaciones de curva de la orden */}
        <div className="bg-white border rounded-3 overflow-hidden mt-3 border-kanri">
          <CardHeader icon={ChartSpline} title="ESPECIFICACIONES DE CURVA">
            <span className="fs-xs text-kanri-muted">
              Viene la curva de la orden: corrige solo lo que no salió igual
            </span>
          </CardHeader>
          <div className="table-responsive">
            <table
              className="table align-middle mb-0 w-100"
              style={{ borderCollapse: 'separate', borderSpacing: 0 }}
            >
              <thead className="bg-kanri-gray-50">
                <tr className="font-poppins">
                  <th
                    rowSpan={2}
                    className="text-center align-middle"
                    style={{ ...thStyle, minWidth: '100px' }}
                  >
                    -
                  </th>
                  <th
                    rowSpan={2}
                    className="text-center align-middle"
                    style={{ ...thStyle, minWidth: '140px' }}
                  >
                    REFERENCIA
                  </th>
                  <th
                    colSpan={sizes.length}
                    className="text-center align-middle"
                    style={{ ...thStyleGroup }}
                  >
                    TALLAS
                  </th>
                  <th
                    rowSpan={2}
                    className="text-center align-middle"
                    style={{ ...thStyle, minWidth: '90px' }}
                  >
                    TOTAL
                  </th>
                </tr>
                <tr className="font-poppins">
                  {sizes.map((size) => (
                    <th
                      key={size.id}
                      className="text-center"
                      style={{ ...thStyleGroup, minWidth: '90px' }}
                    >
                      {size.name}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {destinations.map((destination) => {
                  const detailId = destination.production_order_detail_id
                  const own = new Set(destination.sizes.map((size) => size.size_id))
                  return (
                    <tr key={detailId} className="font-inter">
                      <td
                        className="text-center align-middle"
                        style={{ ...thStyle, minWidth: '100px' }}
                      >
                        {destination.destination || '-'}
                      </td>
                      <td className="py-2 px-2 text-muted text-center border-end border-light align-middle fs-sm">
                        {destination.reference || '-'}
                      </td>
                      {sizes.map((size) => (
                        <td
                          key={size.id}
                          className="py-2 px-2 text-muted text-center border-end border-light align-middle"
                        >
                          {own.has(size.id) ? (
                            <CFormInput
                              inputMode="numeric"
                              value={quantities[detailId]?.[size.id] ?? ''}
                              className="table-input border-0 shadow-none py-1 font-inter w-100 text-center"
                              aria-label={`${destination.destination} talla ${size.name}`}
                              onChange={(event) => change(detailId, size.id, event.target.value)}
                              onBlur={() => {
                                if (quantities[detailId]?.[size.id] === '')
                                  change(detailId, size.id, '0')
                              }}
                            />
                          ) : (
                            '—'
                          )}
                        </td>
                      ))}
                      <td className="table-input-spc py-2 px-2 text-muted text-center border-end border-light align-middle fw-bold">
                        {formatNumber(rowTotal(detailId))}
                      </td>
                    </tr>
                  )
                })}
                <tr className="font-poppins">
                  <td colSpan={2} className="text-center align-middle" style={{ ...thStyle }}>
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
                    {formatNumber(total)}
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>

        {error && (
          <div className="ws-alert mt-3 fs-sm">
            <AlertTriangle size={16} className="flex-shrink-0" />
            <span>{error}</span>
          </div>
        )}
      </CModalBody>
      <CModalFooter className="modal-footer-soft">
        <CButton color="secondary" size="sm" className="font-inter fw-medium" onClick={onClose}>
          Cancelar
        </CButton>
        <CButton
          size="sm"
          className="font-inter fw-semibold px-3 text-white d-flex align-items-center gap-2 bg-kanri-navy border-0"
          disabled={busy || total < 1}
          onClick={confirm}
        >
          {busy ? <CSpinner size="sm" /> : <CheckCircle2 size={14} />}
          Finalizar
        </CButton>
      </CModalFooter>
    </CModal>
  )
}

export default ModalFinish
