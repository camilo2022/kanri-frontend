import { useEffect, useState } from 'react'
import { useSelector } from 'react-redux'
import { thStyle } from '@/components/StyleManagementCollection'
import { Toast } from '@/components/Toast'
import { IoMdArrowDropright } from 'react-icons/io'
import no_data from '../../../../assets/images/no-data.png'
import {
  Settings,
  Save,
  Trash2,
  X,
  Terminal,
  MessageSquare,
  ArrowLeftCircle,
  TextInitial,
  CirclePlus,
  Pencil,
  RotateCcw,
  ChevronsLeft,
  ChevronsRight,
  ChevronLeft,
  ChevronRight,
  BadgeCheck,
  BadgeAlert,
} from 'lucide-react'
import {
  CCol,
  CForm,
  CFormLabel,
  CFormInput,
  CCard,
  CButton,
  CRow,
  CFormSelect,
  CPagination,
  CPaginationItem,
  CFormFeedback,
  CSpinner,
} from '@coreui/react'
import AppTooltip from '@/components/AppTooltip'
import Swal from 'sweetalert2'
import LoadingForm from '@/components/LoadingForm'
import DataLoader from '@/components/DataLoader'

const Setting = ({ document_type, onChangeView, errors, loading, settings }) => {
  const saving = useSelector((state) => state.saving)
  const [validated, setValidated] = useState(false)
  const [showForm, setShowForm] = useState(false)
  const [aux, setAux] = useState({})
  const [edit, setEdit] = useState(false)
  const [rule, setRule] = useState({
    id: '',
    regex: '',
    message: '',
    created_at: '',
    updated_at: '',
    deleted_at: '',
  })
  const [perPage, setPerPage] = useState(5)
  const [page, setPage] = useState(1)
  const [current, setCurrent] = useState(1)
  const startIndex = (current - 1) * perPage
  const currentItems = document_type.settings?.validations?.slice(startIndex, startIndex + perPage)

  useEffect(() => {
    setAux(errors)
  }, [errors])

  const handleSubmit = async (rule) => {
    Swal.fire({
      title: 'Crear Validación',
      html: `<div style="font-size:14px">
                Se guardará la información de la validación en el sistema.<br/>
                <strong>¿Deseas continuar?</strong>
              </div>`,
      icon: 'question',
      showCancelButton: true,
      confirmButtonColor: '#3085d6',
      cancelButtonColor: '#d33',
      confirmButtonText: 'Sí, crear',
      cancelButtonText: 'Cancelar',
    }).then(async (result) => {
      if (result.isConfirmed) {
        try {
          const validations = document_type.settings?.validations || []
          let count = 1
          const ids = new Set(validations.map((v) => v.id))
          while (ids.has(count)) count++
          const data = {
            ...rule,
            id: count,
            created_at: new Date().toISOString(),
          }
          const updatedDocumentType = {
            ...document_type,
            settings: {
              ...document_type.settings,
              validations: [...validations, data],
            },
          }
          const response = await settings(document_type.id, updatedDocumentType)
          setValidated(true)
          Toast.fire({
            icon: 'success',
            title: response.message,
          })
          setTimeout(() => {
            setRule({
              id: '',
              regex: '',
              message: '',
              created_at: '',
              updated_at: '',
              deleted_at: '',
            })
            setShowForm(false)
            setValidated(false)
          }, 2510)
        } catch (error) {
          if (error?.offline) return
          setValidated(true)
        }
      } else {
        Toast.fire({
          icon: 'info',
          title: 'Acción cancelada',
        })
      }
    })
  }

  const handleSubmitEdit = async (rule) => {
    Swal.fire({
      title: 'Editar Validación',
      html: `<div style="font-size:14px">
                Se actualizara la información de la validación en el sistema.<br/>
                <strong>¿Deseas continuar?</strong>
              </div>`,
      icon: 'question',
      showCancelButton: true,
      confirmButtonColor: '#3085d6',
      cancelButtonColor: '#d33',
      confirmButtonText: 'Sí, actualizar',
      cancelButtonText: 'Cancelar',
    }).then(async (result) => {
      if (result.isConfirmed) {
        try {
          const updatedDocumentType = {
            ...document_type,
            settings: {
              ...document_type.settings,
              validations: document_type.settings.validations.map((v) =>
                v.id === rule.id
                  ? {
                      ...v,
                      regex: rule.regex,
                      message: rule.message,
                      updated_at: new Date().toISOString(),
                    }
                  : v,
              ),
            },
          }
          const response = await settings(document_type.id, updatedDocumentType)
          setValidated(true)
          document_type.settings.validations.find((v) => v.id === rule.id).regex = rule.regex
          Toast.fire({
            icon: 'success',
            title: response.message,
          })
          setTimeout(() => {
            setRule({
              id: '',
              regex: '',
              message: '',
              created_at: '',
              updated_at: '',
              deleted_at: '',
            })
            setEdit(false)
            setShowForm(false)
          }, 2510)
        } catch (error) {
          if (error?.offline) return
          setValidated(true)
        }
      } else {
        Toast.fire({
          icon: 'info',
          title: 'Acción cancelada',
        })
      }
    })
  }

  const handleSubmitDelete = async (rule) => {
    Swal.fire({
      title: '<span class="font-montserrat fw-bold swal-title-text">Desactivar Validación</span>',
      html: `
        <div class="font-inter swal-body-text">
          Se desactivará la validación <strong>${rule.message}</strong> en el sistema.<br/>
          <div class="mt-2 swal-emphasis">¿Deseas continuar?</div>
        </div>`,
      icon: 'warning',
      iconColor: '#f0dc2b',
      showCancelButton: true,
      buttonsStyling: false,
      customClass: {
        confirmButton: 'btn btn-danger px-4 py-2 mx-2 shadow-sm fw-bold font-poppins text-white',
        cancelButton: 'btn btn-light px-4 py-2 mx-2 shadow-sm fw-bold font-poppins',
        popup: 'rounded-4 border-0 shadow-lg',
      },
      confirmButtonText: 'Sí, desactivar',
      cancelButtonText: 'Cancelar',
      reverseButtons: true,
      backdrop: `rgba(0,0,10,0.4)`,
    }).then(async (result) => {
      if (result.isConfirmed) {
        try {
          const updatedDocumentType = {
            ...document_type,
            settings: {
              ...document_type.settings,
              validations: document_type.settings.validations.map((v) =>
                v.id === rule.id ? { ...v, deleted_at: new Date().toISOString() } : v,
              ),
            },
          }
          const response = await settings(document_type.id, updatedDocumentType)
          Toast.fire({
            icon: 'success',
            title: response.message,
          })
        } catch (error) {
          if (error?.offline) return
          setValidated(true)
        }
      } else {
        Toast.fire({
          icon: 'info',
          title: 'Acción cancelada',
        })
      }
    })
  }

  const handleSubmitRestore = async (rule) => {
    Swal.fire({
      title: '<span class="font-montserrat fw-bold swal-title-text">Activar Validación</span>',
      html: `
        <div class="font-inter swal-body-text">
          Se activará la validación <strong>${rule.message}</strong> en el sistema.<br/>
          <div class="mt-2 swal-emphasis">¿Deseas continuar?</div>
        </div>`,
      icon: 'warning',
      iconColor: '#f0dc2b',
      showCancelButton: true,
      buttonsStyling: false,
      customClass: {
        confirmButton: 'btn btn-success px-4 py-2 mx-2 shadow-sm fw-bold font-poppins text-white',
        cancelButton: 'btn btn-light px-4 py-2 mx-2 shadow-sm fw-bold font-poppins',
        popup: 'rounded-4 border-0 shadow-lg',
      },
      confirmButtonText: 'Sí, activar',
      cancelButtonText: 'Cancelar',
      reverseButtons: true,
      backdrop: `rgba(0,0,10,0.4)`,
    }).then(async (result) => {
      if (result.isConfirmed) {
        try {
          const updatedDocumentType = {
            ...document_type,
            settings: {
              ...document_type.settings,
              validations: document_type.settings.validations.map((v) =>
                v.id === rule.id ? { ...v, deleted_at: null } : v,
              ),
            },
          }
          const response = await settings(document_type.id, updatedDocumentType)
          Toast.fire({
            icon: 'success',
            title: response.message,
          })
        } catch (error) {
          if (error?.offline) return
          setValidated(true)
        }
      } else {
        Toast.fire({
          icon: 'info',
          title: 'Acción cancelada',
        })
      }
    })
  }

  const formattedData = currentItems?.map((setting) => {
    return {
      ...setting,
      acciones: (
        <div className="d-flex gap-2 justify-content-center">
          {!setting.deleted_at && (
            <AppTooltip content="Editar" placement="top">
              <button
                className="action-btn edit-btn"
                onClick={() => {
                  setValidated(false)
                  setAux({})
                  setEdit(true)
                  setRule({
                    id: setting.id,
                    regex: setting.regex,
                    message: setting.message,
                    created_at: setting.created_at,
                    updated_at: setting.updated_at,
                    deleted_at: setting.deleted_at,
                  })
                  setShowForm(true)
                }}
              >
                <Pencil size={18} strokeWidth={1.5} />
              </button>
            </AppTooltip>
          )}
          {setting.deleted_at === null ? (
            <AppTooltip content="Desactivar" placement="top">
              <button className="action-btn delete-btn" onClick={() => handleSubmitDelete(setting)}>
                <Trash2 size={18} strokeWidth={1.5} />
              </button>
            </AppTooltip>
          ) : (
            <AppTooltip content="Activar" placement="top">
              <button
                className="action-btn restore-btn"
                onClick={() => handleSubmitRestore(setting)}
              >
                <RotateCcw size={18} strokeWidth={1.5} />
              </button>
            </AppTooltip>
          )}
        </div>
      ),
    }
  })

  const columns = [
    {
      key: 'id',
      label: <div className="sortable-header text-center">#</div>,
    },
    {
      key: 'regex',
      label: <div className="sortable-header text-center">Regex</div>,
    },
    {
      key: 'message',
      label: <div className="sortable-header text-center">Mensaje</div>,
    },
    {
      key: 'acciones',
      label: <div className="sortable-header text-center">Acciones</div>,
    },
  ]

  const totalPages = Math.ceil(document_type.settings?.validations?.length / perPage) || 1
  const currentPage = page

  const getPages = () => {
    const pages = []
    const maxVisible = 5

    let start = Math.max(1, currentPage - Math.floor(maxVisible / 2))
    let end = start + maxVisible - 1

    if (end > totalPages) {
      end = totalPages
      start = Math.max(1, end - maxVisible + 1)
    }

    for (let i = start; i <= end; i++) {
      pages.push(i)
    }

    return { pages, start, end }
  }

  const { pages, start, end } = getPages()

  if (!document_type) {
    return (
      <LoadingForm
        title="Cargando información"
        subtitle="Un momento mientras se carga la información..."
        height="400px"
      />
    )
  }

  return (
    <div className="animate-fade-in">
      <CCard className="mb-4 p-3 shadow-sm border-0">
        <div className="d-flex flex-wrap align-items-center justify-content-between gap-2">
          <div className="d-flex align-items-center">
            <IoMdArrowDropright className="text-kanri-red" size={35} />
            <span className="fw-bold fs-5 font-montserrat">Información del Tipo de Documento</span>
          </div>
          <CButton
            className="d-flex align-items-center gap-2 font-poppins btn-primary-revolve me-2"
            onClick={() => {
              onChangeView({ name: 'list', title: 'Listar Tipos de Documentos' })
            }}
          >
            <ArrowLeftCircle size={16} /> Volver
          </CButton>
        </div>
        <CRow>
          <CCol md={12}>
            <CForm className="row g-3 needs-validation px-0 py-3 p-md-4" onSubmit={handleSubmit}>
              <CCol md={4}>
                <CFormLabel
                  htmlFor="field-name"
                  className="d-flex gap-2 font-inter align-items-center"
                >
                  <TextInitial size={15} /> Nombre
                </CFormLabel>
                <CFormInput
                  id="field-name"
                  type="text"
                  name="name"
                  value={document_type?.name}
                  disabled
                  className="font-montserrat custom-input"
                />
              </CCol>
              <CCol md={8}>
                <CFormLabel
                  htmlFor="field-email"
                  className="d-flex gap-2 font-inter align-items-center"
                >
                  <TextInitial size={15} /> Descripción
                </CFormLabel>
                <CFormInput
                  id="field-email"
                  type="text"
                  name="email"
                  value={document_type?.description || ''}
                  disabled
                  className="font-montserrat custom-input"
                />
              </CCol>
            </CForm>
          </CCol>
          <CCol md={12}>
            <div className="mb-4 mt-3 px-0 px-md-4">
              <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-4">
                <h6 className="m-0 fw-bold d-flex align-items-center gap-2 font-poppins">
                  <span style={{ position: 'relative', width: 20, height: 20 }}>
                    <Settings className="text-kanri-red" size={18} />
                    <Settings
                      size={10}
                      style={{ position: 'absolute', bottom: -4, right: -5, color: '#7B1E3A' }}
                    />
                  </span>
                  Configuración de Validaciones
                </h6>
                {!showForm && (
                  <CButton
                    variant="outline"
                    className="me-2 font-poppins btn-primary-dark btn-sm rounded-2"
                    onClick={() => {
                      setShowForm(true)
                      setValidated(false)
                      setRule({
                        id: '',
                        regex: '',
                        message: '',
                        created_at: '',
                        updated_at: '',
                        deleted_at: '',
                      })
                    }}
                  >
                    <CirclePlus size={16} /> Agregar Validación
                  </CButton>
                )}
              </div>
              {showForm && (
                <div className="position-relative p-3 border rounded-3 mb-5 mt-3 animate-fade-in">
                  <div className="position-absolute bg-white px-2 d-flex align-items-center gap-2 fw-bold font-montserrat section-legend-pos fs-xs tracking-wide text-kanri-accent z-1">
                    DATOS REGLA DE VALIDACIÓN
                  </div>
                  <CButton
                    size="sm"
                    color="light"
                    onClick={() => {
                      setShowForm(false)
                      setValidated(false)
                      setAux({})
                    }}
                    className="position-absolute d-flex align-items-center justify-content-center p-1 size-24 rounded-circle border border-kanri bg-kanri-surface"
                    style={{ top: '-12px', right: '10px' }}
                  >
                    <X size={14} color="#64748b" />
                  </CButton>
                  <CCol md={12} className="row g-3 justify-content-center">
                    <CCol md={4} sm={12}>
                      <CFormLabel
                        htmlFor="field-name-2"
                        className="d-flex gap-2 small font-inter align-items-center"
                      >
                        <Terminal size={15} /> Expresión Regular (Regex)
                      </CFormLabel>
                      <CFormInput
                        id="field-name-2"
                        type="text"
                        name="name"
                        size="sm"
                        placeholder="Ej: ^[a-zA-Z]+$"
                        value={rule.regex}
                        onChange={(e) => setRule({ ...rule, regex: e.target.value })}
                        invalid={Object.keys(aux.errors || {}).some((key) =>
                          key.endsWith('.regex'),
                        )}
                        valid={
                          !Object.keys(aux.errors || {}).some((key) => key.endsWith('.regex')) &&
                          rule.regex !== '' &&
                          validated
                        }
                        className="font-montserrat custom-input"
                      />
                      <CFormFeedback invalid>
                        {Object.entries(aux?.errors || {})
                          .filter(([key]) => key.endsWith('.regex'))
                          .map(([key, values]) =>
                            values.map((error, i) => (
                              <div className="d-flex align-items-center gap-1">
                                <BadgeAlert size={13} />
                                <small key={key + i} className="font-inter">
                                  {error}
                                </small>
                              </div>
                            )),
                          )}
                      </CFormFeedback>
                      <CFormFeedback valid>
                        <div className="d-flex align-items-center gap-1">
                          <BadgeCheck size={13} />
                          <small className="font-inter">Dato válido</small>
                        </div>
                      </CFormFeedback>
                    </CCol>
                    <CCol md={6} sm={12}>
                      <CFormLabel
                        htmlFor="field-name-3"
                        className="d-flex gap-2 small font-inter align-items-center"
                      >
                        <MessageSquare size={14} /> Mensaje de Error
                      </CFormLabel>
                      <CFormInput
                        id="field-name-3"
                        type="text"
                        name="name"
                        size="sm"
                        placeholder="Ej: Formato inválido"
                        value={rule.message}
                        onChange={(e) => setRule({ ...rule, message: e.target.value })}
                        invalid={Object.keys(aux.errors || {}).some((key) =>
                          key.endsWith('.message'),
                        )}
                        valid={
                          !Object.keys(aux.errors || {}).some((key) => key.endsWith('.message')) &&
                          rule.message !== '' &&
                          validated
                        }
                        className="font-montserrat custom-input"
                      />
                      <CFormFeedback invalid>
                        {Object.entries(aux?.errors || {})
                          .filter(([key]) => key.endsWith('.message'))
                          .map(([key, values]) =>
                            values.map((error, i) => (
                              <div className="d-flex align-items-center gap-1">
                                <BadgeAlert size={13} />
                                <small key={key + i} className="font-inter">
                                  {error}
                                </small>
                              </div>
                            )),
                          )}
                      </CFormFeedback>
                      <CFormFeedback valid>
                        <div className="d-flex align-items-center gap-1">
                          <BadgeCheck size={13} />
                          <small className="font-inter">Dato válido</small>
                        </div>
                      </CFormFeedback>
                    </CCol>
                    <CCol
                      md={1}
                      sm={6}
                      className="d-flex align-items-end"
                      style={{ marginTop: '0px', height: '75px' }}
                    >
                      <CButton
                        className="d-flex btn-sm align-items-center gap-2 font-poppins  btn-primary-add"
                        type="submit"
                        onClick={() => (edit ? handleSubmitEdit(rule) : handleSubmit(rule))}
                        disabled={saving}
                      >
                        {saving ? <CSpinner size="sm" /> : <Save size={16} />} Guardar
                      </CButton>
                    </CCol>
                  </CCol>
                </div>
              )}
              <div className="bg-white border rounded-3 overflow-hidden border-kanri mb-4">
                <div className="table-responsive">
                  <table className="table table-hover align-middle mb-0 text-center font-inter grid-table-management">
                    <thead>
                      <tr className="font-poppins">
                        {columns.map((col) => (
                          <th
                            key={col.key}
                            className="text-center align-middle text-uppercase"
                            style={thStyle}
                          >
                            {col.label}
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {loading ? (
                        <tr>
                          <td colSpan={columns.length} className="py-5 border-0">
                            <DataLoader />
                          </td>
                        </tr>
                      ) : formattedData?.length > 0 ? (
                        formattedData.map((item, index) => (
                          <tr
                            key={item.id}
                            className="list-row-fade"
                            style={{ animationDelay: `${Math.min(index, 15) * 25}ms` }}
                          >
                            {columns.map((col) => (
                              <td key={col.key} className="table-cell text-center">
                                {item[col.key]}
                              </td>
                            ))}
                          </tr>
                        ))
                      ) : (
                        <tr>
                          <td colSpan={columns.length} className="text-muted p-4">
                            <img src={no_data} className="img-fluid empty-state-img" />
                            <br />
                            No hay datos para mostrar
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
              <div className="list-footer font-poppins">
                <div className="d-flex align-items-center gap-2 text-muted small">
                  Ver
                  <CFormSelect
                    aria-label="Registros por página"
                    className="per-page-select"
                    size="sm"
                    value={perPage}
                    onChange={(e) => setPerPage(e.target.value)}
                  >
                    <option value="5">5</option>
                    <option value="10">10</option>
                    <option value="15">15</option>
                  </CFormSelect>
                  registros por página
                </div>
                <CPagination size="sm" aria-label="Navegación de páginas">
                  <CPaginationItem
                    aria-label="Primera página"
                    disabled={currentPage === 1}
                    onClick={() => setPage(1)}
                  >
                    <ChevronsLeft size={14} />
                  </CPaginationItem>
                  <CPaginationItem
                    aria-label="Página anterior"
                    disabled={currentPage === 1}
                    onClick={() => {
                      setPage(currentPage - 1)
                      setCurrent(currentPage - 1)
                    }}
                  >
                    <ChevronLeft size={14} />
                  </CPaginationItem>
                  {start > 1 && <CPaginationItem disabled>...</CPaginationItem>}
                  {pages.map((p) => (
                    <CPaginationItem
                      className="cursor-pointer"
                      key={p}
                      aria-label={`Página ${p}`}
                      active={p === currentPage}
                      onClick={() => {
                        setPage(p)
                        setCurrent(p)
                      }}
                    >
                      {p}
                    </CPaginationItem>
                  ))}
                  {end < totalPages && <CPaginationItem disabled>...</CPaginationItem>}
                  <CPaginationItem
                    aria-label="Página siguiente"
                    disabled={currentPage === totalPages}
                    onClick={() => {
                      setPage(currentPage + 1)
                      setCurrent(currentPage + 1)
                    }}
                  >
                    <ChevronRight size={14} />
                  </CPaginationItem>
                  <CPaginationItem
                    aria-label="Última página"
                    disabled={currentPage === totalPages}
                    onClick={() => setPage(totalPages)}
                  >
                    <ChevronsRight size={14} />
                  </CPaginationItem>
                </CPagination>
              </div>
            </div>
          </CCol>
        </CRow>
      </CCard>
    </div>
  )
}

export default Setting
