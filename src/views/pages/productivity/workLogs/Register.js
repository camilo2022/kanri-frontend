import { useEffect, useState } from 'react'
import {
  CButton,
  CCard,
  CCol,
  CRow,
  CSpinner,
  CTable,
  CTableBody,
  CTableDataCell,
  CTableHead,
  CTableHeaderCell,
  CTableRow,
} from '@coreui/react'
import {
  AlertTriangle,
  BadgeCheck,
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Clock,
  Factory,
  Package,
  PauseCircle,
  Play,
  PlayCircle,
  RefreshCcw,
  Ruler,
  ScanLine,
  Timer,
  X,
  ArrowLeftCircle,
} from 'lucide-react'
import { IoMdArrowDropright } from 'react-icons/io'
import QrScanner from '@/components/QrScanner'
import { Toast } from '@/components/Toast'
import { thStyle } from '@/components/StyleManagementCollection'
import no_data from '@/assets/images/no-data.png'
import ModalStop from './ModalStop'
import ModalFinish from './ModalFinish'

const UUID = '[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}'

// Los dos PDF impresos de una orden de producción llevan en su QR el uuid de esa orden:
// - PDF de la orden:         …/technical_sheets/production_orders/pdf/<uuid>?signature=…
// - PDF de la ficha técnica: …/technical_sheets/pdf/<uuid>?signature=…  (descargada desde la orden)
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

// "2026-10-24 07:00:00" → fecha local
const toDate = (value) => (value ? new Date(String(value).replace(' ', 'T')) : null)

// Hora de una fecha y hora completas: "2026-10-24 07:00:00" → "7:00 AM"
const formatDateTime = (value) => (value ? formatTime(String(value).slice(11, 16)) : '—')

// Cronómetro: segundos → "01:25:07"
const formatClock = (seconds) => {
  const value = Math.max(Math.floor(seconds), 0)
  return [Math.floor(value / 3600), Math.floor((value % 3600) / 60), value % 60]
    .map((part) => String(part).padStart(2, '0'))
    .join(':')
}

// Minutos → "1 h 15 min" / "45 min"
const formatMinutes = (minutes) => {
  const value = Math.round(Number(minutes) || 0)
  if (value < 60) return `${value} min`
  return `${Math.floor(value / 60)} h${value % 60 ? ` ${value % 60} min` : ''}`
}

const formatNumber = (value) => Number(value ?? 0).toLocaleString('es-CO')

// "Sábado" y "24 de octubre" por separado, para mostrar el día grande
const dateParts = (date) => {
  if (!date) return { weekday: '', day: '' }
  const value = new Date(`${date}T00:00:00`)
  const weekday = value.toLocaleDateString('es-CO', { weekday: 'long' })
  return {
    weekday: weekday.charAt(0).toUpperCase() + weekday.slice(1),
    day: value.toLocaleDateString('es-CO', { day: 'numeric', month: 'long' }),
  }
}

// Avance del turno según la hora actual: porcentaje transcurrido y cuánto falta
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

// Datos de la referencia en dos grupos (izquierda y derecha de la tabla)
const referenceRows = (scanned) => ({
  left: [
    ['LOTE', scanned?.production_order?.lot],
    ['CONSECUTIVO', scanned?.production_order?.code],
    ['MARCA', scanned?.reference?.trademark],
    ['GRUPO', scanned?.reference?.group],
  ],
  right: [
    ['COLECCIÓN', scanned?.reference?.collection],
    ['CATEGORÍA', scanned?.reference?.category],
    ['SUBCATEGORÍA', scanned?.reference?.subcategory],
    ['SUBGRUPO', scanned?.reference?.subgroup],
  ],
})

// Por qué se eligió la regla, en una frase
const ruleReason = (rule) => {
  const masters = (rule?.criteria ?? []).filter((criterion) => criterion.points !== null)
  if (!masters.length) {
    return 'Es la regla general del proceso: no hay otra más específica para esta referencia.'
  }
  const labels = masters.map((criterion) => criterion.label.toLowerCase())
  const list =
    labels.length > 1 ? `${labels.slice(0, -1).join(', ')} y ${labels.at(-1)}` : labels[0]
  return `Es la más específica para esta referencia: coincide en ${list} y suma ${rule.points} puntos.`
}

