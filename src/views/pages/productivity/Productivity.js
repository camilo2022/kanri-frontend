import { useEffect, useState } from 'react'
import {
  CCard,
  CSpinner,
  CButton,
  CModal,
  CModalTitle,
  CModalBody,
  CModalFooter,
  CFormInput,
  CFormFeedback,
  CFormSelect,
  CPagination,
  CPaginationItem,
} from '@coreui/react'
import {
  FolderKanban,
  MousePointerClick,
  ArrowDownUp,
  Factory,
  PlayCircle,
  QrCode,
  Plus,
  Save,
  BadgeAlert,
  FileSpreadsheet,
  BadgeCheck,
  Trash2,
  Pencil,
  RotateCcw,
  Eye,
  ChevronLeft,
  ChevronRight,
  ChevronsLeft,
  ChevronsRight,
  X,
  LayoutDashboard,
  Info,
  CalendarClock,
  CalendarCheck,
  CalendarRange,
  Filter,
} from 'lucide-react'
import AppTooltip from '@/components/AppTooltip'
import CellError from '@/components/CellError'
import QrScanner from '@/components/QrScanner'
import AuditTimelineButton from '@/components/AuditTimelineButton'
import Select from 'react-select'
import { IoMdArrowDropright } from 'react-icons/io'
import ManagementSkeleton from '@/components/ManagementSkeleton'
import TableSkeleton from '@/components/TableSkeleton'
import Swal from 'sweetalert2'
import { Toast } from '@/components/Toast'
import { changedFields } from '@/utils/changedFields'
import { selectStyles } from '@/components/StyleManagementCollection'
import { useSelector, useDispatch } from 'react-redux'
import { thStyle } from '@/components/StyleManagementCollection'
import useScrollTopOnPageChange from '@/hooks/useScrollTopOnPageChange'
import useSortLock from '@/hooks/useSortLock'
import noOptions from '@/utils/noOptions'
import SortArrows from '@/components/SortArrows'
import { hasPermission } from '@/utils/permissions'
import { plural } from '@/utils/plural'
import ModalHeader from '@/components/ModalHeader'

const ProcessSkeleton = () => (
  <div className="animate-fade-in">
    <span className="skeleton rounded-2 d-block" style={{ width: '100%', height: 132 }} />
    <div className="mt-4">
      <span className="skeleton rounded-2 d-block mb-3" style={{ width: '100%', height: 28 }} />
      <div className="d-flex flex-wrap align-items-end justify-content-between gap-2 mb-3">
        <div className="d-flex flex-wrap gap-2">
          {[0, 1].map((item) => (
            <div key={item} className="d-flex flex-column gap-1">
              <span className="skeleton rounded-2" style={{ width: 44, height: 12 }} />
              <span className="skeleton rounded-2" style={{ width: 160, height: 31 }} />
            </div>
          ))}
        </div>
        <span className="skeleton rounded-2" style={{ width: 200, height: 14 }} />
      </div>
      <TableSkeleton />
    </div>
  </div>
)

const ShiftPagination = ({ params, setParams, totalPages, loadedPage, busy }) => {
  const currentPage = params.page
  useScrollTopOnPageChange(params.page, loadedPage)
  let start = Math.max(1, currentPage - 2)
  const end = Math.min(totalPages, start + 4)
  start = Math.max(1, end - 4)
  const pages = Array.from({ length: end - start + 1 }, (_, index) => start + index)
  const go = (page) => {
    if (busy) return
    setParams((prev) => ({ ...prev, page }))
  }

  return (
    <div className="d-flex flex-wrap align-items-center justify-content-between gap-3 mt-3">
      <div className="d-flex align-items-center gap-2 text-muted small font-poppins">
        Ver
        <CFormSelect
          className="per-page-select"
          size="sm"
          value={params.per_page}
          disabled={busy}
          onChange={(e) =>
            setParams((prev) => ({ ...prev, per_page: Number(e.target.value), page: 1 }))
          }
        >
          <option value="10">10</option>
          <option value="50">50</option>
          <option value="100">100</option>
        </CFormSelect>
        turnos por página
      </div>
      <div className="d-flex align-items-center gap-2">
        {busy && <CSpinner size="sm" className="list-footer-spinner" />}
        <CPagination
          size="sm"
          aria-label="Navegación de páginas"
          className={`mb-0 font-poppins ${busy ? 'pagination-locked' : ''}`}
        >
          <CPaginationItem
            aria-label="Primera página"
            disabled={currentPage === 1}
            onClick={() => go(1)}
          >
            <ChevronsLeft size={14} />
          </CPaginationItem>
          <CPaginationItem
            aria-label="Página anterior"
            disabled={currentPage === 1}
            onClick={() => go(currentPage - 1)}
          >
            <ChevronLeft size={14} />
          </CPaginationItem>
          {start > 1 && <CPaginationItem disabled>...</CPaginationItem>}
          {pages.map((page) => (
            <CPaginationItem
              className="cursor-pointer"
              key={page}
              aria-label={`Página ${page}`}
              active={page === currentPage}
              onClick={() => go(page)}
            >
              {page}
            </CPaginationItem>
          ))}
          {end < totalPages && <CPaginationItem disabled>...</CPaginationItem>}
          <CPaginationItem
            aria-label="Página siguiente"
            disabled={currentPage === totalPages}
            onClick={() => go(currentPage + 1)}
          >
            <ChevronRight size={14} />
          </CPaginationItem>
          <CPaginationItem
            aria-label="Última página"
            disabled={currentPage === totalPages}
            onClick={() => go(totalPages)}
          >
            <ChevronsRight size={14} />
          </CPaginationItem>
        </CPagination>
      </div>
    </div>
  )
}

