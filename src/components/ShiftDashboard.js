import { useRef, useState, useEffect } from 'react'
import { CButton, CPopover } from '@coreui/react'
import {
  LayoutDashboard,
  Layers,
  Flag,
  CheckCircle2,
  Clock,
  XCircle,
  Shuffle,
  Coffee,
} from 'lucide-react'
import AppTooltip from '@/components/AppTooltip'
import EfficiencyFace, { efficiencyLevel, efficiencyMessages } from '@/components/EfficiencyFace'
import { buildDashboard, programmedGoal, subprocessTabs } from '@/utils/shiftDashboard'
import { buildCompliance } from '@/utils/planCompliance'
import { programsChain } from '@/utils/processWorkstations'
import { thStyle } from '@/components/StyleManagementCollection'

const formatNumber = (value) =>
  new Intl.NumberFormat('es-CO', { maximumFractionDigits: 1 }).format(Number(value) || 0)

const clock = (time) =>
  new Date(time).toLocaleTimeString('es-CO', { hour: 'numeric', minute: '2-digit', hour12: true })

const duration = (minutes) => {
  const total = Math.round(Number(minutes) || 0)
  const hours = Math.floor(total / 60)
  return hours ? `${hours} h ${total % 60} min` : `${total} min`
}

const percent = (value) =>
  value === null || value === undefined ? '—' : `${formatNumber(value)} %`

const GoalCard = ({ goal, final }) => {
  const top = Math.max(Number(goal.total) || 0, Number(goal.produced) || 0, 1)
  const reached = goal.total > 0 ? Math.round((goal.produced / goal.total) * 1000) / 10 : null
  const pace = goal.produced - goal.expected
  const tone = reached >= 100 ? 'good' : reached >= 90 ? 'near' : 'far'
  const live = !goal.finished
  const toneLive = final ? (reached >= 100 ? 'good' : 'near') : pace >= 0 ? 'good' : 'far'
  const message = live
    ? final
      ? reached >= 100
        ? '¡Ya cumplimos la meta del turno!'
        : `Faltan ${formatNumber(goal.total - goal.produced)} unidades para la meta del turno`
      : pace >= 0
        ? `Vamos ${formatNumber(pace)} por encima ${goal.programmed ? 'de lo programado' : 'del ritmo'}`
        : `Vamos ${formatNumber(-pace)} por debajo ${goal.programmed ? 'de lo programado' : 'del ritmo'}`
    : reached >= 100
      ? `¡Superamos la meta! +${formatNumber(goal.produced - goal.total)} unidades`
      : reached >= 90
        ? `¡Casi! Faltaron ${formatNumber(goal.total - goal.produced)} unidades`
        : `Faltaron ${formatNumber(goal.total - goal.produced)} unidades para la meta`
  return (
    <div className="dash-goal font-inter">
      <div className="dash-goal-title">
        <Flag size={15} /> META DEL TURNO
        <span className="dash-goal-hour">
          {goal.programmed ? 'según la programación' : `${formatNumber(goal.hour)} por hora`}
        </span>
      </div>
      <div className="dash-goal-row">
        <span className="dash-goal-label">Meta</span>
        <div className="dash-goal-track">
          <div
            className="dash-goal-bar dash-goal-bar-target"
            style={{ '--dash-goal-width': `${(goal.total / top) * 100}%` }}
          />
          {live && !final && (
            <div
              className="dash-goal-now"
              style={{ left: `${(goal.expected / top) * 100}%` }}
              title={`A esta hora deberíamos llevar ${formatNumber(goal.expected)}`}
            />
          )}
        </div>
        <span className="dash-goal-value">{formatNumber(goal.total)}</span>
      </div>
      <div className="dash-goal-row">
        <span className="dash-goal-label">Resultado</span>
        <div className="dash-goal-track">
          <div
            className={`dash-goal-bar dash-goal-bar-${live ? toneLive : tone}`}
            style={{ '--dash-goal-width': `${(goal.produced / top) * 100}%` }}
          />
        </div>
        <span className="dash-goal-value">{formatNumber(goal.produced)}</span>
      </div>
    </div>
  )
}

