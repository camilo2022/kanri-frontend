import { Fragment, useState } from 'react'
import {
  CButton,
  CFormInput,
  CFormSelect,
  CModal,
  CModalBody,
  CModalFooter,
  CModalTitle,
  CSpinner,
} from '@coreui/react'
import {
  AlertTriangle,
  ChartSpline,
  CheckCircle2,
  ClipboardList,
  PauseCircle,
  Shell,
  Shuffle,
  Trash2,
} from 'lucide-react'
import { thStyle, thStyleGroup } from '@/components/StyleManagementCollection'
import EfficiencyFace, { efficiencyLevel, efficiencyMessages } from '@/components/EfficiencyFace'
import ModalHeader from '@/components/ModalHeader'
import rollCommitted from '@/utils/rollCommitted'
import AppTooltip from '@/components/AppTooltip'
import CellError from '@/components/CellError'

const CardHeader = ({ icon: Icon, title, children }) => (
  <div
    className="table-card-header px-3 py-2"
    style={{ borderBottom: '1px solid var(--kanri-gray-200)' }}
  >
    <div className="d-flex align-items-center text-center gap-2">
      <div className="bg-white p-2 rounded shadow-sm">
        <Icon className="text-kanri-red" size={18} />
      </div>
      <span
        className="fw-semibold font-montserrat text-kanri-strong"
        style={{ fontSize: '.88rem' }}
      >
        {title}
      </span>
    </div>
    {children && <div className="table-card-actions font-inter">{children}</div>}
  </div>
)

const formatDateTime = (value) => {
  if (!value) return '—'
  const [hours, minutes] = String(value).slice(11, 16).split(':').map(Number)
  return `${hours % 12 || 12}:${String(minutes).padStart(2, '0')} ${hours >= 12 ? 'PM' : 'AM'}`
}

const formatMinutes = (minutes) => {
  const seconds = Math.round((Number(minutes) || 0) * 60)
  if (seconds > 0 && seconds < 60) return `${seconds} s`
  const value = Math.round(Number(minutes) || 0)
  if (value < 60) return `${value} min`
  return `${Math.floor(value / 60)} h${value % 60 ? ` ${value % 60} min` : ''}`
}

const formatNumber = (value) => Number(value ?? 0).toLocaleString('es-CO')

const cheerOf = (efficiency) => {
  if (efficiency === null || efficiency === undefined) return null
  const value = Number(efficiency)
  if (value > 100) return '¡Increíble! Superaron la meta'
  if (value >= 100) return '¡Lo hicieron muy bien!'
  if (value >= 90) return '¡Buen trabajo, equipo!'
  if (value >= 70) return '¡Bien! Vamos por más'
  return '¡Ánimo! La próxima sale mejor'
}

const initialQuantities = (destinations) =>
  Object.fromEntries(
    (destinations ?? []).map((destination) => [
      destination.production_order_detail_id,
      Object.fromEntries(
        (destination.sizes ?? []).map((size) => [size.size_id, String(size.quantity)]),
      ),
    ]),
  )

const DECIMAL = /^[0-9]*[.]?[0-9]{0,2}$/

const initialRolls = (rolls) =>
  Object.fromEntries(
    (rolls ?? []).map((roll) => [
      roll.id,
      roll.settings?.used != null ? '0' : String(roll.settings?.quantity ?? 0),
    ]),
  )

const alreadyUsed = (roll) => Number(roll.settings?.used ?? 0)

const rollLimit = (roll) => {
  const committed = rollCommitted(roll.model?.production_order_details, roll.production_order_id)
  const free =
    Math.round((Number(roll.model?.settings?.values?.meters ?? 0) - committed) * 100) / 100
  return Math.max(
    0,
    Math.round((Math.max(Number(roll.settings?.quantity ?? 0), free) - alreadyUsed(roll)) * 100) /
      100,
  )
}

const allSizes = (destinations) => {
  const sizes = new Map()
  ;(destinations ?? []).forEach((destination) =>
    (destination.sizes ?? []).forEach((size) => {
      if (!sizes.has(size.size_id)) sizes.set(size.size_id, { id: size.size_id, name: size.name })
    }),
  )
  return [...sizes.values()]
}

