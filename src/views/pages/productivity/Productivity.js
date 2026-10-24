import { useEffect, useState, useCallback } from 'react'
import {
  CCard,
  CSpinner,
  CButton,
  CModal,
  CModalHeader,
  CModalTitle,
  CModalBody,
  CModalFooter,
  CTooltip,
  CPopover,
  CFormInput,
  CFormFeedback,
} from '@coreui/react'
import {
  FolderKanban,
  ArrowDownUp,
  Plus,
  Save,
  RefreshCcw,
  BadgeAlert,
  FileSpreadsheet,
  BadgeCheck,
  Trash2,
  Pencil,
  RotateCcw,
  Eye,
  EyeOff,
  Info,
  Timer,
} from 'lucide-react'
import AppTooltip from '@/components/AppTooltip'
import ShiftWorkLogs from './workLogs/ShiftWorkLogs'
import Select from 'react-select'
import { IoMdArrowDropright } from 'react-icons/io'
import LoadingForm from '@/components/LoadingForm'
import Swal from 'sweetalert2'
import { Toast } from '@/components/Toast'
import {
  tableSelectStyles,
  selectStyles,
  getSelectStylesInsert,
} from '@/components/StyleManagementCollection'
import CollectionManagementService from '../../../services/collection_management.service'
import ProcessesService from '../../../services/processes.service'
import ProductivityService from '../../../services/productivity.service'
import ManagementCollectionTechnicalSheet from '@/components/ManegementCollectionTechnicalSheet'
import { useSelector, useDispatch } from 'react-redux'
import { thStyle, thStyleGroup } from '@/components/StyleManagementCollection'

