import { useState, useRef } from 'react'
import {
  CCard,
  CFormInput,
  CPagination,
  CPaginationItem,
  CFormSelect,
  CButton,
  CSpinner,
} from '@coreui/react'
import AppTooltip from '@/components/AppTooltip'
import ActionSlot from '@/components/ActionSlot'
import AuditTimelineButton from '@/components/AuditTimelineButton'
import { IoMdArrowDropright } from 'react-icons/io'
import { useEffect } from 'react'
import {
  Pencil,
  Trash2,
  RotateCcw,
  CirclePlus,
  ChevronsLeft,
  Search,
  ChevronsRight,
  ChevronLeft,
  ChevronRight,
  Eye,
} from 'lucide-react'
import no_data from '../../../assets/images/no-data.png'
import Swal from 'sweetalert2'
import { Toast } from '@/components/Toast'
import { useSelector } from 'react-redux'
import { thStyle } from '@/components/StyleManagementCollection'
import ModalPhotoPreview from '@/components/ModalPhotoPreview'
import dayjs from 'dayjs'
import utc from 'dayjs/plugin/utc'
import LoadingImage from '@/components/LoadingImage'
import DataLoader from '@/components/DataLoader'
import useScrollTopOnPageChange from '@/hooks/useScrollTopOnPageChange'
import SortArrows from '@/components/SortArrows'
import useSortLock from '@/hooks/useSortLock'
import { hasPermission } from '@/utils/permissions'
import { plural } from '@/utils/plural'
import FilterPanel from '@/components/FilterPanel'
import FilterButton from '@/components/FilterButton'

dayjs.extend(utc)