const Efficiency = ({ value, inProgress }) => {
  if (value === null || value === undefined) {
    return <span className="text-kanri-muted">{inProgress ? 'En curso' : '—'}</span>
  }
  const level = efficiencyLevel(value)
  return (
    <span className={`dash-efficiency dash-cell-${level}`}>
      <EfficiencyFace level={level} />
      {percent(value)}
    </span>
  )
}

const HourGoal = ({ hour, units = false }) => {
  if (!(hour.goal >= 0.5)) return <span className="text-kanri-muted">—</span>
  const tone = hour.goalCompliance >= 100 ? 'good' : hour.goalCompliance >= 85 ? 'near' : 'far'
  return (
    <div className="dash-hour-goal">
      <div className="dash-goal-track">
        <div
          className={`dash-goal-bar dash-goal-bar-${tone}`}
          style={{ '--dash-goal-width': `${Math.min(hour.goalCompliance, 100)}%` }}
        />
      </div>
      <span className="dash-hour-goal-value">
        {formatNumber(Math.round(hour.goalUnits ?? hour.units))} de{' '}
        {formatNumber(Math.round(hour.goal))}
        {!units && ` · ${percent(hour.goalCompliance)}`}
      </span>
    </div>
  )
}

const Header = ({ labels }) => (
  <thead>
    <tr className="font-poppins">
      {labels.map((label) => (
        <th key={label} style={thStyle} className="text-center align-middle">
          {label}
        </th>
      ))}
    </tr>
  </thead>
)

const Section = ({ title, children }) => (
  <div className="mt-4">
    <div className="section-strip mb-3">
      <span>{title}</span>
    </div>
    <div className="table-responsive border rounded-3 border-kanri">{children}</div>
  </div>
)

const PLAN_SEGMENTS = [
  { key: 'complete', label: 'Completas', tone: 'good', icon: CheckCircle2 },
  { key: 'partial', label: 'Parciales', tone: 'near', icon: Clock },
  { key: 'unworked', label: 'Sin trabajar', tone: 'none', icon: XCircle },
]

const RING = 2 * Math.PI * 52

const PlanRing = ({ plan }) => {
  const segments = PLAN_SEGMENTS.filter((segment) => plan[segment.key] > 0).map(
    (segment, index, list) => ({
      ...segment,
      length: (plan[segment.key] / plan.total) * RING,
      offset: list
        .slice(0, index)
        .reduce((total, item) => total + (plan[item.key] / plan.total) * RING, 0),
    }),
  )
  return (
    <div className="dash-plan-ring">
      <svg viewBox="0 0 120 120" aria-hidden="true">
        <circle cx="60" cy="60" r="52" className="dash-plan-ring-track" />
        {segments.map((segment) => (
          <circle
            key={segment.key}
            cx="60"
            cy="60"
            r="52"
            className={`dash-plan-ring-segment dash-plan-ring-${segment.tone}`}
            strokeDasharray={`${segment.length} ${RING - segment.length}`}
            strokeDashoffset={-segment.offset}
          />
        ))}
      </svg>
      <div className="dash-plan-ring-center">
        <span className="dash-plan-ring-value">
          {plan.complete}
          <small>/{plan.total}</small>
        </span>
        <span className="dash-plan-ring-label">completas</span>
      </div>
    </div>
  )
}

const PlanTile = ({ segment, plan }) => {
  const [open, setOpen] = useState(false)
  const references = plan.references.filter((item) => item.status === segment.key)
  const tile = (
    <button
      type="button"
      className={`dash-plan-tile dash-plan-tile-${segment.tone} ${references.length ? '' : 'dash-plan-tile-zero'}`}
      disabled={!references.length}
      onClick={() => setOpen((current) => !current)}
      onBlur={() => setOpen(false)}
    >
      <segment.icon size={22} />
      <span className="dash-plan-tile-value">{plan[segment.key]}</span>
      <span className="dash-plan-tile-label">{segment.label}</span>
    </button>
  )
  if (!references.length) return tile
  return (
    <CPopover
      trigger={[]}
      visible={open}
      placement="top"
      title={
        <div
          className={`d-flex align-items-center gap-2 font-montserrat fw-bold fs-sm dash-plan-reference-${segment.tone}`}
        >
          <segment.icon size={15} />
          <span>{segment.label}</span>
        </div>
      }
      content={
        <div className="d-flex flex-column gap-1 font-inter fs-sm dash-plan-popover">
          {references.map((item) => (
            <span
              key={item.id}
              className={`d-flex align-items-center gap-2 dash-plan-reference-${segment.tone}`}
            >
              <segment.icon size={14} className="flex-shrink-0" />
              <span className="fw-semibold text-kanri-strong">{item.reference}</span>
            </span>
          ))}
        </div>
      }
    >
      {tile}
    </CPopover>
  )
}