export const Productivity = ({
  data,
  processes,
  process,
  findProcess,
  canWork = false,
  workstations = [],
  running = [],
  onWork,
  all,
  setLoading,
  store,
  find,
  selected,
  setSelected,
  params,
  setParams,
  onChangeView,
  update,
  deleteProductivity,
  restore,
  errors,
  filterErrors = {},
  setErrors,
}) => {
  const dispath = useDispatch()
  const user_active = useSelector((state) => state.user)
  const can = (permission) => hasPermission(user_active, permission)
  const [selectedBrand, setSelectedBrand] = useState(null)
  const [selectedCategory, setSelectedCategory] = useState(null)
  const [collection, setCollection] = useState(null)
  const [loadingProcess, setLoadingProcess] = useState(false)
  const [modalAddProgramation, setModalAddProgramation] = useState(false)
  const [scanning, setScanning] = useState(false)
  const [scanError, setScanError] = useState(null)

  const workstationToken = (text) => {
    try {
      return new URL(text).searchParams.get('qr')
    } catch {
      return null
    }
  }
  const [validated, setValidated] = useState(false)

  const [modified, setModified] = useState({})

  const [shiftForm, setShiftForm] = useState({
    date: '',
    goal_hour: '',
    start_time: '',
    end_time: '',
  })

  // Turno que se está editando (null = crear). En curso solo se puede cambiar la hora de fin
  const [editing, setEditing] = useState(null)

  const onlyEndTime = editing?.status === 'En curso'

  const closeModal = () => {
    setShiftForm({
      date: '',
      goal_hour: '',
      start_time: '',
      end_time: '',
    })
    setEditing(null)
    setValidated(false)
    setErrors({})
    setModalAddProgramation(false)
  }

  const listParams = () => ({
    model_type: 'App\\Models\\Process',
    model_id: process.id,
    page: params.page,
    per_page: params.per_page,
    column: params.column,
    dir: params.dir,
    ...(params.date_from && { date_from: params.date_from }),
    ...(params.date_to && { date_to: params.date_to }),
  })

  const refresh = () => all(listParams())

  const { sorting, startSort, endSort } = useSortLock(params)
  const [fetching, setFetching] = useState(false)
  const filtered = !!(params.date_from || params.date_to)
  const formatFilterDate = (value) => value.split('-').reverse().join('/')
  const pagination = data?.meta?.pagination
  const busy =
    !!pagination &&
    (Number(params.page) !== Number(pagination.current_page) ||
      Number(params.per_page) !== Number(pagination.per_page))
  const locked = sorting || busy

  const handleSort = (column) => {
    if (locked) return
    startSort()
    setParams((prev) => ({
      ...prev,
      page: 1,
      column,
      dir: prev.column === column && prev.dir === 'desc' ? 'asc' : 'desc',
    }))
  }

  const sortIcon = (column) => <SortArrows active={params.column === column} dir={params.dir} />

  const handleShowBoard = (row) => onChangeView({ name: 'board', productivity: row })
  const handleShowScheduled = (row) => onChangeView({ name: 'scheduled', productivity: row })
  const handleShowDetails = (row) => onChangeView({ name: 'records', productivity: row })
  const handleShowSchedule = (row) => onChangeView({ name: 'schedule', productivity: row })
  const handleShowTimeline = (row) => onChangeView({ name: 'timeline', shift: row })

  const handleEdit = async (row) => {
    try {
      const response = await find(row.id)
      const shift = response.data.productivity
      setEditing(shift)
      setShiftForm({
        date: shift.date ?? '',
        goal_hour: shift.settings?.goal_hour ?? '',
        start_time: String(shift.start_time ?? '').slice(0, 5),
        end_time: String(shift.end_time ?? '').slice(0, 5),
      })
      setModalAddProgramation(true)
    } catch (error) {
      Toast.fire({
        icon: 'error',
        title: Object.values(error?.errors ?? {})?.[0]?.[0] || 'No se pudo consultar el turno',
      })
    }
  }

  // Desactivar o activar un turno, con confirmación (mismo estilo que los demás listados)
  const handleToggle = (row) => {
    const active = !row.deleted_at
    Swal.fire({
      title: `<span class="font-montserrat fw-bold swal-title-text">${active ? 'Desactivar' : 'Activar'} Turno</span>`,
      html: `
        <div class="font-inter swal-body-text">
          Estás a punto de ${active ? 'desactivar' : 'activar'} el turno del <strong>${row.date}</strong>
          (${formatTime(row.start_time)} a ${formatTime(row.end_time)}).<br/>
          <div class="mt-2 swal-emphasis">¿Deseas continuar?</div>
        </div>`,
      icon: 'warning',
      iconColor: '#f0dc2b',
      showCancelButton: true,
      buttonsStyling: false,
      customClass: {
        confirmButton: `btn ${active ? 'btn-danger' : 'btn-success'} px-4 py-2 mx-2 shadow-sm fw-bold font-poppins text-white`,
        cancelButton: 'btn btn-light px-4 py-2 mx-2 shadow-sm fw-bold font-poppins',
        popup: 'rounded-4 border-0 shadow-lg',
      },
      confirmButtonText: active ? 'Sí, desactivar' : 'Sí, activar',
      cancelButtonText: 'Cancelar',
      reverseButtons: true,
      backdrop: `rgba(0,0,10,0.4)`,
    }).then(async (result) => {
      if (!result.isConfirmed) {
        Toast.fire({ icon: 'info', title: 'Acción cancelada' })
        return
      }
      try {
        await (active ? deleteProductivity(row.id) : restore(row.id))
        refresh()
        Toast.fire({
          icon: 'success',
          title: active ? 'Turno desactivado con éxito' : 'Turno activado con éxito',
        })
      } catch (error) {
        Toast.fire({
          icon: 'error',
          title:
            Object.values(error?.errors ?? {})?.[0]?.[0] ||
            error?.message ||
            'No se pudo completar la acción',
        })
      }
    })
  }

  const handleSubmit = async (event) => {
    event.preventDefault()
    Swal.fire({
      title: editing ? 'Actualizar Turno' : 'Guardar Turno',
      html: `<div style="font-size:14px">
               Se guardará la informacion del turno en el sistema.<br/>
               <strong>¿Deseas continuar?</strong>
             </div>`,
      icon: 'question',
      showCancelButton: true,
      confirmButtonColor: '#3085d6',
      cancelButtonColor: '#d33',
      confirmButtonText: 'Sí, guardar',
      cancelButtonText: 'Cancelar',
    }).then(async (result) => {
      if (!result.isConfirmed) {
        Toast.fire({ icon: 'info', title: 'Acción cancelada' })
        return
      }
      try {
        const shift = {
          date: shiftForm.date,
          start_time: shiftForm.start_time,
          end_time: shiftForm.end_time,
          settings: {
            goal_hour: shiftForm.goal_hour || null,
          },
        }
        const response = editing
          ? await update(editing.id, changedFields(shift, editing))
          : await store({ ...shift, model_type: 'App\\Models\\Process', model_id: process.id })
        Toast.fire({ icon: 'success', title: response.message })
        closeModal()
        refresh()
      } catch (error) {
        if (error?.errors?.fields) {
          Toast.fire({ icon: 'info', title: error.errors.fields[0] })
          return
        }
        console.error(error)
        setValidated(true)
        Toast.fire({ icon: 'error', title: error?.message || 'No se pudo guardar el turno' })
      }
    })
  }

  useEffect(() => {
    if (!selected) return
    const getProcess = async () => {
      try {
        setLoadingProcess(true)
        await findProcess(selected.value)
      } catch (error) {
        console.error('Error obteniendo colecciones:', error)
      } finally {
        setLoadingProcess(false)
      }
    }
    getProcess()
  }, [selected])

  const changeProcess = async () => {
    const result = await Swal.fire({
      title: 'Cambiar Proceso',
      html: `<div style="font-size:16px;">
              <strong>Atención:</strong> si cambias de proceso, toda la información no guardada se perderá.
              <br /><br />
              <strong>¿Deseas continuar?</strong>
            </div>`,
      icon: 'warning',
      showCancelButton: true,
      confirmButtonColor: '#3085d6',
      cancelButtonColor: '#d33',
      confirmButtonText: 'Sí, cambiar',
      cancelButtonText: 'Cancelar',
    })
    if (!result.isConfirmed) {
      Toast.fire({
        icon: 'info',
        title: 'Acción cancelada',
      })
      return false
    }
    setSelected(null)
    setParams((prev) => ({ ...prev, page: 1, date_from: '', date_to: '' }))
    setCollection(null)
    setSelectedBrand(null)
    setSelectedCategory(null)
    setErrors({})
    dispath({
      type: 'DELETE_TECHNICAL_SHEETS',
    })
    setModified({})
  }

  useEffect(() => {
    if (!process) return
    setLoading(true)
    setFetching(true)
    const handler = setTimeout(() => {
      Promise.resolve(all(listParams()))
        .catch(() => {})
        .finally(() => {
          endSort(params)
          setFetching(false)
        })
    }, 500)
    return () => clearTimeout(handler)
  }, [process, params])

  const formatDuration = (hours) => {
    if (hours === null || hours === undefined || hours === '') return '—'
    const total = Math.round(Number(hours) * 60)
    const whole = Math.floor(total / 60)
    const minutes = total % 60
    if (!whole) return `${minutes} min`
    return minutes ? `${whole} h ${minutes} min` : `${whole} h`
  }

  const formatTime = (time) => {
    if (!time) return ''
    const [hours, minutes] = time.split(':')
    return `${hours % 12 || 12}:${minutes} ${hours >= 12 ? 'PM' : 'AM'}`
  }

  // Color del estado: por iniciar (azul), en curso (verde), terminado (gris), inactivo (rojo)
  const byLots = process?.settings?.productivity_measurement === 'lots'

  const shiftProduced = (row) =>
    (row.productivity_details ?? []).reduce(
      (total, detail) =>
        total +
        (detail.movement_details ?? [])
          .filter((movementDetail) => !['Rechazado', 'Cancelado'].includes(movementDetail.status))
          .reduce(
            (sum, movementDetail) =>
              sum +
              (movementDetail.movement_detail_quantities ?? []).reduce(
                (units, quantity) => units + Number(quantity.quantity),
                0,
              ),
            0,
          ) +
        Object.values(detail.produced ?? {}).reduce(
          (units, quantity) => units + Number(quantity),
          0,
        ),
      0,
    )

  const shiftCompliance = (row) =>
    row.goal_day ? Math.round((shiftProduced(row) / row.goal_day) * 10000) / 100 : null

  const complianceClass = (compliance) =>
    compliance > 100
      ? 'status-badge-review'
      : compliance >= 90
        ? 'status-badge-approved'
        : compliance >= 70
          ? 'status-badge-pending'
          : 'status-badge-rejected'

  const shiftStatusClass = (row) =>
    row.deleted_at
      ? 'status-badge-rejected'
      : {
          'Por iniciar': 'status-badge-review',
          'En curso': 'status-badge-approved',
          Terminado: 'status-badge-empty',
        }[row.status] || 'status-badge-empty'

  const formatNumber = (value) =>
    value === null || value === undefined ? '-' : Number(value).toLocaleString('es-CO')

  if (!Array.isArray(processes)) {
    return <ManagementSkeleton />
  }

  return (
    <CCard className="mb-4 p-4 shadow-sm border-0 animate-fade-in">
      <CModal
        visible={scanning}
        onClose={() => setScanning(false)}
        alignment="center"
        className="font-montserrat"
      >
        <ModalHeader className="modal-header-soft">
          <CModalTitle className="modal-title-soft">Escanear puesto de trabajo</CModalTitle>
        </ModalHeader>
        <CModalBody className="d-flex flex-column align-items-center gap-3">
          {scanning && (
            <QrScanner
              onScan={(text) => {
                setScanning(false)
                onWork(workstationToken(text))
              }}
              accept={(text) =>
                workstationToken(text) ? null : 'Ese código no es de un puesto de trabajo.'
              }
              onError={(message) => {
                setScanning(false)
                setScanError(message)
              }}
            />
          )}
          <span className="font-inter fs-sm text-kanri-muted text-center">
            Apunta la cámara al QR del puesto de trabajo
          </span>
        </CModalBody>
      </CModal>
      <div className="d-flex align-items-center justify-content-between mb-4">
        <div className="d-flex">
          <IoMdArrowDropright style={{ color: '#C21111' }} size={32} />
          <div className="d-flex flex-column">
            <span
              className="fw-bold font-montserrat"
              style={{
                fontSize: '1.2rem',
                color: '#0F172A',
                lineHeight: '1.1',
              }}
            >
              Productividad
            </span>
            <span
              className="font-inter"
              style={{
                color: '#64748B',
                fontSize: '.80rem',
                fontWeight: 400,
                marginTop: '2px',
              }}
            >
              {!processes.length && canWork
                ? 'Registra el trabajo de tu puesto.'
                : canWork
                  ? 'Registra tu trabajo o selecciona el proceso del cual deseas consultar sus registros de productividad.'
                  : 'Selecciona el proceso del cual deseas consultar sus registros de productividad.'}
            </span>
          </div>
        </div>
      </div>
      <div className="animate-fade-in px-4">
        {!selected ? (
          <>
            {canWork && !running.length && (
              <div className="mb-4 animate-fade-in">
                <div className="productivity-section-title font-poppins mb-3">
                  Registrar mi trabajo
                </div>
                <div className="d-flex flex-wrap align-items-stretch gap-2">
                  {workstations.length > 0 && (
                    <button
                      type="button"
                      className="productivity-work-card font-inter"
                      onClick={() =>
                        onWork(workstations.length === 1 ? workstations[0].token : null)
                      }
                    >
                      <span className="productivity-work-icon">
                        <Factory size={20} />
                      </span>
                      <span className="d-flex flex-column text-start">
                        <span className="productivity-work-label">Mi puesto de trabajo</span>
                        <span className="fw-bold font-montserrat">
                          {workstations.length === 1 ? workstations[0].name : 'Elegir puesto'}
                        </span>
                        {workstations.length === 1 && workstations[0].path && (
                          <span className="fs-xs">{workstations[0].path}</span>
                        )}
                      </span>
                    </button>
                  )}
                  {workstations.length > 0 ? (
                    <AppTooltip content="Escanear otro puesto de trabajo" placement="top">
                      <button
                        type="button"
                        className="productivity-scan-card"
                        aria-label="Escanear otro puesto de trabajo"
                        onClick={() => {
                          setScanError(null)
                          setScanning(true)
                        }}
                      >
                        <QrCode size={26} />
                      </button>
                    </AppTooltip>
                  ) : (
                    <button
                      type="button"
                      className="productivity-scan-wide font-inter"
                      onClick={() => {
                        setScanError(null)
                        setScanning(true)
                      }}
                    >
                      <span className="productivity-scan-wide-icon">
                        <QrCode size={22} />
                      </span>
                      <span className="d-flex flex-column text-start">
                        <span className="fw-bold font-montserrat">Escanear puesto de trabajo</span>
                        <span className="fs-xs text-kanri-muted">
                          No tienes un puesto asignado: escanea el QR del puesto donde vas a
                          trabajar
                        </span>
                      </span>
                    </button>
                  )}
                  <CellError messages={scanError ? [scanError] : []} />
                </div>
              </div>
            )}
            {running.length > 0 && (
              <div className="mb-4 animate-fade-in">
                <div className="productivity-section-title font-poppins mb-3">
                  Trabajos en curso
                </div>
                <div className="d-flex flex-column gap-2">
                  {running.map((work) => (
                    <button
                      key={work.productivity_detail_id}
                      type="button"
                      className="productivity-running-card font-inter"
                      onClick={() => onWork(work.token)}
                    >
                      <span className="productivity-running-icon">
                        <PlayCircle size={20} />
                      </span>
                      <span className="d-flex flex-column text-start">
                        <span className="fw-bold font-montserrat text-kanri-strong">
                          {work.reference}
                        </span>
                        <span className="fs-xs text-kanri-muted">
                          {[work.path, work.name].filter(Boolean).join(' › ')} · Desde las{' '}
                          {work.start}
                        </span>
                      </span>
                      <span className="productivity-running-go font-poppins">Continuar</span>
                    </button>
                  ))}
                </div>
              </div>
            )}
            {(processes.length > 0 || !canWork) && (
              <>
                {canWork && (
                  <div className="productivity-section-title font-poppins mb-3">
                    Gestionar un proceso
                  </div>
                )}
                <div className="mb-3 animate-fade-in">
                  <Select
                    noOptionsMessage={noOptions('procesos')}
                    options={processes}
                    value={selected}
                    onChange={setSelected}
                    placeholder="Seleccionar proceso..."
                    isSearchable
                    styles={selectStyles}
                  />
                </div>
                <div
                  className="d-flex flex-column align-items-center text-center p-4"
                  style={{
                    color: '#94A3B8',
                  }}
                >
                  <MousePointerClick size={60} strokeWidth={1.5} />
                  <div className="mt-3 fw-semibold fs-5 font-montserrat">
                    Ningún proceso seleccionado
                  </div>
                  <div className="mt-2 font-inter">Elige un proceso para comenzar la gestión</div>
                </div>
              </>
            )}
          </>
        ) : loadingProcess || !process ? (
          <ProcessSkeleton />
        ) : (
          <div className="animate-fade-in">
            <div
              className="d-flex align-items-center justify-content-between p-4 rounded-2 bg-white border border-dashed border-1 position-relative overflow-hidden"
              style={{
                borderColor: '#E2E8F0',
                backgroundColor: '#F8FAFC',
              }}
            >
              <div className="d-flex align-items-center gap-3">
                <div
                  className="d-flex align-items-center justify-content-center rounded-2 text-white shadow-sm"
                  style={{
                    width: '50px',
                    height: '50px',
                    backgroundColor: '#24247f',
                  }}
                >
                  <FolderKanban size={24} />
                </div>
                <div>
                  <span
                    className="d-block font-inter fw-bold uppercase tracking-wider text-secondary mb-1"
                    style={{ fontSize: '0.72rem', letterSpacing: '0.05em' }}
                  >
                    Proceso Activo
                  </span>
                  <h4
                    className="font-montserrat fw-bold mb-1 text-dark"
                    style={{ color: '#0F172A', fontSize: '1.2rem' }}
                  >
                    {process?.name}
                  </h4>
                  <p
                    className="font-montserrat text-muted mb-0"
                    style={{ fontSize: '0.85rem', fontWeight: '500' }}
                  >
                    {process?.description}
                  </p>

                  <p
                    className="mb-3"
                    style={{
                      color: '#64748B',
                      fontSize: '.88rem',
                    }}
                  >
                    Consulta y gestiona el rendimiento de este proceso productivo.
                  </p>
                </div>
              </div>
              <div className="d-flex flex-column align-items-stretch gap-2 font-inter">
                <CButton
                  className="d-flex align-items-center gap-2 px-3 font-inter button-change-solid justify-content-center"
                  size="sm"
                  onClick={() => {
                    changeProcess()
                  }}
                  style={{
                    fontSize: '0.875rem',
                  }}
                >
                  <ArrowDownUp size={15} />
                  Cambiar proceso
                </CButton>
                <CButton
                  color="primary"
                  size="sm"
                  className="d-flex align-items-center gap-2 px-3 shadow-sm font-inter"
                  onClick={() => setModalAddProgramation(true)}
                >
                  <Plus size={16} />
                  Agregar Turno
                </CButton>
              </div>
              <div
                className="position-absolute top-0 start-0 h-100"
                style={{ width: '4px', backgroundColor: '#24247f' }}
              />
            </div>
            <div className="mt-4 animate-fade-in">
              <div className="section-strip mb-3">
                <span>TURNOS</span>
              </div>
              <div className="d-flex flex-wrap align-items-end gap-2 mb-3 font-inter">
                <div>
                  <label className="form-label font-inter fs-xs fw-semibold text-kanri-muted mb-1 d-flex align-items-center gap-1">
                    <CalendarRange size={13} /> Desde
                    <CellError messages={filterErrors.date_from} inline />
                  </label>
                  <div className="position-relative shift-filter-field">
                    <CFormInput
                      type="date"
                      size="sm"
                      value={params.date_from}
                      max={params.date_to || undefined}
                      invalid={!!filterErrors.date_from}
                      onChange={(e) =>
                        setParams((prev) => ({ ...prev, page: 1, date_from: e.target.value }))
                      }
                      className={`font-montserrat custom-input input-custom ${params.date_from ? 'shift-filter-active' : ''}`}
                    />
                    {params.date_from && (
                      <button
                        type="button"
                        aria-label="Quitar fecha"
                        className="shift-filter-clear"
                        onClick={() => setParams((prev) => ({ ...prev, page: 1, date_from: '' }))}
                      >
                        <X size={14} />
                      </button>
                    )}
                  </div>
                </div>
                <div>
                  <label className="form-label font-inter fs-xs fw-semibold text-kanri-muted mb-1 d-flex align-items-center gap-1">
                    <CalendarRange size={13} /> Hasta
                    <CellError messages={filterErrors.date_to} inline />
                  </label>
                  <div className="position-relative shift-filter-field">
                    <CFormInput
                      type="date"
                      size="sm"
                      value={params.date_to}
                      min={params.date_from || undefined}
                      invalid={!!filterErrors.date_to}
                      onChange={(e) =>
                        setParams((prev) => ({ ...prev, page: 1, date_to: e.target.value }))
                      }
                      className={`font-montserrat custom-input input-custom ${params.date_to ? 'shift-filter-active' : ''}`}
                    />
                    {params.date_to && (
                      <button
                        type="button"
                        aria-label="Quitar fecha"
                        className="shift-filter-clear"
                        onClick={() => setParams((prev) => ({ ...prev, page: 1, date_to: '' }))}
                      >
                        <X size={14} />
                      </button>
                    )}
                  </div>
                </div>
                {!data ? (
                  <span className="skeleton rounded-2 ms-auto" style={{ width: 200, height: 14 }} />
                ) : (
                  <small className="text-muted font-inter ms-auto list-summary-legend">
                    {(sorting || fetching) && (
                      <CSpinner size="sm" className="list-header-legend-spinner" />
                    )}
                    {filtered && (
                      <span className="shift-filter-badge">
                        <Filter size={12} /> Filtrado
                        {params.date_from && ` desde ${formatFilterDate(params.date_from)}`}
                        {params.date_to && ` hasta ${formatFilterDate(params.date_to)}`}
                      </span>
                    )}
                    {data?.meta?.pagination?.total
                      ? `Mostrando ${(params.page - 1) * Number(params.per_page) + 1}–${Math.min(
                          params.page * Number(params.per_page),
                          data.meta.pagination.total,
                        )} de ${data.meta.pagination.total} ${plural(data.meta.pagination.total, 'turno', 'turnos')}`
                      : 'Sin registros'}
                  </small>
                )}
              </div>
              <div
                style={
                  !data
                    ? undefined
                    : {
                        border: '1px solid #DBDFE6',
                        borderRadius: '8px',
                        overflow: 'hidden',
                        backgroundColor: '#FFFFFF',
                      }
                }
              >
                {!data ? (
                  <TableSkeleton />
                ) : !data?.productivities?.length ? (
                  <div className="d-flex flex-column align-items-center justify-content-center p-5 text-center">
                    <div
                      className="d-flex align-items-center justify-content-center rounded-circle mb-3"
                      style={{
                        width: '56px',
                        height: '56px',
                        backgroundColor: '#F1F5F9',
                        color: '#94A3B8',
                      }}
                    >
                      <FileSpreadsheet size={28} />
                    </div>

                    <span
                      className="font-montserrat fw-semibold text-dark"
                      style={{ fontSize: '0.95rem' }}
                    >
                      No hay registros de turnos
                    </span>

                    <p
                      className="font-inter mt-2 mb-0"
                      style={{
                        color: '#64748B',
                        fontSize: '0.85rem',
                        maxWidth: '450px',
                      }}
                    >
                      {filterErrors.date_from || filterErrors.date_to
                        ? 'Corrige las fechas del filtro para ver los turnos.'
                        : `No se han registrado turnos para el proceso "${process?.name}". Cuando se registre una programación, aparecerá aquí.`}
                    </p>
                  </div>
                ) : (
                  <div className={`table-responsive ${locked ? 'sort-locked' : ''}`}>
                    <table
                      className="table align-middle mb-0"
                      style={{
                        tableLayout: 'auto',
                        width: 'max-content',
                        minWidth: '100%',
                        borderCollapse: 'separate',
                        borderSpacing: 0,
                      }}
                    >
                      <thead>
                        <tr className="font-poppins">
                          <th
                            className="text-center align-middle"
                            style={{
                              ...thStyle,
                              width: '160px',
                              minWidth: '160px',
                              maxWidth: '160px',
                            }}
                          >
                            <div
                              className="sortable-header sortable-header-arrows"
                              onClick={() => handleSort('date')}
                            >
                              FECHA{sortIcon('date')}
                            </div>
                          </th>

                          <th
                            className="text-center align-middle"
                            style={{
                              ...thStyle,
                              width: '160px',
                              minWidth: '160px',
                              maxWidth: '160px',
                            }}
                          >
                            <div
                              className="sortable-header sortable-header-arrows"
                              onClick={() => handleSort('start_time')}
                            >
                              HORA INICIO{sortIcon('start_time')}
                            </div>
                          </th>

                          <th
                            className="text-center align-middle"
                            style={{
                              ...thStyle,
                              width: '160px',
                              minWidth: '160px',
                              maxWidth: '160px',
                            }}
                          >
                            <div
                              className="sortable-header sortable-header-arrows"
                              onClick={() => handleSort('end_time')}
                            >
                              HORA FIN{sortIcon('end_time')}
                            </div>
                          </th>
                          <th
                            className="text-center align-middle"
                            style={{
                              ...thStyle,
                              width: '160px',
                              minWidth: '160px',
                              maxWidth: '160px',
                            }}
                          >
                            DURACIÓN
                          </th>
                          {byLots ? (
                            <>
                              <th
                                className="text-center align-middle"
                                style={{
                                  ...thStyle,
                                  width: '160px',
                                  minWidth: '160px',
                                  maxWidth: '160px',
                                }}
                              >
                                META HORA
                              </th>
                              <th
                                className="text-center align-middle"
                                style={{
                                  ...thStyle,
                                  width: '160px',
                                  minWidth: '160px',
                                  maxWidth: '160px',
                                }}
                              >
                                META DÍA
                              </th>
                              <th
                                className="text-center align-middle"
                                style={{
                                  ...thStyle,
                                  width: '160px',
                                  minWidth: '160px',
                                  maxWidth: '160px',
                                }}
                              >
                                CUMPLIMIENTO
                              </th>
                            </>
                          ) : (
                            <th
                              className="text-center align-middle"
                              style={{
                                ...thStyle,
                                width: '160px',
                                minWidth: '160px',
                                maxWidth: '160px',
                              }}
                            >
                              PRODUCCIÓN
                            </th>
                          )}

                          <th
                            className="text-center align-middle"
                            style={{ ...thStyle, width: '140px', minWidth: '140px' }}
                          >
                            ESTADO
                          </th>

                          <th
                            className="text-center align-middle"
                            style={{ ...thStyle, width: '120px', minWidth: '120px' }}
                          >
                            ACCIONES
                          </th>
                        </tr>
                      </thead>

                      <tbody>
                        {data.productivities.map((row) => (
                          <tr key={row.id}>
                            <td className="table-cell cell-width-160">
                              <div className="d-flex align-items-center justify-content-center h-100">
                                <span className="font-inter text-center table-input">
                                  {row?.date}
                                </span>
                              </div>
                            </td>
                            <td className="table-cell cell-width-160">
                              <div className="d-flex align-items-center justify-content-center h-100">
                                <span className="font-inter text-center table-input">
                                  {formatTime(row?.start_time)}
                                </span>
                              </div>
                            </td>
                            <td className="table-cell cell-width-160">
                              <div className="d-flex align-items-center justify-content-center h-100">
                                <span className="font-inter text-center table-input">
                                  {formatTime(row?.end_time)}
                                </span>
                              </div>
                            </td>
                            <td className="table-cell cell-width-160">
                              <div className="d-flex align-items-center justify-content-center h-100">
                                <span className="font-inter text-center table-input">
                                  {formatDuration(row?.duration_hours)}
                                </span>
                              </div>
                            </td>
                            {byLots ? (
                              <>
                                <td className="table-cell cell-width-160">
                                  <div className="d-flex align-items-center justify-content-center h-100">
                                    <span className="font-inter text-center table-input">
                                      {row?.settings?.goal_hour
                                        ? `${row.settings.goal_hour} UNIDADES`
                                        : '-'}
                                    </span>
                                  </div>
                                </td>
                                <td className="table-cell cell-width-160">
                                  <div className="d-flex align-items-center justify-content-center h-100">
                                    <span className="font-inter text-center table-input">
                                      {row?.goal_day
                                        ? `${formatNumber(row.goal_day)} UNIDADES`
                                        : '-'}
                                    </span>
                                  </div>
                                </td>
                                <td className="table-cell cell-width-160">
                                  <div className="d-flex flex-column align-items-center justify-content-center h-100 gap-1">
                                    {shiftCompliance(row) === null ? (
                                      <span className="font-inter text-center table-input">-</span>
                                    ) : (
                                      <>
                                        <span
                                          className={`status-badge ${complianceClass(shiftCompliance(row))} font-inter fs-xs fw-bold`}
                                        >
                                          {`${shiftCompliance(row).toLocaleString('es-CO')} %`}
                                        </span>
                                        <span className="font-inter fs-2xs text-kanri-muted">
                                          {`${formatNumber(shiftProduced(row))} de ${formatNumber(row.goal_day)}`}
                                        </span>
                                      </>
                                    )}
                                  </div>
                                </td>
                              </>
                            ) : (
                              <td className="table-cell cell-width-160">
                                <div className="d-flex align-items-center justify-content-center h-100">
                                  <span className="font-inter text-center table-input fw-semibold">
                                    {`${formatNumber(shiftProduced(row))} UNIDADES`}
                                  </span>
                                </div>
                              </td>
                            )}
                            <td className="table-cell">
                              <div className="d-flex align-items-center justify-content-center h-100">
                                <span
                                  className={`status-badge ${shiftStatusClass(row)} font-inter fs-xs`}
                                >
                                  {row.deleted_at ? 'Inactivo' : row.status}
                                </span>
                              </div>
                            </td>
                            <td className="table-cell">
                              <div className="d-flex gap-2 justify-content-center">
                                {/* Editar: activo y no terminado (en curso solo deja cambiar la hora de fin) */}
                                {/* Abierto: ojo tachado; al tocarlo se cierran los registros y vuelven
                                      todos los turnos */}
                                <AuditTimelineButton
                                  permission="productivity.audit"
                                  disabled={!row.has_audits}
                                  onClick={() => handleShowTimeline(row)}
                                />
                                {row.productivity_details?.length > 0 && (
                                  <AppTooltip content="Tablero del turno" placement="top">
                                    <button
                                      className="action-btn dashboard-btn"
                                      disabled={!can('productivity.productivity_details.all')}
                                      onClick={() => handleShowBoard(row)}
                                    >
                                      <LayoutDashboard size={18} strokeWidth={1.5} />
                                    </button>
                                  </AppTooltip>
                                )}
                                {process?.settings?.productivity_measurement === 'units' && (
                                  <AppTooltip content="Ver programación del turno" placement="top">
                                    <button
                                      className="action-btn scheduled-btn"
                                      disabled={!can('productivity.productivity_details.all')}
                                      onClick={() => handleShowScheduled(row)}
                                    >
                                      <CalendarCheck size={18} strokeWidth={1.5} />
                                    </button>
                                  </AppTooltip>
                                )}
                                <AppTooltip content="Ver registros de trabajo" placement="top">
                                  <button
                                    className="action-btn show-btn"
                                    disabled={!can('productivity.productivity_details.all')}
                                    onClick={() => handleShowDetails(row)}
                                  >
                                    <Eye size={18} strokeWidth={1.5} />
                                  </button>
                                </AppTooltip>
                                {['units', 'lots'].includes(
                                  process?.settings?.productivity_measurement,
                                ) &&
                                  !row.deleted_at &&
                                  row.status !== 'Terminado' && (
                                    <AppTooltip content="Programación" placement="top">
                                      <button
                                        className="action-btn schedule-btn"
                                        disabled={!can('productivity.productivity_details.store')}
                                        onClick={() => handleShowSchedule(row)}
                                      >
                                        <CalendarClock size={18} strokeWidth={1.5} />
                                      </button>
                                    </AppTooltip>
                                  )}
                                {!row.deleted_at && row.status !== 'Terminado' && (
                                  <AppTooltip content="Editar" placement="top">
                                    <button
                                      className="action-btn edit-btn"
                                      disabled={
                                        !can('productivity.find') || !can('productivity.update')
                                      }
                                      onClick={() => handleEdit(row)}
                                    >
                                      <Pencil size={18} strokeWidth={1.5} />
                                    </button>
                                  </AppTooltip>
                                )}
                                {/* Desactivar: solo antes de que inicie */}
                                {!row.deleted_at ? (
                                  row.status === 'Por iniciar' && (
                                    <AppTooltip content="Desactivar" placement="top">
                                      <button
                                        className="action-btn delete-btn"
                                        disabled={!can('productivity.delete')}
                                        onClick={() => handleToggle(row)}
                                      >
                                        <Trash2 size={18} strokeWidth={1.5} />
                                      </button>
                                    </AppTooltip>
                                  )
                                ) : (
                                  <AppTooltip content="Activar" placement="top">
                                    <button
                                      className="action-btn restore-btn"
                                      disabled={!can('productivity.restore')}
                                      onClick={() => handleToggle(row)}
                                    >
                                      <RotateCcw size={18} strokeWidth={1.5} />
                                    </button>
                                  </AppTooltip>
                                )}
                              </div>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
              <ShiftPagination
                params={params}
                setParams={setParams}
                totalPages={data?.meta?.pagination?.total_pages || 1}
                loadedPage={data?.meta?.pagination?.current_page}
                busy={busy}
              />
            </div>
          </div>
        )}
      </div>
      <CModal
        visible={modalAddProgramation}
        onClose={closeModal}
        alignment="center"
        size="lg"
        className="font-montserrat"
      >
        <ModalHeader style={{ borderBottom: '1px solid #E2E8F0', backgroundColor: '#F8FAFC' }}>
          <CModalTitle style={{ fontSize: '1.05rem', fontWeight: 700, color: '#0F172A' }}>
            {editing ? 'Editar turno' : 'Programar turno'}
          </CModalTitle>
        </ModalHeader>
        <CModalBody className="p-4">
          <div
            className="mb-3 p-3 font-inter"
            style={{ backgroundColor: '#F1F5F9', borderRadius: '10px' }}
          >
            <div style={{ fontSize: '0.75rem', color: '#475569' }}>
              {editing ? 'Turno de' : 'Se creará en'}
            </div>
            <div className="fw-semibold" style={{ fontSize: '0.9rem', color: '#24247f' }}>
              {process?.name}
            </div>
          </div>
          {onlyEndTime && (
            <div className="ws-alert mb-3 font-inter fs-sm">
              <Info size={16} className="flex-shrink-0" />
              <span>
                El turno ya está en curso: solo puedes cambiar la <strong>hora de fin</strong>.
              </span>
            </div>
          )}
          <div className="row g-3 font-inter">
            <div
              className={process?.settings?.productivity_measurement === 'lots' ? 'col-6' : 'col-4'}
            >
              <label
                className="form-label fw-semibold mb-1"
                style={{ fontSize: '0.85rem', color: '#334155' }}
              >
                Fecha
              </label>
              <CFormInput
                type="date"
                value={shiftForm.date}
                onChange={(e) => setShiftForm({ ...shiftForm, date: e.target.value })}
                disabled={onlyEndTime}
                className="input-custom"
                style={{ fontSize: '0.83rem' }}
                invalid={errors?.['date']}
                valid={!errors?.['date'] && validated}
              />
              <CFormFeedback invalid>
                {errors?.['date']?.map((error, i) => (
                  <div key={i} className="d-flex align-items-center gap-1">
                    <BadgeAlert size={13} />
                    <small className="font-inter fw-lighter">{error}</small>
                  </div>
                ))}
              </CFormFeedback>
              <CFormFeedback valid>
                <div className="d-flex align-items-center gap-1">
                  <BadgeCheck size={13} />
                  <small className="font-inter fw-lighter">Dato válido</small>
                </div>
              </CFormFeedback>
            </div>
            {process?.settings?.productivity_measurement === 'lots' && (
              <div className="col-6">
                <label
                  className="form-label fw-semibold mb-1"
                  style={{ fontSize: '0.85rem', color: '#334155' }}
                >
                  Meta por hora
                </label>
                <CFormInput
                  type="number"
                  min="1"
                  placeholder="Unidades"
                  value={shiftForm.goal_hour}
                  onChange={(e) => setShiftForm({ ...shiftForm, goal_hour: e.target.value })}
                  disabled={onlyEndTime}
                  className="input-custom"
                  style={{ fontSize: '0.83rem' }}
                  invalid={errors?.['settings.goal_hour']}
                  valid={!errors?.['settings.goal_hour'] && validated}
                />
                <CFormFeedback invalid>
                  {errors?.['settings.goal_hour']?.map((error, i) => (
                    <div key={i} className="d-flex align-items-center gap-1">
                      <BadgeAlert size={13} />
                      <small className="font-inter fw-lighter">{error}</small>
                    </div>
                  ))}
                </CFormFeedback>
                <CFormFeedback valid>
                  <div className="d-flex align-items-center gap-1">
                    <BadgeCheck size={13} />
                    <small className="font-inter fw-lighter">Dato válido</small>
                  </div>
                </CFormFeedback>
              </div>
            )}
            <div
              className={process?.settings?.productivity_measurement === 'lots' ? 'col-6' : 'col-4'}
            >
              <label
                className="form-label fw-semibold mb-1"
                style={{ fontSize: '0.85rem', color: '#334155' }}
              >
                Hora de inicio
              </label>
              <CFormInput
                type="time"
                value={shiftForm.start_time}
                onChange={(e) => setShiftForm({ ...shiftForm, start_time: e.target.value })}
                disabled={onlyEndTime}
                className="input-custom"
                style={{ fontSize: '0.83rem' }}
                invalid={errors?.['start_time']}
                valid={!errors?.['start_time'] && validated}
              />
              <CFormFeedback invalid>
                {errors?.['start_time']?.map((error, i) => (
                  <div key={i} className="d-flex align-items-center gap-1">
                    <BadgeAlert size={13} />
                    <small className="font-inter fw-lighter">{error}</small>
                  </div>
                ))}
              </CFormFeedback>
              <CFormFeedback valid>
                <div className="d-flex align-items-center gap-1">
                  <BadgeCheck size={13} />
                  <small className="font-inter fw-lighter">Dato válido</small>
                </div>
              </CFormFeedback>
            </div>
            <div
              className={process?.settings?.productivity_measurement === 'lots' ? 'col-6' : 'col-4'}
            >
              <label
                className="form-label fw-semibold mb-1"
                style={{ fontSize: '0.85rem', color: '#334155' }}
              >
                Hora de fin
              </label>
              <CFormInput
                type="time"
                value={shiftForm.end_time}
                onChange={(e) => setShiftForm({ ...shiftForm, end_time: e.target.value })}
                className="input-custom"
                style={{ fontSize: '0.83rem' }}
                invalid={errors?.['end_time']}
                valid={!errors?.['end_time'] && validated}
              />
              <CFormFeedback invalid>
                {errors?.['end_time']?.map((error, i) => (
                  <div key={i} className="d-flex align-items-center gap-1">
                    <BadgeAlert size={13} />
                    <small className="font-inter fw-lighter">{error}</small>
                  </div>
                ))}
              </CFormFeedback>
              <CFormFeedback valid>
                <div className="d-flex align-items-center gap-1">
                  <BadgeCheck size={13} />
                  <small className="font-inter fw-lighter">Dato válido</small>
                </div>
              </CFormFeedback>
            </div>
          </div>
        </CModalBody>
        <CModalFooter style={{ borderTop: '1px solid #E2E8F0', gap: '8px' }}>
          <CButton
            color="secondary"
            size="sm"
            className="font-inter fw-medium"
            onClick={closeModal}
          >
            Cancelar
          </CButton>
          <CButton
            size="sm"
            className="font-inter fw-semibold px-3 text-white d-flex align-items-center gap-2"
            style={{ backgroundColor: '#24247f', border: 'none' }}
            disabled={Object.entries(shiftForm).some(
              ([key, value]) =>
                !value &&
                (key !== 'goal_hour' || process?.settings?.productivity_measurement === 'lots'),
            )}
            onClick={handleSubmit}
          >
            <Save size={14} />
            {editing ? 'Guardar cambios' : 'Crear turno'}
          </CButton>
        </CModalFooter>
      </CModal>
    </CCard>
  )
}

export default Productivity