export const List = ({
  data,
  loading,
  fetchEmployees,
  filterOptions,
  fetchFilterOptions,
  onChangeView,
  deleteEmployee,
  restore,
  errors,
}) => {
  const user_active = useSelector((state) => state.user)
  const [params, setParams] = useState({
    search: '',
    per_page: 10,
    page: 1,
    column: 'id',
    dir: 'asc',
    with_trashed: true,
    filters: {},
  })
  const [showFilters, setShowFilters] = useState(false)
  const [filterErrors, setFilterErrors] = useState({})
  const [filtering, setFiltering] = useState(false)
  useScrollTopOnPageChange(params.page, data?.meta?.pagination?.current_page)
  const [searchInput, setSearchInput] = useState('')
  const [searched, setSearched] = useState('')
  const searchRequest = useRef(0)
  const { sorting, startSort, endSort } = useSortLock(params)
  const [photoPreview, setPhotoPreview] = useState(null)
  const [formattedData, setFormattedData] = useState([])

  useEffect(() => {
    const handler = setTimeout(() => {
      const request = ++searchRequest.current
      const currentParams = { ...params, search: searchInput }
      Promise.resolve(fetchEmployees(currentParams))
        .then(() => setFilterErrors({}))
        .catch((error) => {
          const failed = Object.keys(error?.errors ?? {}).filter((key) => key.startsWith('filters'))
          if (failed.length === 0) return
          setFilterErrors(error.errors)
          setShowFilters(true)
        })
        .finally(() => {
          if (request !== searchRequest.current) return
          setSearched(currentParams.search)
          setFiltering(false)
          endSort(currentParams)
        })
    }, 500)

    return () => clearTimeout(handler)
  }, [params.page, params.per_page, params.column, params.dir, params.search, params.filters])

  useEffect(() => {
    if (Object.keys(errors).length !== 0) {
      Toast.fire({
        icon: 'error',
        title: errors.message,
      })
    }
  }, [errors])

  const handleConfirmDelete = (employee) => {
    Swal.fire({
      title: '<span class="font-montserrat fw-bold swal-title-text">Desactivar Empleado</span>',
      html: `
      <div class="font-inter swal-body-text">
        Estás a punto de desactivar a <strong>${employee.person.names} ${employee.person.last_names}</strong>.<br/>
        Este empleado ya no podrá acceder al sistema.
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
          await deleteEmployee(employee.id)
          fetchEmployees(params)
          Toast.fire({
            icon: 'success',
            title: 'Empleado desactivado con éxito',
          })
        } catch (error) {
          console.error(error)
        }
      } else {
        Toast.fire({
          icon: 'info',
          title: 'Acción cancelada',
        })
      }
    })
  }

  const handleConfirmRestore = (employee) => {
    Swal.fire({
      title: '<span class="font-montserrat fw-bold swal-title-text">Activar Empleado</span>',
      html: `
      <div class="font-inter swal-body-text">
        Estás a punto de activar a <strong>${employee.person.names} ${employee.person.last_names}</strong>.<br/>
        Este empleado volverá a acceder al sistema.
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
          await restore(employee.id)
          fetchEmployees(params)
          Toast.fire({
            icon: 'success',
            title: 'Empleado activado con éxito',
          })
        } catch (error) {
          console.error(error)
        }
      } else {
        Toast.fire({
          icon: 'info',
          title: 'Acción cancelada',
        })
      }
    })
  }

  useEffect(() => {
    if (!data?.employees) {
      setFormattedData([])
      return
    }

    const mapped = data?.employees?.map((employee) => ({
      ...employee,
      photo: (
        <div className="d-flex justify-content-center align-items-center">
          <div className="size-40 avatar-border rounded-circle overflow-hidden bg-kanri-gray-50">
            {employee.person.photo ? (
              <LoadingImage
                className="w-100 h-100 object-fit-cover cursor-pointer"
                src={employee.person.photo.path}
                alt="profile"
                fallback={
                  <div className="d-flex align-items-center justify-content-center h-100 text-muted">
                    <small className="fw-bold">{employee.person.names?.charAt(0)}</small>
                  </div>
                }
                onClick={() =>
                  setPhotoPreview({
                    src: employee.person.photo.path,
                    title: `${employee.person.names || ''} ${employee.person.last_names || ''}`,
                  })
                }
              />
            ) : (
              <div className="d-flex align-items-center justify-content-center h-100 text-muted">
                <small className="fw-bold">{employee.person.names?.charAt(0)}</small>
              </div>
            )}
          </div>
        </div>
      ),
      document: employee.person.document,
      name: `${employee.person.names || ''} ${employee.person.last_names || ''}`,
      position: employee.position?.name || '-',
      workstation: employee.workstation ? employee.workstation.name : 'NO APLICA',
      area: employee.position?.area[0].name || '-',
      acciones: (
        <div className="d-flex gap-2 justify-content-center">
          <AuditTimelineButton
            permission="employees.audit"
            disabled={!employee.has_audits}
            onClick={() =>
              onChangeView({ name: 'timeline', title: 'Historial de cambios', employee: employee })
            }
          />
          <ActionSlot show={!employee.deleted_at}>
            <AppTooltip content="Editar" placement="top">
              <button
                className="action-btn edit-btn"
                disabled={
                  !hasPermission(user_active, 'employees.find') ||
                  !hasPermission(user_active, 'employees.update')
                }
                onClick={() => {
                  onChangeView({ name: 'edit', title: 'Editar Empleado', employee: employee })
                }}
              >
                <Pencil size={18} strokeWidth={1.5} />
              </button>
            </AppTooltip>
          </ActionSlot>
          <ActionSlot show={!employee.deleted_at}>
            <AppTooltip content="Visualizar" placement="top">
              <button
                className="action-btn btn-teal"
                disabled={!hasPermission(user_active, 'employees.find')}
                onClick={() =>
                  onChangeView({ name: 'show', title: 'Visualizar Empleado', employee: employee })
                }
              >
                <Eye size={18} strokeWidth={1.5} />
              </button>
            </AppTooltip>
          </ActionSlot>
          <ActionSlot show={employee.deleted_at === null}>
            <AppTooltip content="Desactivar" placement="top">
              <button
                className="action-btn delete-btn"
                disabled={!hasPermission(user_active, 'employees.delete')}
                onClick={() => handleConfirmDelete(employee)}
              >
                <Trash2 size={18} strokeWidth={1.5} />
              </button>
            </AppTooltip>
          </ActionSlot>
          <ActionSlot show={employee.deleted_at !== null}>
            <AppTooltip content="Activar" placement="top">
              <button
                className="action-btn restore-btn"
                disabled={!hasPermission(user_active, 'employees.restore')}
                onClick={() => handleConfirmRestore(employee)}
              >
                <RotateCcw size={18} strokeWidth={1.5} />
              </button>
            </AppTooltip>
          </ActionSlot>
        </div>
      ),
    }))

    setFormattedData(mapped)
  }, [data])

  const handleSort = (column) => {
    if (sorting) return
    startSort()
    setParams((prev) => ({
      ...prev,
      column: column,
      dir: prev.column === column && prev.dir === 'asc' ? 'desc' : 'asc',
    }))
  }

  const columns = [
    {
      key: 'photo',
      label: <div className="text-center">Foto</div>,
    },
    {
      key: 'document',
      label: (
        <div
          className="sortable-header sortable-header-arrows"
          onClick={() => handleSort('document')}
        >
          Documento
          <SortArrows active={params.column === 'document'} dir={params.dir} />
        </div>
      ),
    },
    {
      key: 'name',
      label: (
        <div className="sortable-header sortable-header-arrows" onClick={() => handleSort('name')}>
          Nombre Completo
          <SortArrows active={params.column === 'name'} dir={params.dir} />
        </div>
      ),
    },
    {
      key: 'area',
      label: (
        <div className="sortable-header sortable-header-arrows" onClick={() => handleSort('area')}>
          Área
          <SortArrows active={params.column === 'area'} dir={params.dir} />
        </div>
      ),
    },
    {
      key: 'position',
      label: (
        <div
          className="sortable-header sortable-header-arrows"
          onClick={() => handleSort('position')}
        >
          Cargo
          <SortArrows active={params.column === 'position'} dir={params.dir} />
        </div>
      ),
    },
    {
      key: 'workstation',
      label: (
        <div
          className="sortable-header sortable-header-arrows"
          onClick={() => handleSort('workstation')}
        >
          Puesto de Trabajo
          <SortArrows active={params.column === 'workstation'} dir={params.dir} />
        </div>
      ),
    },
    {
      key: 'acciones',
      label: <div className="sortable-header text-center">Acciones </div>,
    },
  ]

  const totalPages = Math.max(
    1,
    Math.ceil((data?.meta?.pagination?.total || 0) / Number(params.per_page)),
  )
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

  const filterFields = [
    { key: 'area', label: 'Área' },
    { key: 'position', label: 'Cargo' },
    { key: 'workstation', label: 'Puesto de trabajo' },
    { key: 'risk_manager', label: 'ARL' },
    { key: 'health_entity', label: 'EPS' },
    { key: 'pension_fund', label: 'Fondo de pensión' },
    { key: 'compensation_fund', label: 'Caja de compensación' },
  ]

  return (
    <>
      <FilterPanel
        visible={showFilters}
        title="Filtrar Empleados"
        fields={filterFields}
        options={filterOptions}
        applied={params.filters}
        errors={filterErrors}
        fetchOptions={fetchFilterOptions}
        onApply={(filters) => {
          setShowFilters(false)
          setFiltering(true)
          setParams((prev) => ({ ...prev, filters, page: 1 }))
        }}
        onClose={() => setShowFilters(false)}
      />
      <CCard className="mb-4 p-3 p-md-4 shadow-sm border-0 animate-fade-in">
        <div className="list-header mb-3">
          <div className="d-flex align-items-center">
            <IoMdArrowDropright className="text-kanri-red" size={35} />
            <span className="fw-bold fs-5 font-montserrat">Empleados</span>
          </div>
          <div className="list-header-controls">
            <CButton
              variant="outline"
              className="me-md-2 font-poppins btn-primary-dark list-header-action"
              disabled={!hasPermission(user_active, 'employees.store')}
              onClick={() => onChangeView({ name: 'create', title: 'Crear Empleado' })}
            >
              <CirclePlus /> Agregar Empleado
            </CButton>
          </div>
        </div>
        <div className="list-summary">
          <div className="list-summary-tools">
            <div className="list-header-search">
              <Search size={15} className="list-header-search-icon" />
              <CFormInput
                className="font-inter"
                placeholder="Buscar empleado..."
                value={searchInput}
                onChange={(e) => {
                  const search = e.target.value.toUpperCase()
                  setSearchInput(search)
                  setParams((prev) => ({ ...prev, search, page: 1 }))
                }}
              />
              {searchInput !== searched && (
                <CSpinner size="sm" className="list-header-search-spinner" />
              )}
            </div>
            <FilterButton
              fields={filterFields}
              options={filterOptions}
              applied={params.filters}
              onClick={() => setShowFilters(true)}
            />
          </div>
          <small className="text-muted font-inter list-summary-legend">
            {(sorting || filtering) && (
              <CSpinner size="sm" className="list-header-legend-spinner" />
            )}
            {data?.meta?.pagination?.total
              ? `Mostrando ${(currentPage - 1) * Number(params.per_page) + 1}–${Math.min(
                  currentPage * Number(params.per_page),
                  data.meta.pagination.total,
                )} de ${data.meta.pagination.total} ${plural(data.meta.pagination.total, 'empleado', 'empleados')}`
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
                {loading || !Array.isArray(formattedData) ? (
                  <tr>
                    <td colSpan={columns.length} className="py-5 border-0">
                      <DataLoader />
                    </td>
                  </tr>
                ) : data?.employees?.length > 0 ? (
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

        <ModalPhotoPreview photo={photoPreview} onClose={() => setPhotoPreview(null)} />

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
          <div className="d-flex align-items-center gap-2">
            {data?.meta?.pagination &&
              (Number(params.page) !== Number(data?.meta?.pagination.current_page) ||
                Number(params.per_page) !== Number(data?.meta?.pagination.per_page)) && (
                <CSpinner size="sm" className="list-footer-spinner" />
              )}
            <CPagination size="sm" aria-label="Navegación de páginas">
              <CPaginationItem
                aria-label="Primera página"
                disabled={currentPage === 1}
                onClick={() => setParams((prev) => ({ ...prev, page: 1 }))}
              >
                <ChevronsLeft size={14} />
              </CPaginationItem>
              <CPaginationItem
                aria-label="Página anterior"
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
                  aria-label={`Página ${p}`}
                  active={p === currentPage}
                  onClick={() => setParams((prev) => ({ ...prev, page: p }))}
                >
                  {p}
                </CPaginationItem>
              ))}
              {end < totalPages && <CPaginationItem disabled>...</CPaginationItem>}
              <CPaginationItem
                aria-label="Página siguiente"
                disabled={currentPage === totalPages}
                onClick={() => setParams((prev) => ({ ...prev, page: prev.page + 1 }))}
              >
                <ChevronRight size={14} />
              </CPaginationItem>
              <CPaginationItem
                aria-label="Última página"
                disabled={currentPage === totalPages}
                onClick={() => setParams((prev) => ({ ...prev, page: totalPages }))}
              >
                <ChevronsRight size={14} />
              </CPaginationItem>
            </CPagination>
          </div>
        </div>
      </CCard>
    </>
  )
}

export default List