// Paradas del trabajo en curso: las programadas del turno y las no programadas registradas, por hora de inicio
const workStops = (shift, work) =>
  [
    ...(shift?.stops ?? []).map((stop) => ({ ...stop, type: 'programmed' })),
    ...(work?.stops ?? []).map((stop) => ({ ...stop, type: 'unprogrammed' })),
  ].sort((a, b) => String(a.start).localeCompare(String(b.start)))

const errorMessage = (error, fallback) =>
  Object.values(error?.errors ?? {})?.[0]?.[0] || error?.message || fallback

/**
 * Registrar trabajo en un puesto. Solo se abre desde el QR del puesto (uuid): el puesto y el turno abierto
 * vienen resueltos y no se pueden cambiar.
 *
 * 1. El operario escanea la ficha técnica con la cámara y ve la referencia, el lote y la regla estándar.
 * 2. "Iniciar trabajo": empieza el trabajo (a la hora de inicio del turno si es el primero del puesto, o donde
 *    terminó el anterior) y se muestra con su cronómetro.
 * 3. Durante el trabajo registra paradas no programadas ("Registrar parada" → "Terminar parada"); las
 *    programadas vienen del turno y se descuentan solas.
 * 4. "Finalizar trabajo": digita las unidades por destino y talla y ve su eficiencia. El ingreso queda pendiente
 *    de aprobación en Movimientos.
 *
 * Si se vuelve a escanear el QR del puesto con un trabajo en curso, la pantalla sigue donde iba.
 */