const ModalFinishProductivityDetail = ({
  visible,
  onClose,
  productivityDetail,
  busy,
  error,
  errors,
  onConfirm,
}) => {
  const [quantities, setQuantities] = useState(() =>
    initialQuantities(productivityDetail?.destinations),
  )

  const rolls = productivityDetail?.rolls ?? []
  const [usedRolls, setUsedRolls] = useState(() => initialRolls(productivityDetail?.rolls))
  const usedOf = (roll) => Number(usedRolls[roll.id]) || 0
  const [touchedRolls, setTouchedRolls] = useState({})
  const [redistributed, setRedistributed] = useState({})
  const targetsOf = (roll) => productivityDetail?.roll_targets?.[roll.id] ?? []
  const leftoverOf = (roll) =>
    Math.max(
      0,
      Math.round((Number(roll.settings?.quantity ?? 0) - alreadyUsed(roll) - usedOf(roll)) * 100) /
        100,
    )
  const withUsed = rolls.some((roll) => roll.settings?.used != null)
  const [lotComplete, setLotComplete] = useState(null)
  const answerComplete = (value) => {
    setLotComplete(value)
    setUsedRolls((current) => ({
      ...current,
      ...Object.fromEntries(
        rolls
          .filter((roll) => !touchedRolls[roll.id])
          .map((roll) => [roll.id, value ? initialRolls([roll])[roll.id] : '0']),
      ),
    }))
  }
  const changeRedistributed = (roll, position, values) =>
    setRedistributed((current) => ({
      ...current,
      [roll.id]: (current[roll.id] ?? []).map((item, index) =>
        index === position ? { ...item, ...values } : item,
      ),
    }))

  const totalAtFinish = !!productivityDetail?.total_at_finish
  const cap = Number(productivityDetail?.finish_cap ?? 0)
  const [typed, setTyped] = useState(() => String(productivityDetail?.finish_cap ?? ''))
  const typedUnits = Math.min(Number(typed) || 0, cap)

  const destinations = productivityDetail?.destinations ?? []
  const sizes = allSizes(destinations)
  const preview = productivityDetail?.preview
  const stops = preview?.stops ?? []
  const createsIngress = !!productivityDetail?.creates_ingress
  const byUnits = !createsIngress && productivityDetail?.measurement === 'units'
  const afterShift =
    !!productivityDetail?.shift_end && preview?.end === productivityDetail.shift_end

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

  const rule = productivityDetail?.rule
  // ETIQUETADO por unidades: el estándar sale de la curva que se está digitando (tiempo por unidad × unidades)
  const countsAtFinish = !!productivityDetail?.counts_at_finish
  const pending = destinations.reduce(
    (value, destination) =>
      value + (destination.sizes ?? []).reduce((sum, size) => sum + Number(size.quantity || 0), 0),
    0,
  )
  const asksComplete = countsAtFinish && total < pending
  const complete = !asksComplete || lotComplete === true
  const base = rule?.capacities?.[0]
  const factor = Number(productivityDetail?.multiplier?.factor) || 1
  const unitMinutes = base
    ? (base.time_unit === 'seg' ? base.time / 60 : Number(base.time)) * factor
    : null
  const liveUnits = countsAtFinish ? total : totalAtFinish ? typedUnits : null
  const standardMinutes =
    liveUnits !== null && unitMinutes !== null ? unitMinutes * liveUnits : preview?.standard_minutes
  const liveEfficiency =
    liveUnits !== null
      ? Number(preview?.worked_minutes) > 0 && unitMinutes !== null
        ? Math.round((standardMinutes / Number(preview.worked_minutes)) * 10000) / 100
        : null
      : preview?.efficiency
  const level = efficiencyLevel(liveEfficiency)
  const units = createsIngress ? total : preview?.units
  const efficiency =
    liveEfficiency === null || liveEfficiency === undefined ? '0' : formatNumber(liveEfficiency)

  const reference = [productivityDetail?.reference?.code, productivityDetail?.production_order?.lot]
    .filter(Boolean)
    .join('-')
  const estimated =
    standardMinutes && preview?.people ? Number(standardMinutes) / Number(preview.people) : null
  const cheer = cheerOf(liveEfficiency)

  const change = (detailId, sizeId, value) => {
    if (!/^\d*$/.test(value)) return
    setQuantities((current) => ({
      ...current,
      [detailId]: { ...current[detailId], [sizeId]: value },
    }))
  }

  const confirm = () =>
    onConfirm(
      createsIngress
        ? destinations.flatMap((destination) =>
            (destination.sizes ?? []).map((size) => ({
              production_order_detail_id: destination.production_order_detail_id,
              size_id: size.size_id,
              quantity: quantity(destination.production_order_detail_id, size.size_id),
            })),
          )
        : null,
      totalAtFinish ? typedUnits : null,
      rolls.map((roll) => ({
        production_order_detail_id: roll.id,
        used: usedOf(roll),
        ...(complete && (redistributed[roll.id] ?? []).length
          ? {
              redistribute: redistributed[roll.id].map((item) => ({
                production_order_id: item.production_order_id || null,
                quantity: Number(item.quantity) || 0,
              })),
            }
          : {}),
      })),
      asksComplete ? lotComplete : null,
    )

  return (
    <CModal
      visible={visible}
      onClose={onClose}
      alignment="center"
      size={createsIngress ? 'xl' : 'lg'}
      className="font-montserrat"
    >
      <ModalHeader className="modal-header-soft">
        <CModalTitle className="modal-title-soft">Finalizar trabajo</CModalTitle>
      </ModalHeader>
      <CModalBody className="p-3 p-md-4 font-inter">
        <div className="ws-result">
          <div className={`ws-efficiency-card ws-efficiency-${level}`}>
            <EfficiencyFace level={level} />
            <div className="d-flex flex-column align-items-center gap-1">
              <span className="ws-efficiency-value">
                {efficiency}
                <small>%</small>
              </span>
              <span className="ws-efficiency-label">Eficiencia</span>
              <span className="ws-efficiency-message">{efficiencyMessages[level]}</span>
            </div>
          </div>
          <div className="ws-result-side">
            <div className="ws-rule-stat ws-stat-solid ws-stat-duration ws-stat-wide">
              <span className="ws-data-label">
                Tiempo de trabajo{reference ? ` · ${reference}` : ''}
              </span>
              <span className="ws-result-value ws-duration-value">
                Trabajaron{' '}
                {formatMinutes(
                  Math.max(
                    0,
                    Number(preview?.duration_minutes ?? 0) - Number(preview?.stop_minutes ?? 0),
                  ),
                )}
              </span>
              <span className="ws-data-label">
                De {formatDateTime(preview?.start)} a {formatDateTime(preview?.end)}
                {estimated !== null && ` · Estimado: ${formatMinutes(estimated)}`}
              </span>
              {cheer && <span className="ws-duration-cheer">{cheer}</span>}
            </div>
            <div className="ws-rule-stats ws-result-stats ws-result-extra">
              {(createsIngress || byUnits || (units !== null && units !== undefined)) && (
                <div className="ws-rule-stat ws-stat-solid ws-stat-units">
                  <span className="ws-result-value">
                    {formatNumber(
                      totalAtFinish ? typedUnits : byUnits ? productivityDetail?.produced : units,
                    )}
                  </span>
                  <span className="ws-data-label">Unidades</span>
                </div>
              )}
              <div
                className={`ws-rule-stat ws-stat-solid ${Number(preview?.stop_minutes) > 0 ? 'ws-stat-stops' : 'ws-stat-none'}`}
              >
                <span className="ws-result-value">{formatMinutes(preview?.stop_minutes)}</span>
                <span className="ws-data-label">En paradas</span>
              </div>
              <div className="ws-rule-stat ws-stat-solid ws-stat-people">
                <span className="ws-result-value">{formatNumber(preview?.people)}</span>
                <span className="ws-data-label">
                  {Number(preview?.people) === 1 ? 'Persona' : 'Personas'}
                </span>
              </div>
            </div>
          </div>
        </div>

        <div className="bg-white border rounded-3 overflow-hidden border-kanri mt-2">
          <CardHeader icon={ClipboardList} title="RESUMEN DEL TRABAJO" />
          <div className="table-responsive">
            <table
              className="table align-middle mb-0 w-100"
              style={{ borderCollapse: 'separate', borderSpacing: 0 }}
            >
              <thead className="bg-kanri-gray-50">
                <tr className="font-poppins">
                  {[
                    'REFERENCIA',
                    ...(createsIngress || byUnits ? ['TOTAL'] : []),
                    'PERSONAS',
                    'HORA INICIO',
                    'HORA FIN',
                  ].map((label) => (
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
                  <td className="table-cell py-3 px-2 text-center align-middle fs-sm">
                    {reference || '—'}
                  </td>
                  {(createsIngress || byUnits) && (
                    <td className="table-cell py-3 px-2 text-center align-middle fw-bold text-primary">
                      {totalAtFinish ? (
                        <div className="d-flex flex-column align-items-center gap-1">
                          <CFormInput
                            inputMode="numeric"
                            value={typed}
                            onChange={(e) => {
                              if (/^\d*$/.test(e.target.value)) setTyped(e.target.value)
                            }}
                            className="table-input font-inter text-center input-width-90"
                            aria-label="Unidades hechas"
                          />
                          <span className="fs-2xs text-kanri-muted fw-normal">
                            ¿Cuántas hicieron? Máximo {formatNumber(cap)}
                          </span>
                        </div>
                      ) : (
                        formatNumber(createsIngress ? total : productivityDetail?.produced)
                      )}
                    </td>
                  )}
                  <td className="table-cell py-3 px-2 text-center align-middle fs-sm">
                    {preview?.people ?? productivityDetail?.rule?.people ?? '—'}
                  </td>
                  <td className="table-cell py-3 px-2 text-center align-middle fs-sm">
                    {formatDateTime(preview?.start ?? productivityDetail?.start)}
                  </td>
                  <td className="table-cell py-3 px-2 text-center align-middle fs-sm">
                    {formatDateTime(preview?.end)}
                    <span className="d-block fs-2xs text-kanri-muted">
                      {afterShift ? 'Fin del turno' : 'Al finalizar ahora'}
                    </span>
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>

        <div className="bg-white border rounded-3 overflow-hidden mt-3 border-kanri">
          <CardHeader icon={PauseCircle} title="PARADAS">
            <span
              className={`status-badge ${Number(preview?.stop_minutes) > 0 ? 'status-badge-rejected' : 'status-badge-empty'} font-inter fs-sm fw-semibold`}
            >
              Total: {formatMinutes(preview?.stop_minutes)}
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
                      <td className="table-cell py-2 px-2 text-center align-middle">{stop.name}</td>
                      <td className="table-cell py-2 px-2 text-center align-middle">
                        {stop.type === 'programmed' ? 'Programada' : 'No programada'}
                      </td>
                      <td className="table-cell py-2 px-2 text-center align-middle">
                        {formatDateTime(stop.start)}
                      </td>
                      <td className="table-cell py-2 px-2 text-center align-middle">
                        {formatDateTime(stop.end)}
                      </td>
                      <td className="table-cell py-2 px-2 text-center align-middle">
                        {formatMinutes(stop.minutes)}
                      </td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td
                      colSpan={5}
                      className="table-cell font-inter p-3 text-center text-kanri-muted fs-sm"
                    >
                      No hubo paradas durante este trabajo.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>

        {createsIngress && (
          <div className="bg-white border rounded-3 overflow-hidden mt-3 border-kanri">
            <CardHeader icon={ChartSpline} title="ESPECIFICACIONES DE CURVA" />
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
                    const own = new Set((destination.sizes ?? []).map((size) => size.size_id))
                    return (
                      <tr key={detailId} className="font-inter">
                        <td
                          className="table-cell text-center align-middle"
                          style={{ ...thStyle, minWidth: '100px' }}
                        >
                          {destination.destination || '-'}
                        </td>
                        <td className="table-cell py-2 px-2 text-center align-middle fs-sm">
                          {destination.reference || '-'}
                        </td>
                        {sizes.map((size) => (
                          <td
                            key={size.id}
                            className="table-cell py-2 px-2 text-center align-middle"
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
                        <td className="table-cell table-input-spc py-2 px-2 text-center align-middle fw-bold">
                          {formatNumber(rowTotal(detailId))}
                        </td>
                      </tr>
                    )
                  })}
                  <tr className="font-poppins">
                    <td
                      colSpan={2}
                      className="table-cell text-center align-middle"
                      style={{ ...thStyle }}
                    >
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
                    <td className="table-cell text-primary py-3 px-2 text-center fw-bold font-inter fs-sm">
                      {formatNumber(total)}
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>
        )}

        {asksComplete && (
          <div
            className={`bg-white border rounded-3 mt-3 px-3 py-2 d-flex flex-wrap align-items-center justify-content-between gap-2 font-inter ${errors?.lot_complete ? 'border-danger table-cell-errors' : 'border-kanri'}`}
          >
            <div className="d-flex align-items-center gap-2 fs-sm">
              <span className="fw-semibold text-kanri-strong">¿El lote quedó completo?</span>
              <span className="text-kanri-muted">
                Se registran {formatNumber(total)} de las {formatNumber(pending)} unidades que le
                faltan al lote.
              </span>
              <CellError messages={errors?.lot_complete} />
            </div>
            <div className="d-flex gap-2">
              <CButton
                size="sm"
                color="primary"
                variant={lotComplete === true ? undefined : 'outline'}
                className="font-inter fw-semibold"
                onClick={() => answerComplete(true)}
              >
                Sí, quedó completo
              </CButton>
              <CButton
                size="sm"
                color="secondary"
                variant={lotComplete === false ? undefined : 'outline'}
                className="font-inter fw-semibold"
                onClick={() => answerComplete(false)}
              >
                No, faltan unidades
              </CButton>
            </div>
          </div>
        )}

        {createsIngress && rolls.length > 0 && (
          <div className="bg-white border rounded-3 overflow-hidden mt-3 border-kanri">
            <CardHeader icon={Shell} title="TELA UTILIZADA">
              <span className="status-badge status-badge-empty font-inter fs-sm fw-semibold">
                Total:{' '}
                {formatNumber(
                  rolls.reduce((sum, roll) => sum + alreadyUsed(roll) + usedOf(roll), 0),
                )}{' '}
                m
              </span>
            </CardHeader>
            <div className="table-responsive">
              <table
                className="table align-middle mb-0 w-100"
                style={{ borderCollapse: 'separate', borderSpacing: 0 }}
              >
                <thead className="bg-kanri-gray-50">
                  <tr className="font-poppins">
                    {[
                      'ROLLO',
                      'METROS',
                      'ASIGNADO',
                      ...(withUsed ? ['YA UTILIZADO'] : []),
                      'MÁXIMO',
                      'UTILIZADO',
                      'SOBRA',
                      'ACCIONES',
                    ].map((label) => (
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
                  {rolls.map((roll, index) => {
                    const limit = rollLimit(roll)
                    const assigned = Number(roll.settings?.quantity ?? 0)
                    const entries = redistributed[roll.id] ?? []
                    const leftover = leftoverOf(roll)
                    return (
                      <Fragment key={roll.id}>
                        <tr className="font-inter fs-sm">
                          <td className="table-cell py-2 px-2 text-center align-middle">
                            {roll.model?.name ?? '—'}
                          </td>
                          <td className="table-cell py-2 px-2 text-center align-middle">
                            {formatNumber(roll.model?.settings?.values?.meters)} m
                          </td>
                          <td className="table-cell py-2 px-2 text-center align-middle">
                            {formatNumber(assigned)} m
                          </td>
                          {withUsed && (
                            <td className="table-cell py-2 px-2 text-center align-middle">
                              {formatNumber(alreadyUsed(roll))} m
                            </td>
                          )}
                          <td className="table-cell py-2 px-2 text-center align-middle">
                            {formatNumber(limit)} m
                          </td>
                          <td
                            className={`table-cell py-2 px-2 text-center align-middle ${errors?.[`rolls.${index}.used`] ? 'table-cell-errors' : ''}`}
                          >
                            <div className="d-flex align-items-center gap-1">
                              <CFormInput
                                inputMode="decimal"
                                value={usedRolls[roll.id] ?? ''}
                                className="table-input border-0 shadow-none py-1 font-inter w-100 text-center"
                                aria-label={`Metros utilizados del rollo ${roll.model?.name ?? ''}`}
                                onChange={(event) => {
                                  if (/^\d*\.?\d{0,2}$/.test(event.target.value)) {
                                    setTouchedRolls((current) => ({
                                      ...current,
                                      [roll.id]: true,
                                    }))
                                    setUsedRolls((current) => ({
                                      ...current,
                                      [roll.id]: event.target.value,
                                    }))
                                  }
                                }}
                                onBlur={() => {
                                  if (usedRolls[roll.id] === '')
                                    setUsedRolls((current) => ({ ...current, [roll.id]: '0' }))
                                }}
                              />
                              <CellError messages={errors?.[`rolls.${index}.used`]} />
                            </div>
                          </td>
                          <td
                            className={`table-cell table-input-spc py-2 px-2 text-center align-middle fw-bold ${errors?.[`rolls.${index}.redistribute`] ? 'table-cell-errors' : ''}`}
                          >
                            <div className="d-flex align-items-center justify-content-center gap-1">
                              {formatNumber(leftover)} m
                              <CellError messages={errors?.[`rolls.${index}.redistribute`]} />
                            </div>
                          </td>
                          <td className="table-cell py-2 px-2 text-center align-middle">
                            {complete && leftover > 0 && targetsOf(roll).length > 0 && (
                              <div className="d-flex justify-content-center">
                                <AppTooltip content="Redistribuir lo que sobra" placement="top">
                                  <button
                                    type="button"
                                    className="td-button-reasigned-edit"
                                    aria-label={`Redistribuir lo que sobra del rollo ${roll.model?.name ?? ''}`}
                                    onClick={() =>
                                      setRedistributed((current) => ({
                                        ...current,
                                        [roll.id]: [
                                          ...(current[roll.id] ?? []),
                                          { production_order_id: '', quantity: '' },
                                        ],
                                      }))
                                    }
                                  >
                                    <Shuffle size={16} />
                                  </button>
                                </AppTooltip>
                              </div>
                            )}
                          </td>
                        </tr>
                        {(complete ? entries : []).map((entry, position) => (
                          <tr key={`${roll.id}-${position}`} className="font-inter fs-sm">
                            <td
                              colSpan={withUsed ? 5 : 4}
                              className="table-cell py-2 px-2 text-end align-middle text-muted"
                            >
                              Pasar a la referencia
                            </td>
                            <td
                              className={`table-cell py-2 px-2 align-middle ${errors?.[`rolls.${index}.redistribute.${position}.production_order_id`] ? 'table-cell-errors' : ''}`}
                            >
                              <div className="d-flex align-items-center gap-1">
                                <CFormSelect
                                  size="sm"
                                  className="font-inter"
                                  aria-label="Referencia que recibe la tela"
                                  value={entry.production_order_id}
                                  onChange={(event) =>
                                    changeRedistributed(roll, position, {
                                      production_order_id: Number(event.target.value) || '',
                                    })
                                  }
                                >
                                  <option value="">Selecciona...</option>
                                  {targetsOf(roll)
                                    .filter(
                                      (order) =>
                                        order.id === entry.production_order_id ||
                                        !entries.some(
                                          (other) => other.production_order_id === order.id,
                                        ),
                                    )
                                    .map((order) => (
                                      <option key={order.id} value={order.id}>
                                        {order.technical_sheet?.product?.code ?? ''}-{order.cut}
                                      </option>
                                    ))}
                                </CFormSelect>
                                <CellError
                                  messages={
                                    errors?.[
                                      `rolls.${index}.redistribute.${position}.production_order_id`
                                    ]
                                  }
                                />
                              </div>
                            </td>
                            <td
                              className={`table-cell py-2 px-2 text-center align-middle ${errors?.[`rolls.${index}.redistribute.${position}.quantity`] ? 'table-cell-errors' : ''}`}
                            >
                              <div className="d-flex align-items-center gap-1">
                                <CFormInput
                                  inputMode="decimal"
                                  value={entry.quantity}
                                  placeholder="m"
                                  className="table-input border-0 shadow-none py-1 font-inter w-100 text-center"
                                  aria-label="Metros que se pasan"
                                  onChange={(event) => {
                                    if (DECIMAL.test(event.target.value))
                                      changeRedistributed(roll, position, {
                                        quantity: event.target.value,
                                      })
                                  }}
                                />
                                <CellError
                                  messages={
                                    errors?.[`rolls.${index}.redistribute.${position}.quantity`]
                                  }
                                />
                              </div>
                            </td>
                            <td className="table-cell py-2 px-2 text-center align-middle">
                              <div className="d-flex justify-content-center">
                                <AppTooltip content="Quitar" placement="top">
                                  <button
                                    type="button"
                                    className="td-button-delete"
                                    aria-label="Quitar esta redistribución"
                                    onClick={() =>
                                      setRedistributed((current) => ({
                                        ...current,
                                        [roll.id]: (current[roll.id] ?? []).filter(
                                          (item, index) => index !== position,
                                        ),
                                      }))
                                    }
                                  >
                                    <Trash2 size={16} />
                                  </button>
                                </AppTooltip>
                              </div>
                            </td>
                          </tr>
                        ))}
                      </Fragment>
                    )
                  })}
                </tbody>
              </table>
            </div>
          </div>
        )}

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
          disabled={busy}
          onClick={confirm}
        >
          {busy ? <CSpinner size="sm" /> : <CheckCircle2 size={14} />}
          Finalizar
        </CButton>
      </CModalFooter>
    </CModal>
  )
}

export default ModalFinishProductivityDetail
