import { useEffect } from 'react'
import { CButton, CCard, CSpinner } from '@coreui/react'
import { IoMdArrowDropright } from 'react-icons/io'
import { ArrowLeftCircle, ChevronRight, Clock, Users } from 'lucide-react'
import EfficiencyFace, { efficiencyLevel } from '@/components/EfficiencyFace'
import { detailMetrics, toDate } from '@/utils/productivityMetrics'
import { referenceLabel } from '@/utils/shiftDashboard'

const formatMinutes = (minutes) => {
  const seconds = Math.round((Number(minutes) || 0) * 60)
  if (seconds > 0 && seconds < 60) return `${seconds} s`
  const value = Math.round(Number(minutes) || 0)
  if (value < 60) return `${value} min`
  return `${Math.floor(value / 60)} h${value % 60 ? ` ${value % 60} min` : ''}`
}

const formatMoment = (date) =>
  date
    ? new Intl.DateTimeFormat('es-CO', {
        day: 'numeric',
        month: 'short',
        hour: 'numeric',
        minute: '2-digit',
        hour12: true,
      }).format(date)
    : '—'

const summarize = (records) => {
  const finished = records.filter((record) => record.finished)
  const worked = finished.reduce((total, record) => total + (record.metrics.worked_minutes ?? 0), 0)
  const standard = finished.reduce(
    (total, record) => total + (record.metrics.standard_minutes ?? 0),
    0,
  )
  return {
    start: new Date(Math.min(...records.map((record) => record.start))),
    end: records.some((record) => !record.finished)
      ? null
      : new Date(Math.max(...records.map((record) => record.end))),
    minutes: records.reduce(
      (total, record) =>
        total + (record.metrics.duration_minutes ?? 0) - (record.metrics.stop_minutes ?? 0),
      0,
    ),
    people: Math.max(...records.map((record) => record.metrics.people)),
    efficiency: worked > 0 && standard > 0 ? Math.round((standard / worked) * 1000) / 10 : null,
  }
}

const groupBy = (list, key) =>
  list.reduce((groups, item) => {
    const found = groups.find((group) => group.key === key(item))
    if (found) found.items.push(item)
    else groups.push({ key: key(item), items: [item] })
    return groups
  }, [])

const linesOf = (details) =>
  groupBy(
    details.map((detail) => ({
      detail,
      start: toDate(detail.start),
      end: detail.end ? toDate(detail.end) : null,
      finished: !!detail.end,
      metrics: detailMetrics(detail),
    })),
    (record) => record.detail.production_order_id,
  ).map((lot) => ({
    key: lot.key,
    label: referenceLabel(lot.items[0].detail.production_order),
    summary: summarize(lot.items),
    processes: groupBy(lot.items, (record) => record.detail.productivity?.model_id).map(
      (process) => ({
        key: process.key,
        name: process.items[0].detail.productivity?.model?.name ?? 'Proceso',
        summary: summarize(process.items),
        steps: groupBy(
          process.items,
          (record) => `${record.detail.model_type}:${record.detail.model_id}`,
        ).map((step) => ({
          key: step.key,
          name: step.items[0].detail.model?.name ?? 'Puesto',
          records: step.items.length,
          summary: summarize(step.items),
        })),
      }),
    ),
  }))

const Efficiency = ({ value, running }) =>
  value === null ? (
    <span className={`prod-line-efficiency ${running ? 'prod-line-running' : ''}`}>
      {running ? 'En curso' : 'Sin eficiencia'}
    </span>
  ) : (
    <span className={`prod-line-efficiency dash-cell-${efficiencyLevel(value)}`}>
      <EfficiencyFace level={efficiencyLevel(value)} />
      {value} %
    </span>
  )

const Step = ({ step }) => (
  <div className="prod-line-step">
    <span className="prod-line-step-name">{step.name}</span>
    <span className="prod-line-step-time">
      {formatMoment(step.summary.start)} →{' '}
      {step.summary.end ? formatMoment(step.summary.end) : 'en curso'}
    </span>
    <span className="prod-line-step-meta">
      <span>
        <Clock size={13} /> {formatMinutes(step.summary.minutes)}
      </span>
      <span>
        <Users size={13} /> {step.summary.people}
      </span>
      {step.records > 1 && <span>{step.records} registros</span>}
    </span>
    <Efficiency value={step.summary.efficiency} running={!step.summary.end} />
  </div>
)

const Productivity = ({
  title,
  technicalSheetId,
  details,
  loading,
  errors,
  fetchDetails,
  onBack,
}) => {
  useEffect(() => {
    fetchDetails(technicalSheetId)
  }, [technicalSheetId])

  const lines = linesOf(details ?? [])

  return (
    <CCard className="mb-4 p-3 p-md-4 shadow-sm border-0">
      <div className="d-flex align-items-center justify-content-between flex-wrap gap-2 mb-3">
        <div className="d-flex align-items-center">
          <IoMdArrowDropright className="text-kanri-red" size={35} />
          <span className="fw-bold fs-5 font-montserrat">
            Productividad{title ? ` · ${title}` : ''}
          </span>
        </div>
        <CButton
          className="d-flex align-items-center gap-2 font-poppins btn-primary-revolve"
          onClick={onBack}
        >
          <ArrowLeftCircle size={16} /> Volver
        </CButton>
      </div>
      {errors?.message && <p className="text-danger font-inter">{errors.message}</p>}
      {loading ? (
        <div className="d-flex justify-content-center py-5">
          <CSpinner size="sm" className="text-kanri-navy" />
        </div>
      ) : !lines.length ? (
        <p className="text-center text-muted font-inter py-4 m-0">
          Esta referencia aún no tiene trabajos registrados.
        </p>
      ) : (
        <div className="d-flex flex-column gap-4 font-inter">
          {lines.map((lot) => (
            <section key={lot.key} className="prod-line">
              <div className="prod-line-lot">
                <span className="prod-line-lot-name">{lot.label}</span>
                <span className="prod-line-lot-meta">
                  {lot.processes.length} {lot.processes.length === 1 ? 'proceso' : 'procesos'} ·{' '}
                  {formatMinutes(lot.summary.minutes)} trabajados
                </span>
                <Efficiency value={lot.summary.efficiency} running={!lot.summary.end} />
              </div>
              {lot.processes.map((process, index) => (
                <div key={process.key} className="prod-line-process">
                  <div className="prod-line-process-header">
                    <span className="prod-line-process-number">{index + 1}</span>
                    <div className="d-flex flex-column">
                      <span className="prod-line-process-name">{process.name}</span>
                      <span className="prod-line-process-meta">
                        {formatMoment(process.summary.start)} →{' '}
                        {process.summary.end ? formatMoment(process.summary.end) : 'en curso'} ·{' '}
                        {formatMinutes(process.summary.minutes)}
                      </span>
                    </div>
                    <Efficiency value={process.summary.efficiency} running={!process.summary.end} />
                  </div>
                  <div className="prod-line-steps">
                    {process.steps.map((step, position) => (
                      <div key={step.key} className="prod-line-step-wrap">
                        {position > 0 && <ChevronRight size={18} className="prod-line-arrow" />}
                        <Step step={step} />
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </section>
          ))}
        </div>
      )}
    </CCard>
  )
}

export default Productivity
