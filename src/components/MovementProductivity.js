import { useEffect, useState } from 'react'
import { CSpinner } from '@coreui/react'
import { Clock, Gauge, Hourglass, Package, PauseCircle, Timer, Users } from 'lucide-react'
import MovementStateCard, { SectionTitle } from '@/components/MovementStateCard'
import EfficiencyFace, { efficiencyLevel } from '@/components/EfficiencyFace'
import { detailMetrics, employeesOf } from '@/utils/productivityMetrics'

const toDate = (value) => (value ? new Date(String(value).replace(' ', 'T')) : null)

const formatTime = (value) => {
  const date = toDate(value)
  if (!date) return ''
  return `${date.getHours() % 12 || 12}:${String(date.getMinutes()).padStart(2, '0')} ${date.getHours() >= 12 ? 'PM' : 'AM'}`
}

const formatClock = (value) => {
  if (!value) return ''
  const [hours, minutes] = String(value).slice(0, 5).split(':').map(Number)
  return `${hours % 12 || 12}:${String(minutes).padStart(2, '0')} ${hours >= 12 ? 'PM' : 'AM'}`
}

const formatDay = (value) =>
  String(value ?? '')
    .slice(0, 10)
    .split('-')
    .reverse()
    .join('/')

const formatMinutes = (minutes) => {
  const seconds = Math.round((Number(minutes) || 0) * 60)
  if (seconds > 0 && seconds < 60) return `${seconds} s`
  const value = Math.round(Number(minutes) || 0)
  if (value < 60) return `${value} min`
  return `${Math.floor(value / 60)} h${value % 60 ? ` ${value % 60} min` : ''}`
}

const formatNumber = (value) => Number(value ?? 0).toLocaleString('es-CO')

const has = (value) => value !== null && value !== undefined

const employeeName = (employee) =>
  [employee.person?.names, employee.person?.last_names].filter(Boolean).join(' ') || '—'

const weighted = (details) => {
  const timed = details.filter(
    (detail) => Number(detail.worked_minutes) > 0 && has(detail.standard_minutes),
  )
  const worked = timed.reduce((total, detail) => total + Number(detail.worked_minutes), 0)
  const standard = timed.reduce((total, detail) => total + Number(detail.standard_minutes), 0)
  return worked > 0 ? Math.round((standard / worked) * 100) : null
}

const people = (details) =>
  new Set(details.flatMap((detail) => (detail.employees ?? []).map((employee) => employee.id))).size

const Kpi = ({ tone, icon, label, value, detail }) => (
  <div className={`mp-kpi mp-kpi-${tone}`}>
    <span className="mp-kpi-icon">{icon}</span>
    <div className="d-flex flex-column">
      <span className="mp-kpi-label">{label}</span>
      <span className="mp-kpi-value">{value}</span>
      {detail && <span className="mp-kpi-detail">{detail}</span>}
    </div>
  </div>
)

