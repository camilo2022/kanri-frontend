import { useState } from 'react'
import {
  CCard,
  CFormInput,
  CPagination,
  CPaginationItem,
  CFormSelect,
  CButton,
} from '@coreui/react'
import AppTooltip from '@/components/AppTooltip'
import AuditTimelineButton from '@/components/AuditTimelineButton'
import { IoMdArrowDropright } from 'react-icons/io'
import { useEffect } from 'react'
import {
  Pencil,
  Trash2,
  RotateCcw,
  ChevronUp,
  ChevronDown,
  CirclePlus,
  ChevronsLeft,
  ChevronsRight,
  ChevronLeft,
  ChevronRight,
  FileText,
  ArrowLeftCircle,
  FolderCog,
  Search,
  FolderOpen,
} from 'lucide-react'
import no_data from '../../../../assets/images/no-data.png'
import Swal from 'sweetalert2'
import { Toast } from '@/components/Toast'
import { useSelector } from 'react-redux'
import { thStyle } from '@/components/StyleManagementCollection'
import LoadingForm from '@/components/LoadingForm'

export const List = ({
  data,
  loading,
  fetchDocumentTypes,
  onChangeView,
  deleteDocumentType,
  restore,
  errors,
  person_type,
}) => {
  const user_active = useSelector((state) => state.user)
  const [params, setParams] = useState({
    search: '',
    per_page: 10,
    page: 1,
    column: 'id',
    dir: 'asc',
    with_trashed: true,
  })
  const [searchInput, setSearchInput] = useState('')

  useEffect(() => {
    if (!person_type) return
    const handler = setTimeout(() => {
      const currentParams = { ...params, search: searchInput }
      person_type && fetchDocumentTypes(person_type?.id, currentParams)
    }, 500)

    return () => clearTimeout(handler)
  }, [params.page, person_type, params.per_page, params.column, params.dir, params.search])

  useEffect(() => {
    const handler = setTimeout(() => {
      setParams((prev) => ({
        ...prev,
        search: searchInput,
        page: 1,
      }))
    }, 500)

    return () => clearTimeout(handler)
  }, [searchInput])

  useEffect(() => {
    if (Object.keys(errors).length !== 0) {
      Toast.fire({
        icon: 'error',
        title: errors.message,
      })
    }
  }, [errors])

  const handleConfirmDelete = (document_type) => {
    Swal.fire({
      title:
        '<span class="font-montserrat fw-bold swal-title-text">Desactivar Tipo de Documento</span>',
      html: `
        <div class="font-inter swal-body-text">
          Estás a punto de desactivar el tipo de documento <strong>${document_type.name}</strong>.<br/>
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
      cancelButtonText: 'No, cancelar',
      reverseButtons: true,
      backdrop: `rgba(0,0,10,0.4)`,
    }).then(async (result) => {
      if (result.isConfirmed) {
        try {
          await deleteDocumentType(document_type.id)
          fetchDocumentTypes(person_type?.id, params)
          Toast.fire({
            icon: 'success',
            title: 'Tipo de Documento desactivado con exito',
          })
        } catch (error) {
          console.error(error)
        }
      } else {
        Toast.fire({
          icon: 'error',
          title: 'Acción cancelada',
        })
      }
    })
  }

  const handleConfirmRestore = (document_type) => {
    Swal.fire({
      title:
        '<span class="font-montserrat fw-bold swal-title-text">Activar Tipo de Documento</span>',
      html: `
        <div class="font-inter swal-body-text">
          Estás a punto de activar el tipo de documento <strong>${document_type.name}</strong>.<br/>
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
      cancelButtonText: 'No, cancelar',
      reverseButtons: true,
      backdrop: `rgba(0,0,10,0.4)`,
    }).then(async (result) => {
      if (result.isConfirmed) {
        try {
          await restore(document_type.id)
          fetchDocumentTypes(person_type?.id, params)
          Toast.fire({
            icon: 'success',
            title: 'Tipo de Documento activado con exito',
          })
        } catch (error) {
          console.error(error)
        }
      } else {
        Toast.fire({
          icon: 'error',
          title: 'Acción cancelada',
        })
      }
    })
  }

  const formattedData = data?.document_types?.map((document_type) => {
    return {
      ...document_type,
      name: document_type.name || '-',
      description: document_type.description || '-',
      acciones: (
        <div className="d-flex gap-2 justify-content-center">
          <AuditTimelineButton
            disabled={!document_type.has_audits}
            onClick={() =>
              onChangeView({
                name: 'timeline',
                title: 'Historial de cambios',
                document_type: document_type,
              })
            }
          />
          {!document_type.deleted_at && (
            <AppTooltip content="Editar" placement="top">
              <button
                className="action-btn edit-btn"
                disabled={
                  !user_active?.permissions.some(
                    (p) => p.name === 'typification.person_types.document_types.find',
                  ) ||
                  !user_active?.permissions.some(
                    (p) => p.name === 'typification.person_types.document_types.update',
                  )
                }
                onClick={() =>
                  onChangeView({
                    name: 'edit',
                    title: 'Editar Tipo de Documento',
                    document_type: document_type,
                  })
                }
              >
                <Pencil size={18} strokeWidth={1.5} />
              </button>
            </AppTooltip>
          )}
          <AppTooltip content="Configuraciones" placement="top">
            <button
              className="action-btn show-btn"
              disabled={
                !user_active?.permissions.some(
                  (p) => p.name === 'typification.person_types.document_types.settings',
                )
              }
              onClick={() =>
                onChangeView({
                  name: 'settings',
                  title: 'Configurar Tipo de Documento',
                  document_type: document_type,
                })
              }
            >
              <FolderCog size={18} strokeWidth={1.5} />
            </button>
          </AppTooltip>
          {document_type.deleted_at === null ? (
            <AppTooltip content="Desactivar" placement="top">
              <button
                className="action-btn delete-btn"
                disabled={
                  !user_active?.permissions.some(
                    (p) => p.name === 'typification.person_types.document_types.delete',
                  )
                }
                onClick={() => handleConfirmDelete(document_type)}
              >
                <Trash2 size={18} strokeWidth={1.5} />
              </button>
            </AppTooltip>
          ) : (
            <AppTooltip content="Activar" placement="top">
              <button
                className="action-btn restore-btn"
                disabled={
                  !user_active?.permissions.some(
                    (p) => p.name === 'typification.person_types.document_types.restore',
                  )
                }
                onClick={() => handleConfirmRestore(document_type)}
              >
                <RotateCcw size={18} strokeWidth={1.5} />
              </button>
            </AppTooltip>
          )}
        </div>
      ),
    }
  })

  const handleSort = (column) => {
    setParams((prev) => ({
      ...prev,
      column: column,
      dir: prev.column === column && prev.dir === 'asc' ? 'desc' : 'asc',
    }))
  }

  const columns = [
    {
      key: 'id',
      label: (
        <div className="sortable-header text-center" onClick={() => handleSort('id')}>
          #{' '}
          {params.column === 'id' &&
            (params.dir === 'asc' ? <ChevronUp size={14} /> : <ChevronDown size={14} />)}
        </div>
      ),
    },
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
      key: 'description',
      label: (
        <div className="sortable-header text-center" onClick={() => handleSort('description')}>
          Descripción{' '}
          {params.column === 'description' &&
            (params.dir === 'asc' ? <ChevronUp size={14} /> : <ChevronDown size={14} />)}
        </div>
      ),
    },
    {
      key: 'acciones',
      label: <div className="sortable-header text-center">Acciones </div>,
    },
  ]

  const totalPages = data?.meta?.pagination?.total_pages || 1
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

  if (!person_type) {
    return (
      <LoadingForm
        title="Cargando tipo de documentos"
        subtitle="Un momento mientras se carga la información..."
        height="400px"
      />
    )
  }

  return (
    <>
      <CCard className="mb-4 p-3 p-md-4 shadow-sm border-0 animate-fade-in">
        <div className="list-header mb-3">
          <div className="d-flex align-items-center">
            <IoMdArrowDropright className="text-kanri-red" size={35} />
            <div className="font-montserrat d-flex flex-column lh-1">
              <span className="fw-bold fs-5 font-montserrat">Tipos de Documento</span>
              <span className="list-parent-label">
                <FolderOpen size={13} />
                Tipo de persona: <strong>{person_type?.name}</strong>
              </span>
            </div>
          </div>
          <div className="list-header-controls">
            <CButton
              className="d-flex align-items-center gap-2 font-poppins  btn-primary-revolve me-2 list-header-action"
              onClick={() => {
                onChangeView({ name: 'back', title: 'Listar Tipos de Persona' })
              }}
            >
              <ArrowLeftCircle size={16} /> Volver
            </CButton>
            <CButton
              variant="outline"
              className="me-md-2 font-poppins btn-primary-dark list-header-action"
              disabled={
                !user_active?.permissions.some(
                  (p) => p.name === 'typification.person_types.document_types.store',
                )
              }
              onClick={() => onChangeView({ name: 'create', title: 'Crear Tipo de Documento' })}
            >
              <CirclePlus /> Agregar Tipo de Documento
            </CButton>
          </div>
        </div>
        <div className="list-summary">
          <div className="list-header-search">
            <Search size={15} className="list-header-search-icon" />
            <CFormInput
              className="font-inter"
              placeholder="Buscar tipo de documento..."
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
            />
          </div>
          <small className="text-muted font-inter">
            {data?.meta?.pagination?.total
              ? `Mostrando ${(currentPage - 1) * Number(params.per_page) + 1}–${Math.min(
                  currentPage * Number(params.per_page),
                  data.meta.pagination.total,
                )} de ${data.meta.pagination.total} tipos de documento`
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
                ) : formattedData?.length > 0 || data.document_types.length > 0 ? (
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
              value={params.per_page}
              onChange={(e) => setParams({ ...params, per_page: e.target.value, page: 1 })}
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
      </CCard>
    </>
  )
}

export default List
