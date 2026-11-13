import { useEffect, useState } from 'react'
import {
  CCard,
  CRow,
  CCol,
  CButton,
  CForm,
  CFormLabel,
  CFormInput,
  CPagination,
  CPaginationItem,
  CFormSelect,
} from '@coreui/react'
import { IoMdArrowDropright } from 'react-icons/io'
import {
  ShieldCheck,
  ArrowLeftCircle,
  TextInitial,
  ChevronUp,
  ChevronDown,
  ChevronsLeft,
  Search,
  ChevronsRight,
  ChevronLeft,
  ChevronRight,
  FileText,
} from 'lucide-react'
import { Toast } from '@/components/Toast'
import LoadingForm from '@/components/LoadingForm'
import { thStyle } from '@/components/StyleManagementCollection'

const Show = ({ role, loading, onChangeView, errors, permissions = [], allPermissions }) => {
  const [params, setParams] = useState({
    role_id: '',
    search: '',
    per_page: 10,
    page: 1,
    column: 'id',
    dir: 'asc',
  })
  const [searchInput, setSearchInput] = useState('')

  useEffect(() => {
    if (!role) return
    params.role_id = role.id

    const handler = setTimeout(() => {
      const currentParams = { ...params, search: searchInput }
      allPermissions(currentParams)
    }, 500)

    return () => clearTimeout(handler)
  }, [searchInput, role, params.page, params.per_page, params.column, params.dir])

  useEffect(() => {
    if (Object.keys(errors).length !== 0) {
      Toast.fire({
        icon: 'error',
        title: errors.message,
      })
    }
  }, [errors])

  const handleSort = (column) => {
    setParams((prev) => ({
      ...prev,
      column: column,
      dir: prev.column === column && prev.dir === 'asc' ? 'desc' : 'asc',
    }))
  }

  const columns = [
    {
      key: 'name',
      label: (
        <div className="sortable-header text-center" onClick={() => handleSort('name')}>
          Nombre{' '}
          {params.column === 'name' &&
            (params.dir === 'asc' ? <ChevronUp size={14} /> : <ChevronDown size={14} />)}
        </div>
      ),
    },
    {
      key: 'title',
      label: (
        <div className="sortable-header text-center" onClick={() => handleSort('title')}>
          Titulo{' '}
          {params.column === 'title' &&
            (params.dir === 'asc' ? <ChevronUp size={14} /> : <ChevronDown size={14} />)}
        </div>
      ),
    },
    {
      key: 'description',
      label: (
        <div className="sortable-header text-center" onClick={() => handleSort('description')}>
          Descripción{' '}
          {params.column === 'description' &&
            (params.dir === 'asc' ? <ChevronUp size={14} /> : <ChevronDown size={14} />)}
        </div>
      ),
    },
  ]

  const totalPages = permissions?.meta?.pagination?.total_pages || 1
  const currentPage = params.page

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

  if (!role) {
    return (
      <LoadingForm
        title="Cargando formulario"
        subtitle="Un momento mientras se carga la información de la persona..."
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
            <span className="fw-bold fs-5 font-montserrat">Detalles del Rol</span>
          </div>
          <CButton
            className="d-flex align-items-center gap-2 font-poppins btn-primary-revolve me-2"
            onClick={() => {
              onChangeView({ name: 'list', title: 'Listar Usuarios', user: null })
            }}
          >
            <ArrowLeftCircle size={16} /> Volver
          </CButton>
        </div>
        <CRow>
          <CCol md={12}>
            <CForm className="row g-3 needs-validation px-0 py-3 p-md-4">
              <CCol md={6}>
                <CFormLabel className="d-flex gap-2 font-inter align-items-center">
                  <TextInitial size={15} />
                  Nombre
                </CFormLabel>
                <CFormInput
                  type="text"
                  name="name"
                  value={role?.name || ''}
                  disabled
                  className="font-montserrat"
                />
              </CCol>
              <CCol md={6}>
                <CFormLabel className="d-flex gap-2 font-inter align-items-center">
                  <TextInitial size={15} />
                  Título
                </CFormLabel>
                <CFormInput
                  type="text"
                  name="title"
                  value={role?.title || ''}
                  disabled
                  className="font-montserrat"
                />
              </CCol>
              <CCol md={12}>
                <CFormLabel className="d-flex gap-2 font-inter align-items-center">
                  <TextInitial size={15} />
                  Descripción
                </CFormLabel>
                <CFormInput
                  type="text"
                  name="description"
                  value={role?.description || ''}
                  disabled
                  className="font-montserrat"
                />
              </CCol>
            </CForm>
          </CCol>
          <CCol md={12} className="mb-4">
            <div className="mb-4 mt-3 px-0 px-md-4">
              <div className="list-header mb-3">
                <h6 className="mb-0 fw-bold d-flex align-items-center gap-2 font-poppins">
                  <ShieldCheck className="text-kanri-red" size={18} />
                  Permisos
                </h6>
              </div>

              {!Array.isArray(permissions.permissions) ? (
                <div className="text-center">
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
                </div>
              ) : permissions.permissions.length === 0 ? (
                <tr>
                  <td colSpan="4" className="text-center">
                    No hay permisos para este rol
                  </td>
                </tr>
              ) : (
                <>
                  <div className="list-summary">
                    <div className="list-header-search">
                      <Search size={15} className="list-header-search-icon" />
                      <CFormInput
                        className="font-inter"
                        placeholder="Buscar permiso..."
                        value={searchInput}
                        onChange={(e) => setSearchInput(e.target.value)}
                      />
                    </div>
                    <small className="text-muted font-inter">
                      {permissions?.meta?.pagination?.total
                        ? `Mostrando ${(currentPage - 1) * Number(params.per_page) + 1}–${Math.min(
                            currentPage * Number(params.per_page),
                            permissions.meta.pagination.total,
                          )} de ${permissions.meta.pagination.total} permisos`
                        : 'Sin registros'}
                    </small>
                  </div>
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
                          ) : permissions?.permissions?.length > 0 ? (
                            permissions.permissions.map((item, index) => (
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
                        value={params.per_page}
                        onChange={(e) =>
                          setParams({ ...params, per_page: e.target.value, page: 1 })
                        }
                      >
                        <option value="10">10</option>
                        <option value="50">50</option>
                        <option value="100">100</option>
                      </CFormSelect>
                      registros por página
                    </div>
                    <CPagination size="sm" aria-label="Navegación de páginas">
                      <CPaginationItem
                        disabled={currentPage === 1}
                        onClick={() => setParams((prev) => ({ ...prev, page: 1 }))}
                      >
                        <ChevronsLeft size={14} />
                      </CPaginationItem>
                      <CPaginationItem
                        disabled={currentPage === 1}
                        onClick={() => setParams((prev) => ({ ...prev, page: prev.page - 1 }))}
                      >
                        <ChevronLeft size={14} />
                      </CPaginationItem>
                      {start > 1 && <CPaginationItem disabled>...</CPaginationItem>}
                      {pages.map((p) => (
                        <CPaginationItem
                          className="cursor-pointer"
                          key={p}
                          active={p === currentPage}
                          onClick={() => setParams((prev) => ({ ...prev, page: p }))}
                        >
                          {p}
                        </CPaginationItem>
                      ))}
                      {end < totalPages && <CPaginationItem disabled>...</CPaginationItem>}
                      <CPaginationItem
                        disabled={currentPage === totalPages}
                        onClick={() => setParams((prev) => ({ ...prev, page: prev.page + 1 }))}
                      >
                        <ChevronRight size={14} />
                      </CPaginationItem>
                      <CPaginationItem
                        disabled={currentPage === totalPages}
                        onClick={() => setParams((prev) => ({ ...prev, page: totalPages }))}
                      >
                        <ChevronsRight size={14} />
                      </CPaginationItem>
                    </CPagination>
                  </div>
                </>
              )}
            </div>
          </CCol>
        </CRow>
      </CCard>
    </div>
  )
}

export default Show