export const Productivity = ({
  data,
  processes,
  process,
  fetchProcesses,
  findProcess,
  all,
  loading,
  setLoading,
  store,
  find,
  workLogs,
  update,
  deleteProductivity,
  restore,
  errors,
  setErrors,
}) => {
  console.log(errors)
  const dispath = useDispatch()
  const user_active = useSelector((state) => state.user)
  const can = (permission) => !!user_active?.permissions?.some((p) => p.name === permission)
  const technicalSheets = useSelector((state) => state.technicalSheetsModified)
  const [selected, setSelected] = useState(null)
  const [selectedBrand, setSelectedBrand] = useState(null)
  const [selectedCategory, setSelectedCategory] = useState(null)
  const [collection, setCollection] = useState(null)
  const [loadingProcess, setLoadingProcess] = useState(false)
  const [modalAddProgramation, setModalAddProgramation] = useState(false)
  const [validated, setValidated] = useState(false)

  const [modified, setModified] = useState({})

  const [shiftForm, setShiftForm] = useState({
    date: '',
    goal_hour: '',
    start_time: '',
    end_time: '',
  })

  // Paradas programadas del turno (almuerzo, desayuno…): parada del catálogo y hora de inicio; el fin sale de
  // la duración del catálogo
  const [shiftStops, setShiftStops] = useState([])
  const [programmedStops, setProgrammedStops] = useState([])

  // Turno que se está editando (null = crear). En curso solo se puede cambiar la hora de fin
  const [editing, setEditing] = useState(null)

  // Errores de una celda de la tabla de paradas: ícono de alerta que abre un popover con los mensajes
  // (igual que en las tablas de piezas y rollos de la orden); se cierra al tocar en otro lado
  const [openPopover, setOpenPopover] = useState(null)

  const cellErrors = (id, messages) =>
    messages?.length ? (
      <CPopover
        visible={openPopover === id}
        placement="left"
        onHide={() => setOpenPopover(null)}
        title={
          <div
            className="d-flex align-items-center gap-2 font-montserrat fw-bold fs-sm"
            style={{ color: 'var(--kanri-danger-dark)', padding: '2px 0' }}
          >
            <BadgeAlert size={15} className="text-danger" />
            <span>Errores de validación</span>
          </div>
        }
        content={
          <div className="font-inter custom-popover-error fs-sm" style={{ maxWidth: '260px' }}>
            {messages.map((message, i) => (
              <div key={i} className="d-flex align-items-start gap-2 p-1 rounded-2">
                <span className="ws-pre-line">{message}</span>
              </div>
            ))}
          </div>
        }
      >
        <span
          className="d-flex align-items-center cursor-pointer"
          style={{ color: '#ef4444', paddingLeft: '4px' }}
          onClick={(e) => {
            e.stopPropagation()
            setOpenPopover((current) => (current === id ? null : id))
          }}
        >
          <BadgeAlert size={16} />
        </span>
      </CPopover>
    ) : null
  const onlyEndTime = editing?.status === 'En curso'

  useEffect(() => {
    ProductivityService.stops()
      .then((response) =>
        setProgrammedStops(
          (response.data?.programmed ?? []).map((stop) => ({
            label: `${stop.name} (${stop.minutes} min)`,
            value: stop.id,
            minutes: stop.minutes,
          })),
        ),
      )
      .catch(() => Toast.fire({ icon: 'error', title: 'No se pudieron cargar las paradas' }))
  }, [])

  // "12:00" + 30 min → "12:30 PM"
  const stopEnd = (stop) => {
    if (!stop.start_time || !stop.option) return '—'
    const [hours, minutes] = stop.start_time.split(':').map(Number)
    const total = hours * 60 + minutes + stop.option.minutes
    return formatTime(
      `${String(Math.floor(total / 60) % 24).padStart(2, '0')}:${String(total % 60).padStart(2, '0')}`,
    )
  }

  const changeStop = (index, value) =>
    setShiftStops((current) =>
      current.map((stop, position) => (position === index ? { ...stop, ...value } : stop)),
    )

  const closeModal = () => {
    setShiftForm({ date: '', goal_hour: '', start_time: '', end_time: '' })
    setShiftStops([])
    setEditing(null)
    setValidated(false)
    setErrors({})
    setModalAddProgramation(false)
  }

  const refresh = () => all({ model_type: 'App\\Models\\Process', model_id: process.id })

  // Abre el modal con los datos guardados del turno
  // Ojito: el turno del que se ven los registros de trabajo (debajo de la tabla, que queda solo con ese turno)
  const [shiftWorkLogs, setShiftWorkLogs] = useState({ shift: null, loading: false, data: null })

  const handleShowWorkLogs = async (row) => {
    // Tocar otra vez el ojito del mismo turno vuelve a mostrar todos los turnos
    if (shiftWorkLogs.shift?.id === row.id) {
      setShiftWorkLogs({ shift: null, loading: false, data: null })
      return
    }
    setShiftWorkLogs({ shift: row, loading: true, data: null })
    try {
      const response = await workLogs(row.id)
      setShiftWorkLogs({ shift: row, loading: false, data: response.data })
    } catch (error) {
      setShiftWorkLogs({ shift: null, loading: false, data: null })
      Toast.fire({
        icon: 'error',
        title:
          Object.values(error?.errors ?? {})?.[0]?.[0] ||
          error?.message ||
          'No se pudo consultar el trabajo del turno',
      })
    }
  }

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
      setShiftStops(
        (shift.settings?.stops ?? []).map((stop) => ({
          option: programmedStops.find((option) => option.value === stop.stop_id) ?? null,
          start_time: String(stop.start_time ?? '').slice(0, 5),
        })),
      )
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
      cancelButtonText: 'No, cancelar',
      reverseButtons: true,
      backdrop: `rgba(0,0,10,0.4)`,
    }).then(async (result) => {
      if (!result.isConfirmed) {
        Toast.fire({ icon: 'error', title: 'Acción cancelada' })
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
      confirmButtonText: 'Si, guardar',
      cancelButtonText: 'Cancelar',
    }).then(async (result) => {
      if (!result.isConfirmed) {
        Toast.fire({ icon: 'error', title: 'Acción cancelada' })
        return
      }
      try {
        const payload = {
          date: shiftForm.date,
          start_time: shiftForm.start_time,
          end_time: shiftForm.end_time,
          settings: {
            goal_hour: shiftForm.goal_hour || null,
            stops: shiftStops.map((stop) => ({
              stop_id: stop.option?.value ?? null,
              start_time: stop.start_time,
            })),
          },
          model_type: 'App\\Models\\Process',
          model_id: process.id,
        }
        const response = editing ? await update(editing.id, payload) : await store(payload)
        Toast.fire({ icon: 'success', title: response.message })
        closeModal()
        refresh()
      } catch (error) {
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
        const response = await findProcess(selected.value)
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
      confirmButtonText: 'Si, cambiar',
      cancelButtonText: 'Cancelar',
    })
    if (!result.isConfirmed) {
      Toast.fire({
        icon: 'error',
        title: 'Acción cancelada',
      })
      return false
    }
    setSelected(null)
    setShiftWorkLogs({ shift: null, loading: false, data: null })
    setCollection(null)
    setSelectedBrand(null)
    setSelectedCategory(null)
    setErrors({})
    dispath({
      type: 'DELETE_ERRORS',
    })
    dispath({
      type: 'DELETE_TECHNICAL_SHEETS',
    })
    setModified({})
  }

  useEffect(() => {
    if (!process) return
    setLoading(true)
    const handler = setTimeout(() => {
      all({ model_type: 'App\\Models\\Process', model_id: process.id })
    }, 500)
    return () => clearTimeout(handler)
  }, [process])

  const formatTime = (time) => {
    if (!time) return ''
    const [hours, minutes] = time.split(':')
    return `${hours % 12 || 12}:${minutes} ${hours >= 12 ? 'PM' : 'AM'}`
  }

  // Color del estado: por iniciar (azul), en curso (verde), terminado (gris), inactivo (rojo)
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
    return (
      <LoadingForm
        title="Cargando Información"
        subtitle="Un momento mientras se cargan las colecciones..."
      />
    )
  }

  return (
    <CCard className="mb-4 p-4 shadow-sm border-0 animate-fade-in">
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
              Eficiencia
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
              Selecciona el proceso de cual deseas consultar sus registros de eficiencia
            </span>
          </div>
        </div>
      </div>
      <div className="animate-fade-in px-4">
        {!selected ? (
          <>
            <div className="mb-3 animate-fade-in">
              <Select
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
              <FolderKanban size={60} strokeWidth={1.5} />
              <div className="mt-3 fw-semibold fs-5">Ningun proceso seleccionado</div>
              <div className="mt-2">Elige un proceso para comenzar la gestión</div>
            </div>
          </>
        ) : loadingProcess || !process ? (
          <div className="d-flex flex-column align-items-center text-center p-4 animate-fade-in">
            <CSpinner
              size="sm"
              style={{
                color: '#24247f',
                width: '24px',
                height: '24px',
                borderWidth: '3px',
              }}
            />
            <div className="d-flex flex-column text-start mt-4">
              <span
                className="font-montserrat small fw-bold"
                style={{ color: '#24247f', letterSpacing: '0.3px' }}
              >
                Cargando proceso...
              </span>
            </div>
          </div>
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
                  className="d-flex align-items-center gap-2 px-3 font-inter button-change-collection justify-content-center"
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
                  Agregar Programación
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
              <div
                style={{
                  border: '1px solid #DBDFE6',
                  borderRadius: '8px',
                  overflow: 'hidden',
                  backgroundColor: '#FFFFFF',
                }}
              >
                {loading ? (
                  <div className="d-flex flex-column align-items-center justify-content-center p-5">
                    <CSpinner
                      size="sm"
                      style={{
                        color: '#24247f',
                        width: '28px',
                        height: '28px',
                      }}
                    />

                    <span className="font-inter small fw-semibold mt-3 text-muted">
                      Cargando registros...
                    </span>
                  </div>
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
                      No se han registrado turnos para el proceso &quot;{process?.name}&quot;.
                      Cuando se registre una programación, aparecerá aquí.
                    </p>
                  </div>
                ) : (
                  <div className="table-responsive">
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
                            FECHA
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
                            HORA INICIO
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
                            HORA FIN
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
                            DURACIÓN HORAS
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
                        {/* Viendo los registros de un turno: solo queda ese turno en la tabla */}
                        {data.productivities
                          .filter(
                            (row) => !shiftWorkLogs.shift || row.id === shiftWorkLogs.shift.id,
                          )
                          .map((row) => (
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
                                    {row?.duration_hours}
                                  </span>
                                </div>
                              </td>
                              {process && process.settings.productivity_measurement === 'lots' && (
                                <td className="table-cell cell-width-160">
                                  <div className="d-flex align-items-center justify-content-center h-100">
                                    <span className="font-inter text-center table-input">
                                      {`${row?.settings?.goal_hour} UNIDADES`}
                                    </span>
                                  </div>
                                </td>
                              )}
                              <td className="table-cell cell-width-160">
                                <div className="d-flex align-items-center justify-content-center h-100">
                                  <span className="font-inter text-center table-input">
                                    {`${formatNumber(row?.goal_day)} UNIDADES`}
                                  </span>
                                </div>
                              </td>
                              <td className="table-cell cell-width-160">
                                <div className="d-flex align-items-center justify-content-center h-100">
                                  <span className="font-inter text-center table-input">
                                    {row?.date}
                                  </span>
                                </div>
                              </td>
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
                                  <AppTooltip
                                    content={
                                      shiftWorkLogs.shift?.id === row.id
                                        ? 'Ocultar registros de trabajo'
                                        : 'Ver registros de trabajo'
                                    }
                                    placement="top"
                                  >
                                    <button
                                      className="action-btn show-btn"
                                      disabled={!can('productivity.find')}
                                      onClick={() => handleShowWorkLogs(row)}
                                    >
                                      {shiftWorkLogs.shift?.id === row.id ? (
                                        <EyeOff size={18} strokeWidth={1.5} />
                                      ) : (
                                        <Eye size={18} strokeWidth={1.5} />
                                      )}
                                    </button>
                                  </AppTooltip>
                                  <AppTooltip content="Editar" placement="top">
                                    <button
                                      className="action-btn edit-btn"
                                      disabled={
                                        !!row.deleted_at ||
                                        row.status === 'Terminado' ||
                                        !can('productivity.find') ||
                                        !can('productivity.update')
                                      }
                                      onClick={() => handleEdit(row)}
                                    >
                                      <Pencil size={18} strokeWidth={1.5} />
                                    </button>
                                  </AppTooltip>
                                  {/* Desactivar: solo antes de que inicie */}
                                  {!row.deleted_at ? (
                                    <AppTooltip content="Desactivar" placement="top">
                                      <button
                                        className="action-btn delete-btn"
                                        disabled={
                                          row.status !== 'Por iniciar' ||
                                          !can('productivity.delete')
                                        }
                                        onClick={() => handleToggle(row)}
                                      >
                                        <Trash2 size={18} strokeWidth={1.5} />
                                      </button>
                                    </AppTooltip>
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
            </div>

            {/* Registros de trabajo del turno elegido con el ojito */}
            {shiftWorkLogs.shift && (
              <div className="mt-4 animate-fade-in">
                <div className="section-strip mb-3">
                  <span>REGISTROS DE TRABAJO</span>
                </div>
                <ShiftWorkLogs loading={shiftWorkLogs.loading} data={shiftWorkLogs.data} />
              </div>
            )}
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
        <CModalHeader style={{ borderBottom: '1px solid #E2E8F0', backgroundColor: '#F8FAFC' }}>
          <CModalTitle style={{ fontSize: '1.05rem', fontWeight: 700, color: '#0F172A' }}>
            {editing ? 'Editar turno' : 'Programar turno'}
          </CModalTitle>
        </CModalHeader>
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
                  <small className="font-inter fw-lighter">Dato Válido</small>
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
                    <small className="font-inter fw-lighter">Dato Válido</small>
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
                  <small className="font-inter fw-lighter">Dato Válido</small>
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
                  <small className="font-inter fw-lighter">Dato Válido</small>
                </div>
              </CFormFeedback>
            </div>
          </div>

          {/* Paradas programadas del turno (mismo diseño que las tablas de piezas y rollos de la orden):
              se descuentan solas de cada trabajo que las cruce */}
          <div className="bg-white border rounded-3 overflow-hidden mt-4 border-kanri">
            <div
              className="table-card-header px-3 py-2"
              style={{ borderBottom: '1px solid var(--kanri-gray-200)' }}
            >
              <div className="d-flex align-items-center gap-2">
                <div className="bg-white p-2 rounded shadow-sm">
                  <Timer className="text-kanri-red" size={18} />
                </div>
                <div className="d-flex flex-column">
                  <span
                    className="fw-semibold font-montserrat text-kanri-strong"
                    style={{ fontSize: '.88rem' }}
                  >
                    PARADAS PROGRAMADAS
                  </span>
                  <span className="font-inter fs-2xs text-kanri-muted">
                    Almuerzo, desayuno y demás paradas fijas del turno
                  </span>
                </div>
              </div>
              <div className="table-card-actions">
                <CButton
                  color="primary"
                  size="sm"
                  className="d-flex align-items-center gap-2 px-3 shadow-sm font-inter"
                  disabled={onlyEndTime}
                  onClick={() =>
                    setShiftStops((current) => [...current, { option: null, start_time: '' }])
                  }
                >
                  <Plus size={16} /> Agregar Fila
                </CButton>
              </div>
            </div>
            <div className="table-responsive">
              <table
                className="table align-middle mb-0 w-100"
                style={{ borderCollapse: 'separate', borderSpacing: 0 }}
              >
                <thead className="bg-kanri-gray-50">
                  <tr className="font-poppins">
                    <th
                      className="text-center align-middle"
                      style={{ ...thStyle, minWidth: '220px' }}
                    >
                      PARADA
                    </th>
                    <th
                      className="text-center align-middle"
                      style={{ ...thStyle, minWidth: '120px' }}
                    >
                      INICIO
                    </th>
                    <th
                      className="text-center align-middle"
                      style={{ ...thStyle, minWidth: '90px' }}
                    >
                      FIN
                    </th>
                    <th
                      className="text-center align-middle"
                      style={{ ...thStyle, minWidth: '90px' }}
                    >
                      ACCIONES
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {shiftStops.length ? (
                    shiftStops.map((stop, index) => {
                      const stopErrors = errors?.[`settings.stops.${index}.stop_id`]
                      const timeErrors = errors?.[`settings.stops.${index}.start_time`]
                      return (
                        <tr key={index}>
                          <td
                            className={`py-2 px-3 border-end border-light align-middle ${stopErrors ? 'table-cell-errors' : ''}`}
                          >
                            <div className="d-flex align-items-center gap-2">
                              <Select
                                options={programmedStops}
                                value={stop.option}
                                onChange={(option) => changeStop(index, { option })}
                                placeholder="Seleccione una parada"
                                isSearchable
                                isDisabled={onlyEndTime}
                                className="font-inter w-100 fs-xs"
                                menuPortalTarget={document.body}
                                menuPosition="fixed"
                                styles={getSelectStylesInsert({ isInvalid: !!stopErrors })}
                                aria-label="Parada programada"
                              />
                              {cellErrors(`stop-${index}`, stopErrors)}
                            </div>
                          </td>
                          <td
                            className={`py-2 px-3 border-end border-light align-middle ${timeErrors ? 'table-cell-errors' : ''}`}
                          >
                            <div className="d-flex align-items-center gap-2">
                              <CFormInput
                                size="sm"
                                type="time"
                                value={stop.start_time}
                                disabled={onlyEndTime}
                                onChange={(e) => changeStop(index, { start_time: e.target.value })}
                                className="table-input border-0 shadow-none px-2 py-2 font-inter w-100 custom-input text-center"
                                aria-label="Hora de inicio de la parada"
                              />
                              {cellErrors(`time-${index}`, timeErrors)}
                            </div>
                          </td>
                          <td className="py-2 px-3 border-end border-light align-middle text-center">
                            <span className="font-inter fw-semibold fs-sm">{stopEnd(stop)}</span>
                          </td>
                          <td className="py-2 px-3 border-light align-middle">
                            <div className="d-flex justify-content-center align-items-center h-100">
                              <AppTooltip content="Eliminar" placement="top" className="font-inter">
                                <button
                                  type="button"
                                  className="td-button-delete"
                                  disabled={onlyEndTime}
                                  onClick={() =>
                                    setShiftStops((current) =>
                                      current.filter((_, position) => position !== index),
                                    )
                                  }
                                >
                                  <Trash2 size={16} />
                                </button>
                              </AppTooltip>
                            </div>
                          </td>
                        </tr>
                      )
                    })
                  ) : (
                    <tr>
                      <td colSpan={4} className="font-inter p-3 text-center text-kanri-muted fs-sm">
                        Sin paradas programadas.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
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
            disabled={
              Object.entries(shiftForm).some(
                ([key, value]) =>
                  !value &&
                  (key !== 'goal_hour' || process?.settings?.productivity_measurement === 'lots'),
              ) || shiftStops.some((stop) => !stop.option || !stop.start_time)
            }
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