const JEAN_FACES = {
  party: {
    brows: ['M36 25 Q41 21 46 24', 'M54 24 Q59 21 64 25'],
    mouth: <path d="M43 39 Q50 50 57 39 Z" className="dash-jean-mouth-open" />,
  },
  good: {
    brows: ['M36 26 Q41 23 46 25', 'M54 25 Q59 23 64 26'],
    mouth: <path d="M44 41 Q50 46 56 41" className="dash-jean-mouth" />,
  },
  tired: {
    brows: ['M36 24 Q41 27 46 28', 'M54 28 Q59 27 64 24'],
    mouth: <path d="M44 44 Q47 41 50 44 Q53 47 56 44" className="dash-jean-mouth" />,
  },
  rest: {
    brows: ['M36 33 Q41 38 46 33', 'M54 33 Q59 38 64 33'],
    mouth: <path d="M46 42 Q50 45 54 42" className="dash-jean-mouth" />,
  },
  sit: {
    brows: ['M36 28 Q41 25 46 24', 'M54 24 Q59 25 64 28'],
    mouth: <path d="M44 46 Q50 40 56 46" className="dash-jean-mouth" />,
  },
}

const JeanConfetti = () =>
  [10, 24, 76, 90, 38, 62].map((x, index) => (
    <rect
      key={x}
      x={x}
      y="0"
      width="5"
      height="5"
      rx="1.2"
      className={`dash-jean-confetti dash-jean-confetti-${index % 3}`}
      style={{ animationDelay: `${index * 0.22}s` }}
    />
  ))

const JeanShapes = ({ layer }) => (
  <>
    <path
      d="M19 54 L50 54 L47.5 117 Q47.5 122 43 122 L22.5 122 Q18 122 18.3 117 Z"
      className={`dash-jean-leg-left dash-jean-${layer}`}
    />
    <path
      d="M50 54 L81 54 L81.7 117 Q82 122 77.5 122 L57 122 Q52.5 122 52.5 117 Z"
      className={`dash-jean-leg-right dash-jean-${layer}`}
    />
    <path d="M21 20 L79 20 L81 62 L19 62 Z" className={`dash-jean-${layer}`} />
    <rect x="18" y="8" width="64" height="15" rx="5" className={`dash-jean-${layer}`} />
  </>
)

const JeanDetails = () => (
  <>
    <path
      d="M18.4 111 L47.3 111 L47.5 117 Q47.5 122 43 122 L22.5 122 Q18 122 18.3 117 Z"
      className="dash-jean-cuff dash-jean-leg-left"
    />
    <path
      d="M52.7 111 L81.6 111 L81.7 117 Q82 122 77.5 122 L57 122 Q52.5 122 52.5 117 Z"
      className="dash-jean-cuff dash-jean-leg-right"
    />
    <path d="M18.4 111 L47.3 111" className="dash-jean-stitch dash-jean-leg-left" />
    <path d="M52.7 111 L81.6 111" className="dash-jean-stitch dash-jean-leg-right" />
    <path d="M21 23 L79 23" className="dash-jean-stitch" />
    <path d="M23 28 Q24 41 33 44" className="dash-jean-stitch" />
    <path d="M77 28 Q76 41 67 44" className="dash-jean-stitch" />
    <rect x="27" y="5" width="4.5" height="18" rx="2" className="dash-jean-loop" />
    <rect x="68.5" y="5" width="4.5" height="18" rx="2" className="dash-jean-loop" />
    <circle cx="50" cy="15.5" r="3.4" className="dash-jean-button" />
    <ellipse cx="34" cy="42" rx="4.5" ry="2.6" className="dash-jean-blush" />
    <ellipse cx="66" cy="42" rx="4.5" ry="2.6" className="dash-jean-blush" />
  </>
)

