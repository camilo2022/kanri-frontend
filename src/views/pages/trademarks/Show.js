import { useEffect, useState } from 'react'
import { useSelector } from 'react-redux'
import { Toast } from '@/components/Toast'
import { IoMdArrowDropright } from 'react-icons/io'
import no_data from '../../../assets/images/no-data.png'
import {
  Settings,
  Trash2,
  ArrowLeftCircle,
  TextInitial,
  CirclePlus,
  Pencil,
  RotateCcw,
  ChevronsLeft,
  ChevronsRight,
  ChevronLeft,
  ChevronRight,
  FileText,
  PencilRuler,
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
  CFormSwitch,
} from '@coreui/react'
import AppTooltip from '@/components/AppTooltip'
import Swal from 'sweetalert2'
import LoadingForm from '@/components/LoadingForm'
import { thStyle } from '@/components/StyleManagementCollection'
import ModalValidationRule from '@/components/ModalValidationRule'

const Show = ({
  trademark,
  onChangeView,
  errors,
  loading,
  setting,
  loadingSizes,
  sizes = [],
  assign,
  remove,
}) => {
  const saving = useSelector((state) => state.saving)
  const user_active = useSelector((state) => state.user)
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
  const currentItems = trademark.settings?.validations?.slice(startIndex, startIndex + perPage)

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
      confirmButtonText: 'Si, crear',
      cancelButtonText: 'Cancelar',
    }).then(async (result) => {
      if (result.isConfirmed) {
        try {
          const validations = trademark.settings?.validations || []
          let count = 1
          const ids = new Set(validations.map((v) => Number(v.id)))
          while (ids.has(count)) count++
          const data = {
            ...rule,
            id: count,
            created_at: new Date().toISOString(),
          }
          const updatedTrademark = {
            ...trademark,
            settings: {
              ...trademark.settings,
              validations: [...validations, data],
            },
          }
          const response = await setting(trademark.id, updatedTrademark)
          Toast.fire({
            icon: 'success',
            title: response.message,
          })
          setRule({
            id: '',
            regex: '',
            message: '',
            created_at: '',
            updated_at: '',
            deleted_at: '',
          })
          setShowForm(false)
        } catch (error) {}
      } else {
        Toast.fire({
          icon: 'error',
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
      confirmButtonText: 'Si, actualizar',
      cancelButtonText: 'Cancelar',
    }).then(async (result) => {
      if (result.isConfirmed) {
        try {
          const updatedTrademark = {
            ...trademark,
            settings: {
              ...trademark.settings,
              validations: trademark.settings.validations.map((v) =>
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
          const response = await setting(trademark.id, updatedTrademark)
          trademark.settings.validations.find((v) => v.id === rule.id).regex = rule.regex
          Toast.fire({
            icon: 'success',
            title: response.message,
          })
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
        } catch (error) {}
      } else {
        Toast.fire({
          icon: 'error',
          title: 'Acción cancelada',
        })
      }
    })
  }

  const handleSubmitDelete = async (rule) => {
    Swal.fire({
      title: 'Desactivar Validación',
      html: `<div style="font-size:14px">
                Se desactivara la validación ${rule.regex} en el sistema.<br/>
                <strong>¿Deseas continuar?</strong>
              </div>`,
      icon: 'question',
      showCancelButton: true,
      confirmButtonColor: '#3085d6',
      cancelButtonColor: '#d33',
      confirmButtonText: 'Si, desactivar',
      cancelButtonText: 'Cancelar',
    }).then(async (result) => {
      if (result.isConfirmed) {
        try {
          const updatedTrademark = {
            ...trademark,
            settings: {
              ...trademark.settings,
              validations: trademark.settings.validations.map((v) =>
                v.id === rule.id ? { ...v, deleted_at: new Date().toISOString() } : v,
              ),
            },
          }
          const response = await setting(trademark.id, updatedTrademark)
          Toast.fire({
            icon: 'success',
            title: response.message,
          })
        } catch (error) {}
      } else {
        Toast.fire({
          icon: 'error',
          title: 'Acción cancelada',
        })
      }
    })
  }

  const handleSubmitRestore = async (rule) => {
    Swal.fire({
      title: 'Activar Validación',
      html: `<div style="font-size:14px">
                Se activara la validación ${rule.regex} en el sistema.<br/>
                <strong>¿Deseas continuar?</strong>
              </div>`,
      icon: 'question',
      showCancelButton: true,
      confirmButtonColor: '#3085d6',
      cancelButtonColor: '#d33',
      confirmButtonText: 'Si, activar',
      cancelButtonText: 'Cancelar',
    }).then(async (result) => {
      if (result.isConfirmed) {
        try {
          const updatedTrademark = {
            ...trademark,
            settings: {
              ...trademark.settings,
              validations: trademark.settings.validations.map((v) =>
                v.id === rule.id ? { ...v, deleted_at: null } : v,
              ),
            },
          }
          const response = await setting(trademark.id, updatedTrademark)
          Toast.fire({
            icon: 'success',
            title: response.message,
          })
        } catch (error) {}
      } else {
        Toast.fire({
          icon: 'error',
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
          {!setting.deleted_at || setting.deleted_at === null ? (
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

  const totalPages = Math.ceil(trademark.settings?.validations?.length / perPage) || 1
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

  if (!(trademark && Object.values(sizes).length > 0)) {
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
      <ModalValidationRule
        visible={showForm}
        rule={rule}
        errors={aux?.errors}
        saving={saving}
        onClose={() => {
          setShowForm(false)
          setAux({})
        }}
        onSubmit={({ regex, message }) => {
          const next = { ...rule, regex, message }
          setRule(next)
          return edit ? handleSubmitEdit(next) : handleSubmit(next)
        }}
      />
      <CCard className="mb-4 p-3 shadow-sm border-0">
        <div className="d-flex flex-wrap align-items-center justify-content-between gap-2">
          <div className="d-flex align-items-center">
            <IoMdArrowDropright className="text-kanri-red" size={35} />
            <span className="fw-bold fs-5 font-montserrat">Información de la Marca</span>
          </div>
          <CButton
            className="d-flex align-items-center gap-2 font-poppins btn-primary-revolve me-2"
            onClick={() => {
              onChangeView({ name: 'list', title: 'Listar Marcas' })
            }}
          >
            <ArrowLeftCircle size={16} /> Volver
          </CButton>
        </div>
        <CRow>
          <CCol md={12}>
            <CForm className="row g-3 needs-validation px-0 py-3 p-md-4" onSubmit={handleSubmit}>
              <CCol md={4}>
                <CFormLabel className="d-flex gap-2 font-inter align-items-center">
                  <TextInitial size={15} /> Nombre
                </CFormLabel>
                <CFormInput
                  type="text"
                  name="name"
                  value={trademark?.name}
                  disabled
                  className="font-montserrat custom-input"
                />
              </CCol>
              <CCol md={8}>
                <CFormLabel className="d-flex gap-2 font-inter align-items-center">
                  <TextInitial size={15} /> Descripción
                </CFormLabel>
                <CFormInput
                  type="text"
                  name="email"
                  value={trademark?.description || ''}
                  disabled
                  className="font-montserrat custom-input"
                />
              </CCol>
            </CForm>
          </CCol>
          <CCol md={12}>
            <div className="mb-3 mt-3 px-4">
              <h6 className="mb-3 fw-bold d-flex align-items-center gap-2 font-poppins">
                <PencilRuler className="text-kanri-red" size={18} />
                Tallas Asociadas
              </h6>
              <div className="bg-white border rounded-3 overflow-hidden border-kanri">
                <div className="table-responsive">
                  <table className="table table-hover align-middle mb-0 text-center font-inter grid-table-management">
                    <thead>
                      <tr className="font-poppins">
                        <th
                          className="text-center align-middle text-uppercase w-30"
                          style={thStyle}
                        >
                          Nombre
                        </th>
                        <th
                          className="text-center align-middle text-uppercase w-50"
                          style={thStyle}
                        >
                          Descripción
                        </th>
                        <th
                          className="text-center align-middle text-uppercase w-20"
                          style={thStyle}
                        >
                          Asociada
                        </th>
                      </tr>
                    </thead>
                    <tbody>
                      {loadingSizes ? (
                        <tr>
                          <td colSpan={3} className="py-5 border-0">
                            <div className="d-flex flex-column align-items-center justify-content-center">
                              <div className="data-loader-container mb-3">
                                <div className="radar-circle"></div>
                                <div className="radar-scanner"></div>
                                <FileText size={30} className="text-primary radar-icon" />
                              </div>
                              <div className="loader-text-wrapper">
                                <span className="loader-text">Cargando Datos...</span>
                              </div>
                              <div className="loader-dots">
                                <span></span>
                                <span></span>
                                <span></span>
                              </div>
                            </div>
                          </td>
                        </tr>
                      ) : Array.isArray(sizes?.sizes) && sizes?.sizes.length > 0 ? (
                        sizes?.sizes.map((size, index) => (
                          <tr
                            key={size.id}
                            className="list-row-fade"
                            style={{ animationDelay: `${Math.min(index, 15) * 25}ms` }}
                          >
                            <td className="table-cell text-center fw-semibold">{size.name}</td>
                            <td className="table-cell text-center text-muted">
                              {size.description}
                            </td>
                            <td className="table-cell text-center">
                              <div className="d-flex justify-content-center">
                                <CFormSwitch
                                  disabled={
                                    !user_active?.permissions.some(
                                      (p) => p.name === 'trademarks.size.assign',
                                    ) ||
                                    !user_active?.permissions.some(
                                      (p) => p.name === 'trademarks.size.remove',
                                    )
                                  }
                                  id={`size-${size.id}`}
                                  size="lg"
                                  checked={trademark?.sizes?.some((p) => p.id === size.id)}
                                  onChange={async () => {
                                    trademark?.sizes?.some((p) => p.id === size.id)
                                      ? remove(trademark.id, size.id)
                                      : assign(trademark.id, size.id)
                                  }}
                                />
                              </div>
                            </td>
                          </tr>
                        ))
                      ) : (
                        <tr>
                          <td colSpan={3} className="text-muted p-4 text-center">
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
            </div>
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
                <CButton
                  variant="outline"
                  className="me-2 font-poppins btn-primary-dark btn-sm rounded-2"
                  onClick={() => {
                    setEdit(false)
                    setAux({})
                    setRule({
                      id: '',
                      regex: '',
                      message: '',
                      created_at: '',
                      updated_at: '',
                      deleted_at: '',
                    })
                    setShowForm(true)
                  }}
                >
                  <CirclePlus size={16} /> Agregar Validación
                </CButton>
              </div>
              <div className="bg-white border rounded-3 overflow-hidden border-kanri mb-3">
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
                            <div className="d-flex flex-column align-items-center justify-content-center">
                              <div className="data-loader-container mb-3">
                                <div className="radar-circle"></div>
                                <div className="radar-scanner"></div>
                                <FileText size={30} className="text-primary radar-icon" />
                              </div>
                              <div className="loader-text-wrapper">
                                <span className="loader-text">Cargando Datos...</span>
                              </div>
                              <div className="loader-dots">
                                <span></span>
                                <span></span>
                                <span></span>
                              </div>
                            </div>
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
                  <CPaginationItem disabled={currentPage === 1} onClick={() => setPage(1)}>
                    <ChevronsLeft size={14} />
                  </CPaginationItem>
                  <CPaginationItem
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
                    disabled={currentPage === totalPages}
                    onClick={() => {
                      setPage(currentPage + 1)
                      setCurrent(currentPage + 1)
                    }}
                  >
                    <ChevronRight size={14} />
                  </CPaginationItem>
                  <CPaginationItem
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

export default Show