const MovementProductivity = ({ movement, load }) => {
  const [data, setData] = useState(null)
  const [error, setError] = useState(null)

  const inputs = (movement?.movement_details_input ?? [])
    .map((detail) => `${detail.id}:${detail.status}`)
    .join(',')

  useEffect(() => {
    if (!movement?.id) return
    load(movement.id)
      .then((response) => {
        setData(response.data)
        setError(null)
      })
      .catch((failure) =>
        setError(failure?.message || 'No se pudo consultar la productividad del proceso.'),
      )
  }, [movement?.id, inputs])

  const details = (data?.productivity_details ?? []).map((detail) => ({
    ...detail,
    ...detailMetrics(detail),
    units: detail.units,
    employees: employeesOf(detail),
  }))
  const byUnits = data?.measurement === 'units'
  const stepKey = (step) => `${step?.model_type}:${step?.model_id}`
  const steps = (data?.steps ?? []).map((step) => ({
    ...step,
    units: details
      .filter((detail) => stepKey(detail.step) === stepKey(step))
      .reduce((total, detail) => total + Number(detail.units ?? 0), 0),
  }))
  const units =
    byUnits && steps.length
      ? Math.min(...steps.map((step) => step.units), Number(data?.received ?? 0))
      : details.reduce((total, detail) => total + Number(detail.units ?? 0), 0)
  const efficiency = weighted(details)
  const duration = details.reduce(
    (total, detail) => total + Number(detail.duration_minutes ?? 0),
    0,
  )
  const borrowed = new Set(
    details.flatMap((detail) =>
      (detail.employees ?? [])
        .filter((employee) => employee.borrowed_from)
        .map((employee) => employee.id),
    ),
  ).size
  const progress = data?.received ? Math.min(Math.round((units / data.received) * 100), 100) : 0

  const workstations = Object.values(
    details.reduce((groups, detail) => {
      const key = `${detail.model?.id}-${detail.model?.name}`
      groups[key] = groups[key] ?? { key, name: detail.model?.name ?? '—', details: [] }
      groups[key].details.push(detail)
      return groups
    }, {}),
  ).map((group) => ({
    ...group,
    units: group.details.reduce((total, detail) => total + Number(detail.units ?? 0), 0),
    duration: group.details.reduce(
      (total, detail) => total + Number(detail.duration_minutes ?? 0),
      0,
    ),
    efficiency: weighted(group.details),
    people: people(group.details),
  }))
  const topUnits = Math.max(...workstations.map((group) => group.units), 1)

  return (
    <div className="mt-4 font-inter">
      <SectionTitle>Productividad</SectionTitle>

      {!data && !error ? (
        <div className="d-flex align-items-center justify-content-center gap-2 py-4 mt-3 fs-sm fw-semibold text-kanri-muted">
          <CSpinner size="sm" className="text-kanri-navy" />
          Consultando la productividad...
        </div>
      ) : error ? (
        <div className="ws-alert ws-alert-danger fs-sm mt-3">{error}</div>
      ) : !details.length ? (
        data?.received > 0 ? (
          <MovementStateCard tone="warning" icon={Timer} title="SIN PRODUCTIVIDAD REGISTRADA">
            Las unidades ingresaron a {movement?.model?.name}, pero todavía no hay trabajo
            registrado de esta referencia en este proceso.
          </MovementStateCard>
        ) : (
          <MovementStateCard tone="muted" icon={Hourglass} title="ESPERANDO INGRESO">
            La productividad aparecerá cuando ingresen unidades a este proceso y se registre
            trabajo.
          </MovementStateCard>
        )
      ) : (
        <div className="d-flex flex-column gap-4 p-3 p-md-4 border rounded-3 border-kanri mt-3">
          <div className="mp-kpis">
            <Kpi
              tone="units"
              icon={<Package size={20} />}
              label="Unidades"
              value={byUnits || units ? formatNumber(units) : '—'}
              detail={
                byUnits
                  ? `de ${formatNumber(data.received)} recibidas`
                  : units
                    ? 'ingresadas al destino'
                    : 'se trabaja el lote completo'
              }
            />
            <div className={`mp-kpi mp-kpi-efficiency-${efficiencyLevel(efficiency)}`}>
              <span className="mp-face">
                <EfficiencyFace level={efficiencyLevel(efficiency)} />
              </span>
              <div className="d-flex flex-column">
                <span className="mp-kpi-label">Eficiencia</span>
                <span className="mp-kpi-value">{has(efficiency) ? `${efficiency} %` : '—'}</span>
                <span className="mp-kpi-detail">ponderada por tiempo</span>
              </div>
            </div>
            <Kpi
              tone="time"
              icon={<Clock size={20} />}
              label="Tiempo"
              value={formatMinutes(duration)}
              detail={`en ${details.length} ${details.length === 1 ? 'registro' : 'registros'}`}
            />
            <Kpi
              tone="people"
              icon={<Users size={20} />}
              label="Personas"
              value={formatNumber(people(details))}
              detail={
                borrowed ? `${borrowed} ${borrowed === 1 ? 'prestada' : 'prestadas'}` : 'del puesto'
              }
            />
          </div>

          {byUnits && data.received > 0 && (
            <div className="d-flex flex-column gap-2">
              <span className="ws-data-label">Avance del destino</span>
              <div className="mp-progress">
                <span style={{ width: `${progress}%` }} />
              </div>
              <span className="fs-sm text-kanri-muted">
                <strong className="text-kanri-strong">{formatNumber(units)}</strong> producidas ·{' '}
                {formatNumber(Math.max(data.received - units, 0))} por hacer ({progress} %)
              </span>
            </div>
          )}

          {byUnits && data.received > 0 && steps.length > 1 && (
            <div className="d-flex flex-column gap-2">
              <span className="ws-data-label">Avance por paso</span>
              {steps.map((step) => (
                <div key={stepKey(step)} className="mp-station mp-step">
                  <span className="mp-station-name">{step.name}</span>
                  <div className="mp-station-bar">
                    <span
                      style={{ width: `${Math.min((step.units / data.received) * 100, 100)}%` }}
                    />
                  </div>
                  <span className="mp-station-units">
                    {formatNumber(step.units)} de {formatNumber(data.received)}
                  </span>
                </div>
              ))}
            </div>
          )}

          <div className="d-flex flex-column gap-2">
            <span className="ws-data-label">Por puesto de trabajo</span>
            {workstations.map((group) => (
              <div key={group.key} className="mp-station">
                <span className="mp-station-name">{group.name}</span>
                <div className="mp-station-bar">
                  <span style={{ width: `${(group.units / topUnits) * 100}%` }} />
                </div>
                <span className="mp-station-units">
                  {group.units || !byUnits ? `${formatNumber(group.units)} u` : '0 u'}
                </span>
                <span
                  className={`status-badge mp-badge-${efficiencyLevel(group.efficiency)} fs-xs fw-bold`}
                >
                  {has(group.efficiency) ? `${group.efficiency} %` : '—'}
                </span>
                <span className="fs-xs text-kanri-muted text-nowrap">
                  {formatMinutes(group.duration)} · {group.people}{' '}
                  {group.people === 1 ? 'persona' : 'personas'}
                </span>
              </div>
            ))}
          </div>

          <div className="d-flex flex-column gap-2">
            <span className="ws-data-label">Registros de trabajo</span>
            {details.map((detail) => {
              const level = efficiencyLevel(detail.efficiency)
              return (
                <div key={detail.id} className={`mp-record mp-record-${level}`}>
                  <div className="d-flex flex-wrap justify-content-between align-items-start gap-2">
                    <div className="d-flex flex-column">
                      <span className="fw-bold text-kanri-strong">
                        {formatDay(detail.productivity?.date)} · {detail.model?.name}
                        {!detail.end && <span className="mp-live ms-2">EN CURSO</span>}
                      </span>
                      <span className="fs-xs text-kanri-muted">
                        Turno {formatClock(detail.productivity?.start_time)} a{' '}
                        {formatClock(detail.productivity?.end_time)}
                      </span>
                    </div>
                    <div className="d-flex align-items-center gap-2">
                      <span className="mp-face mp-face-sm">
                        <EfficiencyFace level={level} />
                      </span>
                      <span className={`status-badge mp-badge-${level} fs-sm fw-bold`}>
                        {has(detail.efficiency)
                          ? `${Number(detail.efficiency).toLocaleString('es-CO')} %`
                          : '—'}
                      </span>
                    </div>
                  </div>
                  <div className="d-flex flex-wrap gap-3 fs-sm">
                    <span>
                      <Clock size={14} className="me-1" />
                      {formatTime(detail.start)} → {detail.end ? formatTime(detail.end) : 'ahora'} ·{' '}
                      {formatMinutes(detail.duration_minutes)}
                    </span>
                    <span>
                      <PauseCircle size={14} className="me-1" />
                      {Number(detail.stop_minutes) > 0
                        ? `${formatMinutes(detail.stop_minutes)} en paradas`
                        : 'Sin paradas'}
                    </span>
                    <span className="fw-semibold">
                      <Gauge size={14} className="me-1" />
                      {has(detail.units)
                        ? `${formatNumber(detail.units)} unidades`
                        : 'Lote completo'}
                      {Number(detail.other_units) > 0 && (
                        <span className="fw-normal text-kanri-muted">
                          {' '}
                          · también {formatNumber(detail.other_units)} de otros destinos
                        </span>
                      )}
                    </span>
                  </div>
                  <div className="d-flex flex-wrap gap-2">
                    {(detail.employees ?? []).map((employee) => (
                      <span
                        key={employee.id}
                        className={`${employee.borrowed_from ? 'ws-borrowed-chip' : 'ws-own-chip'} fs-xs rounded-2 px-2 py-1`}
                      >
                        <span className="fw-semibold text-kanri-strong">
                          {employeeName(employee)}
                        </span>
                        <span
                          className={`fw-semibold ${employee.borrowed_from ? 'ws-borrowed-from' : 'ws-own-from'}`}
                        >
                          {' · '}
                          {String(employee.borrowed_from ?? detail.model?.name ?? '').toUpperCase()}
                        </span>
                      </span>
                    ))}
                  </div>
                </div>
              )
            })}
          </div>
        </div>
      )}
    </div>
  )
}

export default MovementProductivity
