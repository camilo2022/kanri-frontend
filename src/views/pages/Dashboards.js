import { useState, useEffect } from 'react'
import { CCard, CButton, CFormInput, CSpinner } from '@coreui/react'
import { IoMdArrowDropright } from 'react-icons/io'
import { LayoutDashboard } from 'lucide-react'
import Select from 'react-select'
import { selectStyles } from '@/components/StyleManagementCollection'
import ShiftDashboard from '@/components/ShiftDashboard'
import ProductivityService from '../../services/productivity.service'
import ProcessesService from '../../services/processes.service'
import noOptions from '@/utils/noOptions'

const today = () => {
  const now = new Date()
  const pad = (value) => String(value).padStart(2, '0')
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`
}

const clock = (time) => {
  const [hours, minutes] = String(time).split(':')
  return `${hours % 12 || 12}:${minutes} ${hours >= 12 ? 'PM' : 'AM'}`
}

const Dashboards = () => {
  const [processes, setProcesses] = useState([])
  const [selected, setSelected] = useState(null)
  const [process, setProcess] = useState(null)
  const [date, setDate] = useState(today)
  const [shifts, setShifts] = useState(null)
  const [shiftId, setShiftId] = useState(null)
  const [board, setBoard] = useState({ data: null, updatedAt: null, loading: false })
  const [error, setError] = useState(null)

  useEffect(() => {
    ProcessesService.all({ in_production_order: true })
      .then((response) =>
        setProcesses(
          (response.data.processes ?? []).map((item) => ({ label: item.name, value: item.id })),
        ),
      )
      .catch(() => setError('No se pudieron cargar los procesos.'))
  }, [])

  useEffect(() => {
    if (!selected) return
    let active = true
    Promise.all([
      ProcessesService.find(selected.value),
      ProductivityService.all({
        model_type: 'App\\Models\\Process',
        model_id: selected.value,
        date,
        column: 'start_time',
        dir: 'asc',
      }),
    ])
      .then(([found, list]) => {
        if (!active) return
        const rows = (list.data.productivities ?? []).filter((row) => !row.deleted_at)
        setProcess(found.data.process)
        setShifts(rows)
        setShiftId((current) =>
          rows.some((row) => row.id === current)
            ? current
            : ((rows.find((row) => row.status === 'En curso') ?? rows[0])?.id ?? null),
        )
        setError(null)
      })
      .catch(() => active && setError('No se pudieron cargar los turnos.'))
    return () => {
      active = false
    }
  }, [selected, date])

  useEffect(() => {
    if (!shiftId) return
    let active = true
    const load = () =>
      ProductivityService.find(shiftId)
        .then((response) => {
          if (active) {
            setBoard({ data: response.data.productivity, updatedAt: Date.now(), loading: false })
          }
        })
        .catch(() => active && setError('No se pudo cargar el tablero del turno.'))
    load()
    const shift = (shifts ?? []).find((row) => row.id === shiftId)
    const timer = shift?.status === 'En curso' ? setInterval(load, 60000) : null
    return () => {
      active = false
      if (timer) clearInterval(timer)
    }
  }, [shiftId, shifts])

  const current = board.data?.id === shiftId ? board.data : null

  return (
    <CCard className="mb-4 p-4 shadow-sm border-0 animate-fade-in">
      <div className="d-flex mb-4">
        <IoMdArrowDropright style={{ color: '#C21111' }} size={32} />
        <div className="d-flex flex-column">
          <span
            className="fw-bold font-montserrat"
            style={{ fontSize: '1.2rem', color: '#0F172A', lineHeight: '1.1' }}
          >
            Tableros
          </span>
          <span
            className="font-inter"
            style={{ color: '#64748B', fontSize: '.80rem', fontWeight: 400, marginTop: '2px' }}
          >
            Lo que se trabajó hora a hora en cada puesto: unidades, metas, eficiencia y referencias.
          </span>
        </div>
      </div>

      <div className="row g-3 mb-3">
        <div className="col-12 col-md-8">
          <Select
            noOptionsMessage={noOptions('procesos')}
            options={processes}
            value={selected}
            onChange={(option) => {
              setSelected(option)
              setShifts(null)
              setShiftId(null)
            }}
            placeholder="Seleccionar proceso..."
            isSearchable
            styles={selectStyles}
          />
        </div>
        <div className="col-12 col-md-4">
          <CFormInput
            type="date"
            value={date}
            onChange={(e) => {
              setDate(e.target.value || today())
              setShiftId(null)
            }}
            className="font-inter"
          />
        </div>
      </div>

      {error && <div className="alert alert-danger font-inter fs-sm">{error}</div>}

      {!selected ? (
        <div
          className="d-flex flex-column align-items-center text-center p-4"
          style={{ color: '#94A3B8' }}
        >
          <LayoutDashboard size={60} strokeWidth={1.5} />
          <div className="mt-3 fw-semibold fs-5">Ningún proceso seleccionado</div>
          <div className="mt-2">Elige un proceso y una fecha para ver su tablero</div>
        </div>
      ) : shifts === null ? (
        <div className="d-flex align-items-center justify-content-center gap-2 py-4 font-inter fs-sm fw-semibold text-kanri-muted">
          <CSpinner size="sm" className="text-kanri-navy" /> Consultando los turnos...
        </div>
      ) : shifts.length === 0 ? (
        <div className="d-flex flex-column align-items-center text-center p-4 font-inter text-kanri-muted">
          <LayoutDashboard size={40} strokeWidth={1.5} />
          <div className="mt-2">No hay turnos de {selected.label} en esta fecha.</div>
        </div>
      ) : (
        <>
          {shifts.length > 1 && (
            <div className="d-flex flex-wrap gap-2 mb-3">
              {shifts.map((row) => (
                <CButton
                  key={row.id}
                  size="sm"
                  color="secondary"
                  variant={row.id === shiftId ? undefined : 'outline'}
                  className="font-inter fw-semibold"
                  onClick={() => setShiftId(row.id)}
                >
                  {clock(row.start_time)} a {clock(row.end_time)}
                </CButton>
              ))}
            </div>
          )}
          {current ? (
            <ShiftDashboard shift={current} process={process} updatedAt={board.updatedAt} />
          ) : (
            <div className="d-flex align-items-center justify-content-center gap-2 py-4 font-inter fs-sm fw-semibold text-kanri-muted">
              <CSpinner size="sm" className="text-kanri-navy" /> Armando el tablero del turno...
            </div>
          )}
        </>
      )}
    </CCard>
  )
}

export default Dashboards