const JeanBuddy = ({ mood }) => {
  const face = JEAN_FACES[mood]
  const low = mood === 'sit' || mood === 'tired'
  return (
    <svg viewBox="0 0 100 130" className={`dash-jean dash-jean-${mood}`} aria-hidden="true">
      <ellipse cx="50" cy="126" rx="34" ry="3.5" className="dash-jean-shadow" />
      {mood === 'party' && <JeanConfetti />}
      <g className="dash-jean-figure">
        <JeanShapes layer="line" />
        <JeanShapes layer="fill" />
        <JeanDetails />
        {mood !== 'rest' && (
          <g className="dash-jean-eyes">
            <ellipse cx="41" cy="32" rx="5.5" ry="6.5" className="dash-jean-eye" />
            <ellipse cx="59" cy="32" rx="5.5" ry="6.5" className="dash-jean-eye" />
            <circle cx="41.5" cy={low ? 34 : 33} r="3" className="dash-jean-pupil" />
            <circle cx="58.5" cy={low ? 34 : 33} r="3" className="dash-jean-pupil" />
            <circle cx="42.6" cy="31" r="1" className="dash-jean-glint" />
            <circle cx="59.6" cy="31" r="1" className="dash-jean-glint" />
          </g>
        )}
        {face.brows.map((brow) => (
          <path key={brow} d={brow} className="dash-jean-brow" />
        ))}
        {face.mouth}
      </g>
      {mood === 'tired' && (
        <path d="M72 12 Q69 18 72 20 Q75 18 72 12 Z" className="dash-jean-drop" />
      )}
      {mood === 'rest' && (
        <>
          <text x="72" y="16" className="dash-jean-z dash-jean-z-1">
            z
          </text>
          <text x="82" y="6" className="dash-jean-z dash-jean-z-2">
            z
          </text>
        </>
      )}
      {mood === 'sit' && (
        <path d="M38 38 Q36.5 41 38 42.5 Q39.5 41 38 38 Z" className="dash-jean-drop" />
      )}
    </svg>
  )
}

const UnplannedNote = ({ references, short = false }) => {
  const [open, setOpen] = useState(false)
  if (!references.length) return null
  return (
    <CPopover
      trigger={[]}
      visible={open}
      placement="top"
      title={
        <div className="d-flex align-items-center gap-2 font-montserrat fw-bold fs-sm">
          <Shuffle size={15} />
          <span>No programadas</span>
        </div>
      }
      content={
        <div className="d-flex flex-column gap-1 font-inter fs-sm dash-plan-popover">
          {references.map((item) => (
            <span key={item.id} className="fw-semibold text-kanri-strong">
              {item.reference}
            </span>
          ))}
        </div>
      }
    >
      <button
        type="button"
        className={`dash-plan-extra ${short ? 'dash-plan-extra-short' : ''}`}
        onClick={() => setOpen((current) => !current)}
        onBlur={() => setOpen(false)}
      >
        <Shuffle size={16} className="flex-shrink-0" />
        <span>
          {short ? (
            <>
              Se {references.length === 1 ? 'trabajó' : 'trabajaron'}{' '}
              <strong>{references.length}</strong>{' '}
              {references.length === 1 ? 'referencia no programada' : 'referencias no programadas'}
            </>
          ) : (
            <>
              <strong>{references.length}</strong> no{' '}
              {references.length === 1 ? 'programada' : 'programadas'}
            </>
          )}
        </span>
      </button>
    </CPopover>
  )
}