const Register = ({ token, workstation, reference, start, startStop, endStop, finish, onExit }) => {
  const [station, setStation] = useState(null)
  const [loading, setLoading] = useState(true)
  const [stationError, setStationError] = useState(null)

  const [scanning, setScanning] = useState(false)
  const [cameraError, setCameraError] = useState(null)
  const [loadingReference, setLoadingReference] = useState(false)
  const [referenceError, setReferenceError] = useState(null)
  const [scanned, setScanned] = useState(null)

  // Trabajo en curso (respuesta de la API) y resultado del último trabajo finalizado
  const [work, setWork] = useState(null)
  const [result, setResult] = useState(null)
  const [busy, setBusy] = useState(false)
  const [stopModal, setStopModal] = useState(false)
  const [finishModal, setFinishModal] = useState(false)
  const [finishError, setFinishError] = useState(null)

  // Hora actual: cada segundo con un trabajo en curso (cronómetro); si no, cada minuto (avance del turno)
  const [now, setNow] = useState(() => new Date())
  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), work ? 1000 : 60000)
    return () => clearInterval(timer)
  }, [work])

  useEffect(() => {
    if (!token) {
      setLoading(false)
      return
    }
    const load = async () => {
      try {
        setLoading(true)
        const response = await workstation(token)
        setStation(response.data)
        setWork(response.data?.work ?? null)
      } catch (error) {
        setStationError(errorMessage(error, 'No se pudo abrir el puesto de trabajo.'))
      } finally {
        setLoading(false)
      }
    }
    load()
  }, [token])

  const handleScan = async (text) => {
    setScanning(false)
    setReferenceError(null)
    const { uuid, error } = productionOrderUuid(text)
    if (error) {
      setReferenceError(error)
      return
    }
    try {
      setLoadingReference(true)
      const response = await reference(token, uuid)
      setScanned(response.data)
    } catch (err) {
      setScanned(null)
      setReferenceError(errorMessage(err, 'No se pudo leer la ficha técnica.'))
    } finally {
      setLoadingReference(false)
    }
  }

  const startScan = () => {
    setCameraError(null)
    setReferenceError(null)
    setResult(null)
    setScanning(true)
  }

  // Ejecuta una acción del trabajo (iniciar, paradas) y deja en pantalla el trabajo que devuelve la API
  const runAction = async (action, success) => {
    try {
      setBusy(true)
      const response = await action()
      setWork(response.data)
      setNow(new Date())
      Toast.fire({ icon: 'success', title: success })
      return true
    } catch (error) {
      Toast.fire({ icon: 'error', title: errorMessage(error, 'No se pudo completar la acción.') })
      return false
    } finally {
      setBusy(false)
    }
  }

  const handleStart = () =>
    runAction(() => start(token, scanned.production_order.uuid), 'Trabajo iniciado')

  const handleStop = async (stopId) => {
    if (await runAction(() => startStop(token, stopId), 'Parada registrada')) {
      setStopModal(false)
    }
  }

  const handleEndStop = () => runAction(() => endStop(token), 'Parada terminada')

  // Antes de abrir Finalizar se pide el trabajo al servidor: trae el resumen calculado en este momento (hora de
  // fin, duración y paradas) y la curva actual
  const openFinish = async () => {
    try {
      setBusy(true)
      const response = await workstation(token)
      setStation(response.data)
      setWork(response.data?.work ?? null)
      if (!response.data?.work) {
        Toast.fire({ icon: 'info', title: 'Este puesto ya no tiene un trabajo en curso.' })
        return
      }
      setFinishError(null)
      setFinishModal(true)
    } catch (error) {
      Toast.fire({ icon: 'error', title: errorMessage(error, 'No se pudo cargar el trabajo.') })
    } finally {
      setBusy(false)
    }
  }

  const handleFinish = async (quantities) => {
    try {
      setBusy(true)
      setFinishError(null)
      const response = await finish(token, quantities)
      setResult({
        ...response.data,
        reference: [work?.reference?.code, work?.production_order?.lot].filter(Boolean).join('-'),
      })
      setWork(null)
      setScanned(null)
      setFinishModal(false)
      Toast.fire({ icon: 'success', title: 'Trabajo finalizado' })
    } catch (error) {
      setFinishError(errorMessage(error, 'No se pudo finalizar el trabajo.'))
    } finally {
      setBusy(false)
    }
  }

  // Lo que se muestra en Referencia y Regla: el trabajo en curso o la ficha recién escaneada
  const current = work ?? scanned
  const rule = current?.rule
  const canStart = !!station && !!scanned && !!rule && !busy

  const header = (
    <div className="d-flex align-items-center mb-3 mb-md-4">
      <IoMdArrowDropright className="text-kanri-red" size={32} />
      <div className="d-flex flex-column">
        <span className="fw-bold fs-5 font-montserrat">Registrar Trabajo</span>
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
          <CButton
            size="sm"
            className="font-inter fw-semibold px-3 text-white d-flex align-items-center gap-2 bg-kanri-navy border-0"
            onClick={onExit}
          >
            <ArrowLeft size={14} />
            Volver a Productividad
          </CButton>
        </div>
      </CCard>
    )
  }

  const { workstation: ws, shift } = station
  // "CONFECCION › EMBONADO › PARCHE" sin el nombre del puesto: "CONFECCION › EMBONADO"
  const parentPath = ws.path?.split(' › ').slice(0, -1).join(' › ')
  const progress = shiftProgress(shift, now)

  // Trabajo en curso: tiempo transcurrido, parada abierta y parada programada en este momento
  const elapsed = work ? (now - toDate(work.start)) / 1000 : 0
  const openStop = work?.open_stop
  const programmedNow = work
    ? (shift.stops ?? []).find((stop) => now >= toDate(stop.start) && now < toDate(stop.end))
    : null
  const stops = work ? workStops(shift, work) : []

  return (
    <CCard className="mb-4 p-3 p-md-4 shadow-sm border-0 animate-fade-in">
      {header}

      {/* Puesto y turno */}
      <div className="ws-hero mb-2">
        <div className="d-flex flex-column flex-xl-row justify-content-between align-items-xl-center gap-3">
          <div className="d-flex align-items-center gap-3">
            <div className="ws-hero-icon">
              <Factory size={24} />
            </div>
            <div className="d-flex flex-column">
              <span className="ws-hero-label">PROCESO ACTUAL</span>
              {/* La cadena solo cuando el puesto es un subproceso u operación (en un proceso repetiría el nombre) */}
              {ws.type !== 'process' && parentPath && (
                <span className="ws-hero-path">{parentPath}</span>
              )}
              <span className="ws-hero-name">{ws.name}</span>
            </div>
          </div>
          <div className="ws-hero-cards">
            {/* Turno disponible: fecha */}
            <div className="ws-shift ws-shift-card font-inter">
              <span className="ws-shift-badge">
                <span className="ws-shift-dot" />
                Turno disponible
              </span>
              <span className="ws-shift-day">{dateParts(shift.date).day}</span>
              <span className="fs-xs ws-shift-date">{dateParts(shift.date).weekday}</span>
            </div>
            {/* Horario y avance del turno */}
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

      {/* Resultado del trabajo que se acaba de finalizar */}
      {result && (
        <div className="position-relative p-3 p-md-4 border rounded-3 border-kanri mt-4">
          <div className="position-absolute bg-white px-2 py-1 d-flex align-items-center gap-2 fw-bold font-montserrat section-legend-pos-lg fs-xs tracking-wide text-kanri-accent">
            <CheckCircle2 size={14} /> TRABAJO TERMINADO
          </div>
          <div className="font-inter pt-2 d-flex flex-column gap-3">
            <div className="ws-result">
              <div className="ws-result-efficiency">
                <span className="ws-rule-stat-value">
                  {result.efficiency === null
                    ? '—'
                    : `${Number(result.efficiency).toLocaleString('es-CO')}`}
                  <small>%</small>
                </span>
                <span className="ws-data-label">Eficiencia</span>
              </div>
              <div className="ws-rule-stats ws-result-stats">
                <div className="ws-rule-stat">
                  <span className="ws-result-value">{formatNumber(result.units)}</span>
                  <span className="ws-data-label">Unidades</span>
                </div>
                <div className="ws-rule-stat">
                  <span className="ws-result-value">{formatMinutes(result.duration_minutes)}</span>
                  <span className="ws-data-label">
                    {formatDateTime(result.start)} a {formatDateTime(result.end)}
                  </span>
                </div>
                <div className="ws-rule-stat">
                  <span className="ws-result-value">{formatMinutes(result.stop_minutes)}</span>
                  <span className="ws-data-label">En paradas</span>
                </div>
                <div className="ws-rule-stat">
                  <span className="ws-result-value">{formatNumber(result.people)}</span>
                  <span className="ws-data-label">
                    {Number(result.people) === 1 ? 'Persona' : 'Personas'}
                  </span>
                </div>
              </div>
            </div>
            <div className="ws-rule-summary">
              <BadgeCheck size={18} className="text-success flex-shrink-0 mt-1" />
              <div className="d-flex flex-column gap-1 fs-xs text-kanri-muted">
                <span className="fw-semibold text-kanri-strong fs-sm">
                  Referencia {result.reference ?? ''}: quedó pendiente de aprobación en Movimientos.
                </span>
                <span>
                  Tiempo estándar {formatNumber(result.standard_minutes)} min-persona ÷ tiempo
                  trabajado {formatNumber(result.worked_minutes)} min-persona (
                  {formatNumber(result.available_minutes)} disponibles −{' '}
                  {formatNumber(result.dead_minutes)} en paradas).
                </span>
              </div>
            </div>
          </div>
        </div>
      )}

      <CRow className="gx-4 gy-4 mt-1">
        {/* Referencia */}
        <CCol xs={12} lg={7}>
          <div className="position-relative h-100 p-3 p-md-4 border rounded-3 border-kanri">
            <div className="position-absolute bg-white px-2 py-1 d-flex align-items-center gap-2 fw-bold font-montserrat section-legend-pos-lg fs-xs tracking-wide text-kanri-accent">
              <Package size={14} /> REFERENCIA
            </div>
            {scanning ? (
              <div className="d-flex flex-column align-items-center gap-3 pt-2">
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
              <div className="font-inter pt-2">
                <div className="d-flex flex-wrap justify-content-between align-items-start gap-2 mb-3">
                  <div>
                    <span className="ws-data-label">Referencia</span>
                    <div className="ws-reference-code">{current.reference?.code ?? '—'}</div>
                  </div>
                  {/* Con un trabajo en curso la referencia no se cambia: se finaliza el trabajo */}
                  {!work && (
                    <CButton
                      size="sm"
                      color="secondary"
                      variant="outline"
                      className="d-flex align-items-center gap-1 font-inter fs-xs"
                      onClick={startScan}
                    >
                      <RefreshCcw size={13} />
                      Cambiar referencia
                    </CButton>
                  )}
                </div>
                {/* Computador y tablet: la tabla dividida en dos para que no crezca hacia abajo */}
                <div className="d-none d-md-block">
                  <CTable align="middle" className="small border mb-0">
                    <CTableBody>
                      {referenceRows(current).left.map(([label, value], index) => {
                        const [rightLabel, rightValue] = referenceRows(current).right[index] ?? []
                        return (
                          <CTableRow key={label}>
                            <CTableHeaderCell
                              className="table-light font-poppins fw-semibold"
                              style={{ ...thStyle }}
                            >
                              {label}
                            </CTableHeaderCell>
                            <CTableDataCell className="table-cell">{value ?? '—'}</CTableDataCell>
                            <CTableHeaderCell
                              className="table-light font-poppins fw-semibold"
                              style={{ ...thStyle, borderLeft: '1px solid var(--kanri-gray-200)' }}
                            >
                              {rightLabel}
                            </CTableHeaderCell>
                            <CTableDataCell className="table-cell">
                              {rightLabel ? (rightValue ?? '—') : ''}
                            </CTableDataCell>
                          </CTableRow>
                        )
                      })}
                    </CTableBody>
                  </CTable>
                </div>
                {/* Celular: una sola columna */}
                <div className="d-md-none">
                  <CTable align="middle" className="small border mb-0">
                    <CTableBody>
                      {[...referenceRows(current).left, ...referenceRows(current).right].map(
                        ([label, value]) => (
                          <CTableRow key={label}>
                            <CTableHeaderCell
                              className="table-light font-poppins fw-semibold w-35"
                              style={{ ...thStyle }}
                            >
                              {label}
                            </CTableHeaderCell>
                            <CTableDataCell className="table-cell">{value ?? '—'}</CTableDataCell>
                          </CTableRow>
                        ),
                      )}
                    </CTableBody>
                  </CTable>
                </div>
              </div>
            ) : (
              <button type="button" className="ws-scan-zone mt-2" onClick={startScan}>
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
          </div>
        </CCol>

        {/* Regla estándar */}
        <CCol xs={12} lg={5}>
          <div className="position-relative h-100 p-3 p-md-4 border rounded-3 border-kanri">
            <div className="position-absolute bg-white px-2 py-1 d-flex align-items-center gap-2 fw-bold font-montserrat section-legend-pos-lg fs-xs tracking-wide text-kanri-accent">
              <Ruler size={14} /> REGLA ESTÁNDAR
            </div>
            <div className="font-inter pt-2">
              {!current ? (
                <div className="d-flex flex-column align-items-center justify-content-center text-center text-kanri-muted fs-sm py-4 h-100">
                  <img src={no_data} alt="" className="img-fluid empty-state-img mb-2" />
                  Escanea la referencia para ver la regla estándar que aplica.
                </div>
              ) : !rule ? (
                <div className="ws-alert fs-sm">
                  <AlertTriangle size={16} className="flex-shrink-0" />
                  <span>
                    No hay una regla estándar para esta referencia en este puesto. Pide que la
                    configuren antes de iniciar.
                  </span>
                </div>
              ) : (
                <div className="d-flex flex-column gap-3">
                  <div className="ws-rule-stats">
                    <div className="ws-rule-stat">
                      <span className="ws-rule-stat-value">
                        {rule.time}
                        <small>{rule.time_unit === 'min' ? 'min' : 'seg'}</small>
                      </span>
                      <span className="ws-data-label">Tiempo estándar</span>
                    </div>
                    <div className="ws-rule-stat">
                      <span className="ws-rule-stat-value">{rule.people}</span>
                      <span className="ws-data-label">
                        {Number(rule.people) === 1 ? 'Persona' : 'Personas'}
                      </span>
                    </div>
                  </div>

                  <div className="ws-rule-summary">
                    <BadgeCheck size={18} className="text-success flex-shrink-0 mt-1" />
                    <div className="d-flex flex-column gap-1">
                      <span className="fw-semibold text-kanri-strong fs-sm">{rule.name}</span>
                      {rule.points !== null && (
                        <span className="fs-xs text-kanri-muted">{ruleReason(rule)}</span>
                      )}
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>
        </CCol>

        {/* Trabajo en curso */}
        {work && (
          <CCol xs={12}>
            <div className="position-relative p-3 p-md-4 border rounded-3 border-kanri">
              <div className="position-absolute bg-white px-2 py-1 d-flex align-items-center gap-2 fw-bold font-montserrat section-legend-pos-lg fs-xs tracking-wide text-kanri-accent">
                <Timer size={14} /> TRABAJO EN CURSO
              </div>
              <div className="font-inter pt-2 d-flex flex-column gap-3">
                {openStop ? (
                  <div className="ws-stop-banner">
                    <div className="d-flex align-items-center gap-3">
                      <span className="ws-stop-icon">
                        <PauseCircle size={26} />
                      </span>
                      <div className="d-flex flex-column">
                        <span className="ws-data-label">Parada en curso</span>
                        <span className="fw-bold font-montserrat">{openStop.name}</span>
                        <span className="fs-xs">Desde las {formatDateTime(openStop.start)}</span>
                      </div>
                    </div>
                    <div className="d-flex flex-column flex-sm-row align-items-sm-center gap-3">
                      <span className="ws-stop-clock">
                        {formatClock((now - toDate(openStop.start)) / 1000)}
                      </span>
                      <CButton
                        className="font-inter fw-semibold text-white d-flex align-items-center justify-content-center gap-2 bg-kanri-navy border-0 px-3 py-2"
                        disabled={busy}
                        onClick={handleEndStop}
                      >
                        <PlayCircle size={16} />
                        Terminar parada
                      </CButton>
                    </div>
                  </div>
                ) : (
                  programmedNow && (
                    <div className="ws-alert fs-sm">
                      <Clock size={16} className="flex-shrink-0" />
                      <span>
                        Parada programada: <strong>{programmedNow.name}</strong> de{' '}
                        {formatDateTime(programmedNow.start)} a {formatDateTime(programmedNow.end)}.
                        Se descuenta sola.
                      </span>
                    </div>
                  )
                )}

                <div className="ws-rule-stats ws-work-stats">
                  <div className="ws-rule-stat">
                    <span className="ws-result-value">{formatDateTime(work.start)}</span>
                    <span className="ws-data-label">Inicio</span>
                  </div>
                  <div className="ws-rule-stat">
                    <span className="ws-result-value ws-work-clock">{formatClock(elapsed)}</span>
                    <span className="ws-data-label">Tiempo transcurrido</span>
                  </div>
                </div>

                <div>
                  <span className="ws-data-label mb-2">Paradas</span>
                  {stops.length ? (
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
                            <CTableRow key={`${stop.type}-${stop.stop_id}-${index}`}>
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
                  ) : (
                    <span className="fs-sm text-kanri-muted">
                      Sin paradas. Si algo detiene el trabajo, toca «Registrar parada».
                    </span>
                  )}
                </div>
              </div>
            </div>
          </CCol>
        )}
      </CRow>

      <div className="d-flex flex-column-reverse flex-md-row justify-content-between align-items-stretch align-items-md-center gap-2 mt-4">
        <CButton
          className="d-flex align-items-center gap-2 font-poppins btn-primary-revolve me-2"
          onClick={onExit}
        >
          <ArrowLeftCircle size={16} /> Volver
        </CButton>
        {work ? (
          <div className="d-flex flex-column flex-md-row gap-2">
            <CButton
              color="secondary"
              variant="outline"
              className="font-montserrat fw-bold d-flex align-items-center justify-content-center gap-2 ws-stop-btn"
              disabled={busy || !!openStop}
              onClick={() => setStopModal(true)}
            >
              <PauseCircle size={18} />
              Registrar parada
            </CButton>
            <CButton
              className="ws-start-btn font-montserrat fw-bold text-white d-flex align-items-center justify-content-center gap-2 border-0"
              disabled={busy}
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
        stops={station.unprogrammed_stops ?? []}
        busy={busy}
        onSelect={handleStop}
      />

      {finishModal && (
        <ModalFinish
          visible
          onClose={() => setFinishModal(false)}
          work={work}
          busy={busy}
          error={finishError}
          onConfirm={handleFinish}
        />
      )}
    </CCard>
  )
}

export default Register