const Compliance = ({ shift }) => {
  if (!(shift.productivity_details ?? []).some((detail) => detail.settings?.scanned_at)) return null
  const plan = buildCompliance(shift)
  const day = shift.date === new Date().toLocaleDateString('en-CA') ? 'hoy' : 'ese día'
  const missing = plan.total - plan.complete
  const level = plan.complete === plan.total ? 'high' : plan.complete === 0 ? 'low' : 'medium'
  const missingText = missing === 1 ? 'Falta 1' : `Faltan ${missing}`
  const mood =
    plan.complete === plan.total
      ? 'party'
      : plan.complete === 0
        ? 'sit'
        : plan.complete * 2 >= plan.total
          ? 'good'
          : 'tired'
  const bubble = {
    party: '¡Todo cumplido!',
    good: `¡Vamos bien! ${missingText}`,
    tired: missingText,
    sit: 'Ninguna aún',
  }[mood]
  const status =
    plan.complete === plan.total
      ? 'Todo terminado'
      : plan.complete === 0
        ? 'Ninguna terminada'
        : `${plan.complete} de ${plan.total} terminadas`

  return plan.total === 0 ? (
    <div className="dash-plan dash-plan-empty font-inter">
      <JeanBuddy mood="rest" />
      <div className="dash-plan-empty-text">
        <span className="dash-plan-empty-title">No se programaron referencias</span>
        <span className="dash-plan-empty-day">para {day}</span>
        <UnplannedNote references={plan.unplanned} short />
      </div>
    </div>
  ) : (
    <div className={`dash-plan dash-plan-${level} font-inter`}>
      <PlanRing plan={plan} />
      <div className="dash-plan-body">
        <div className="d-flex flex-column gap-1">
          <span className="dash-plan-headline">
            <strong>{plan.total}</strong>{' '}
            {plan.total === 1 ? 'referencia programada' : 'referencias programadas'}
          </span>
          <span className="dash-plan-status">{status}</span>
        </div>
        <div className="dash-plan-tiles">
          {PLAN_SEGMENTS.map((segment) => (
            <PlanTile key={segment.key} segment={segment} plan={plan} />
          ))}
        </div>
        <UnplannedNote references={plan.unplanned} />
      </div>
      <div className="dash-jean-option">
        <span className="dash-jean-bubble">{bubble}</span>
        <JeanBuddy mood={mood} />
      </div>
    </div>
  )
}

const ShiftDashboard = ({ shift, process, updatedAt }) => {
  const wrapper = useRef(null)
  const [tv, setTv] = useState(false)
  const [now, setNow] = useState(() => Date.now())
  const [tab, setTab] = useState('general')
  const [hovered, setHovered] = useState(null)

  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 60000)
    return () => clearInterval(timer)
  }, [])

  useEffect(() => {
    const onChange = () => setTv(document.fullscreenElement === wrapper.current)
    document.addEventListener('fullscreenchange', onChange)
    return () => document.removeEventListener('fullscreenchange', onChange)
  }, [])

  const moment = Math.max(now, updatedAt ?? 0)
  const tabs = subprocessTabs(shift, process)
  const active = tabs.find((item) => item.key === tab) ?? tabs[0]
  const board = buildDashboard(
    { ...shift, productivity_details: active.details },
    process,
    new Date(moment),
  )
  const total = board.total
  const level = total.efficiency === null ? 'zero' : efficiencyLevel(total.efficiency)
  const goal =
    board.goal ?? (programsChain(process) ? null : programmedGoal(shift, new Date(moment)))
  const hourGoals = board.hourly.some((hour) => hour.goal)
  const efficiencyLabel = board.rowGoals ? 'EFICIENCIA' : 'EFICIENCIA (CON RESPECTO A LA REGLA)'

  return (
    <div ref={wrapper} className={`dash ${tv ? 'dash-tv' : ''}`}>
      {tabs.length > 1 && (
        <div className="d-flex flex-wrap gap-2 mb-3">
          {tabs.map((item) => (
            <CButton
              key={item.key}
              size="sm"
              color="secondary"
              variant={item.key === active.key ? undefined : 'outline'}
              className="font-inter fw-semibold"
              onClick={() => setTab(item.key)}
            >
              {item.name}
              <span className="ms-2 badge bg-light text-dark">{item.count}</span>
            </CButton>
          ))}
        </div>
      )}
      <div className="dash-top">
        <div className="dash-top-side">
          <div className={`dash-summary ws-efficiency-${level}`}>
            <EfficiencyFace level={level} />
            <div className="d-flex flex-column">
              <span className="dash-summary-value">{percent(total.efficiency)}</span>
              <span className="dash-summary-label">Eficiencia · {efficiencyMessages[level]}</span>
            </div>
            <div className="dash-summary-stats">
              <span>
                Producido <strong>{formatNumber(total.produced)}</strong> de{' '}
                <strong>{formatNumber(total.lot)}</strong> ({percent(total.compliance)})
              </span>
              <span>
                <strong>{total.references}</strong>{' '}
                {total.references === 1 ? 'referencia' : 'referencias'} ·{' '}
                <strong>{total.people}</strong> {total.people === 1 ? 'persona' : 'personas'} ·{' '}
                <strong>{duration(total.minutes)}</strong>
              </span>
            </div>
          </div>
          {active.key === 'general' && goal?.total > 0 && (
            <GoalCard
              key={`${shift.id}-${goal.total}`}
              goal={goal}
              final={programsChain(process)}
            />
          )}
        </div>
        {active.key === 'general' && <Compliance shift={shift} />}
      </div>

      {board.empty ? (
        <div className="d-flex flex-column align-items-center gap-2 py-5 font-inter text-kanri-muted">
          <LayoutDashboard size={32} />
          Aún no hay trabajos iniciados en este turno.
        </div>
      ) : (
        <>
          <Section title="HORA A HORA">
            <table className="table align-middle mb-0 w-100 dash-table font-inter">
              <Header
                labels={[
                  'HORA',
                  'PUESTO',
                  'REFERENCIA',
                  'TIPO DE PRENDA',
                  'PERSONAS',
                  'LOTE',
                  'TIEMPO TRABAJADO',
                  'TIEMPO PARADAS',
                  'PRODUCIDO',
                  'CUMPLIMIENTO DEL LOTE',
                  ...(hourGoals
                    ? [board.rowGoals ? 'META POR HORA' : 'CUMPLIMIENTO DE LA META POR HORA']
                    : []),
                  efficiencyLabel,
                ]}
              />
              <tbody>
                {board.hourly
                  .filter((hour) => hour.rows.length > 0 || hour.rest)
                  .map((hour) => {
                    const lines = [
                      ...hour.rows.map((row) => ({ from: row.from, row })),
                      ...(hour.rest ? [{ from: hour.rest.from, rest: hour.rest }] : []),
                    ].sort((a, b) => a.from - b.from)
                    const span = lines.length + 1
                    const hourCell = (
                      <td
                        rowSpan={span}
                        style={thStyle}
                        className="dash-hour text-center align-middle text-nowrap"
                      >
                        {clock(hour.from)} – {clock(hour.to)}
                      </td>
                    )
                    const goalCell = hourGoals && !board.rowGoals && (
                      <td rowSpan={span} className="text-center align-middle">
                        <HourGoal hour={hour} />
                      </td>
                    )
                    return [
                      ...lines.map(({ row, rest }, index) =>
                        rest ? (
                          <tr key={`${hour.from}-rest`} className="dash-row-rest">
                            {index === 0 && hourCell}
                            <td colSpan={9} className="text-center text-nowrap">
                              <Coffee size={14} className="me-1" />
                              DESCANSO · {clock(rest.from)} – {clock(rest.to)} ·{' '}
                              {duration((rest.to - rest.from) / 60000)}
                            </td>
                            {index === 0 && goalCell}
                            {board.rowGoals && <td />}
                            <td />
                          </tr>
                        ) : (
                          <tr
                            key={`${hour.from}-${row.record.id}`}
                            className={[
                              moment >= hour.from && moment < hour.to ? 'dash-row-current' : '',
                              row.tone !== null ? `dash-split dash-split-${row.tone}` : '',
                              row.tone !== null && hovered === row.record.id
                                ? 'dash-split-hover'
                                : '',
                            ]
                              .filter(Boolean)
                              .join(' ')}
                            onMouseEnter={
                              row.tone !== null ? () => setHovered(row.record.id) : undefined
                            }
                            onMouseLeave={row.tone !== null ? () => setHovered(null) : undefined}
                          >
                            {index === 0 && hourCell}
                            <td className="text-center">{row.record.workstation}</td>
                            <td className="text-center">
                              <span className="d-inline-flex align-items-center gap-1 text-nowrap">
                                {row.record.reference}
                                {row.tone !== null && (
                                  <AppTooltip
                                    content={`${clock(row.record.start)} → ${clock(row.record.end)} · ${duration(row.record.clock)} · ${row.parts} horas`}
                                    placement="top"
                                  >
                                    <span className={`dash-split-chip dash-split-chip-${row.tone}`}>
                                      <Layers size={11} />
                                      {row.part}/{row.parts}
                                    </span>
                                  </AppTooltip>
                                )}
                              </span>
                            </td>
                            <td className="text-center">{row.record.garment}</td>
                            <td className="text-center">{row.record.people}</td>
                            <td className="text-center">{formatNumber(row.record.lot)}</td>
                            <td className="text-center text-nowrap">
                              {clock(row.from)} – {clock(row.to)}
                              <span className="d-block text-kanri-muted fs-2xs">
                                {duration(row.clock)}
                              </span>
                            </td>
                            <td className="text-center text-nowrap">
                              {row.stops.length
                                ? duration(row.stops.reduce((acc, stop) => acc + stop.minutes, 0))
                                : '—'}
                            </td>
                            <td className="text-center fw-bold">
                              {formatNumber(Math.round(row.units))}
                            </td>
                            <td className="text-center">{percent(row.compliance)}</td>
                            {index === 0 && goalCell}
                            {board.rowGoals && (
                              <td className="text-center align-middle">
                                <HourGoal hour={row} units />
                              </td>
                            )}
                            <td className="text-center">
                              <Efficiency
                                value={row.efficiency}
                                inProgress={row.record.inProgress}
                              />
                            </td>
                          </tr>
                        ),
                      ),
                      <tr key={`${hour.from}-total`} className="dash-row-subtotal">
                        <td colSpan={3} style={thStyle} className="text-center align-middle">
                          TOTAL DE LA HORA
                        </td>
                        <td className="text-center fw-semibold">{hour.people}</td>
                        <td colSpan={2} />
                        <td className="text-center text-nowrap">
                          {hour.stopMinutes > 0 ? duration(hour.stopMinutes) : '—'}
                        </td>
                        <td className="text-center fw-bold">
                          {formatNumber(Math.round(hour.units))}
                        </td>
                        <td />
                        {board.rowGoals && (
                          <td className="text-center align-middle">
                            <HourGoal hour={hour} units />
                          </td>
                        )}
                        <td className="text-center">
                          <Efficiency value={hour.efficiency} />
                        </td>
                      </tr>,
                    ]
                  })}
                {board.rowGoals &&
                  [
                    ...board.workstations.map((row) => ({
                      ...row,
                      label: `TOTAL ${row.workstation}`,
                    })),
                    { ...board.goalTotal, label: 'TOTAL DEL TURNO' },
                  ].map((row) => (
                    <tr key={row.label} className="dash-row-subtotal">
                      <td colSpan={4} style={thStyle} className="text-center align-middle">
                        {row.label}
                      </td>
                      <td className="text-center fw-semibold">{row.people}</td>
                      <td colSpan={2} />
                      <td className="text-center text-nowrap">
                        {row.stopMinutes > 0 ? duration(row.stopMinutes) : '—'}
                      </td>
                      <td className="text-center fw-bold">{formatNumber(Math.round(row.units))}</td>
                      <td />
                      <td className="text-center align-middle">
                        <HourGoal hour={row} />
                      </td>
                      <td className="text-center">
                        <Efficiency value={row.efficiency} />
                      </td>
                    </tr>
                  ))}
              </tbody>
            </table>
          </Section>

          <Section title="POR REFERENCIA">
            <table className="table align-middle mb-0 w-100 dash-table font-inter">
              <Header
                labels={[
                  'REFERENCIA',
                  'TIPO DE PRENDA',
                  'PUESTOS',
                  'PERSONAS',
                  'LOTE',
                  'INICIO',
                  'FIN',
                  'TIEMPO TRABAJADO',
                  'PRODUCIDO',
                  'CUMPLIMIENTO DEL LOTE',
                  efficiencyLabel,
                ]}
              />
              <tbody>
                {board.references.map((row) => (
                  <tr key={row.reference}>
                    <td className="text-center">{row.reference}</td>
                    <td className="text-center">{row.garment}</td>
                    <td className="text-center">{row.workstations.join(', ')}</td>
                    <td className="text-center">{row.people}</td>
                    <td className="text-center">{formatNumber(row.lot)}</td>
                    <td className="text-center text-nowrap">{clock(row.start)}</td>
                    <td className="text-center text-nowrap">
                      {row.end ? clock(row.end) : <span className="text-success">En curso</span>}
                    </td>
                    <td className="text-center text-nowrap">{duration(row.minutes)}</td>
                    <td className="text-center fw-bold">{formatNumber(row.produced)}</td>
                    <td className="text-center">{percent(row.compliance)}</td>
                    <td className="text-center">
                      <Efficiency value={row.efficiency} inProgress={row.inProgress} />
                    </td>
                  </tr>
                ))}
                <tr className="dash-row-subtotal">
                  <td colSpan={3} style={thStyle} className="text-center align-middle">
                    TOTAL DEL TURNO
                  </td>
                  <td className="text-center fw-bold">{total.people}</td>
                  <td className="text-center fw-bold">{formatNumber(total.lot)}</td>
                  <td colSpan={2} />
                  <td className="text-center fw-bold text-nowrap">
                    {formatNumber(Math.round(total.minutes))} min
                  </td>
                  <td className="text-center fw-bold">{formatNumber(total.produced)}</td>
                  <td className="text-center fw-bold">{percent(total.compliance)}</td>
                  <td className="text-center">
                    <Efficiency value={total.efficiency} inProgress={total.inProgress} />
                  </td>
                </tr>
              </tbody>
            </table>
          </Section>

          <Section title="POR TIPO DE PRENDA">
            <table className="table align-middle mb-0 w-100 dash-table font-inter">
              <Header
                labels={[
                  'TIPO DE PRENDA',
                  'REFERENCIAS',
                  'PERSONAS',
                  'LOTE',
                  'PRODUCIDO',
                  'CUMPLIMIENTO DEL LOTE',
                  'TIEMPO TRABAJADO',
                  efficiencyLabel,
                ]}
              />
              <tbody>
                {board.garments.map((row) => (
                  <tr key={row.garment}>
                    <td className="text-center">{row.garment}</td>
                    <td className="text-center">{row.references}</td>
                    <td className="text-center">{row.people}</td>
                    <td className="text-center">{formatNumber(row.lot)}</td>
                    <td className="text-center fw-bold">{formatNumber(row.produced)}</td>
                    <td className="text-center">{percent(row.compliance)}</td>
                    <td className="text-center text-nowrap">{duration(row.minutes)}</td>
                    <td className="text-center">
                      <Efficiency value={row.efficiency} inProgress={row.inProgress} />
                    </td>
                  </tr>
                ))}
                <tr className="dash-row-subtotal">
                  <td style={thStyle} className="text-center align-middle">
                    TOTAL
                  </td>
                  <td className="text-center fw-bold">{total.references}</td>
                  <td className="text-center fw-bold">{total.people}</td>
                  <td className="text-center fw-bold">{formatNumber(total.lot)}</td>
                  <td className="text-center fw-bold">{formatNumber(total.produced)}</td>
                  <td className="text-center fw-bold">{percent(total.compliance)}</td>
                  <td className="text-center fw-bold text-nowrap">{duration(total.minutes)}</td>
                  <td className="text-center">
                    <Efficiency value={total.efficiency} inProgress={total.inProgress} />
                  </td>
                </tr>
              </tbody>
            </table>
          </Section>
        </>
      )}
    </div>
  )
}

export default ShiftDashboard
