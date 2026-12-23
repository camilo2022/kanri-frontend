import { useState, useEffect, useRef } from 'react'
import {
  CButton,
  CCard,
  CFormInput,
  CPagination,
  CPaginationItem,
  CFormSelect,
  CSpinner,
} from '@coreui/react'
import AppTooltip from '@/components/AppTooltip'
import { IoMdArrowDropright } from 'react-icons/io'
import {
  ArrowLeftCircle,
  ChevronsLeft,
  ChevronsRight,
  ChevronLeft,
  ChevronRight,
  FolderOpen,
  MapPinned,
  Search,
} from 'lucide-react'
import no_data from '../../../assets/images/no-data.png'
import { Toast } from '@/components/Toast'
import { thStyle } from '@/components/StyleManagementCollection'
import PageSkeleton from '@/components/PageSkeleton'
import DataLoader from '@/components/DataLoader'
import useScrollTopOnPageChange from '@/hooks/useScrollTopOnPageChange'
import SortArrows from '@/components/SortArrows'
import useSortLock from '@/hooks/useSortLock'
import { plural } from '@/utils/plural'
import departmentType from '@/utils/departmentType'

export const Departments = ({ country, data, loading, fetchDepartments, onChangeView, errors }) => {
  const [params, setParams] = useState({
    search: '',
    per_page: 10,
    page: 1,
    column: 'name',
    dir: 'asc',
  })
  useScrollTopOnPageChange(params.page, data?.meta?.pagination?.current_page)
  const [searchInput, setSearchInput] = useState('')
  const [searched, setSearched] = useState('')
  const searchRequest = useRef(0)
  const { sorting, startSort, endSort } = useSortLock(params)

  useEffect(() => {
    const request = ++searchRequest.current
    Promise.resolve(fetchDepartments(params)).finally(() => {
      if (request !== searchRequest.current) return
      setSearched(params.search)
      endSort(params)
    })
  }, [params.page, params.per_page, params.column, params.dir, params.search])

  useEffect(() => {
    const handler = setTimeout(() => {
      setParams((prev) => ({ ...prev, search: searchInput, page: 1 }))
    }, 500)

    return () => clearTimeout(handler)
  }, [searchInput])

  useEffect(() => {
    if (errors && Object.keys(errors).length !== 0 && errors.message) {
      Toast.fire({ icon: 'error', title: errors.message })
    }
  }, [errors])

  const formattedData = data?.departments?.map((department) => ({
    ...department,
    type: departmentType(department.type),
    cities_count: department.cities_count ? (
      <span className="badge bg-success-subtle text-success">{department.cities_count}</span>
    ) : (
      <span className="badge bg-light text-muted border">Sin ciudades</span>
    ),
    acciones: (
      <div className="d-flex gap-2 justify-content-center">
        <AppTooltip content="Ver ciudades" placement="top">
          <button
            className="action-btn permisos-btn"
            onClick={() =>
              onChangeView({
                name: 'cities',
                title: 'Ciudades',
                country: country,
                department: department,
              })
            }
          >
            <MapPinned size={18} strokeWidth={1.5} />
          </button>
        </AppTooltip>
      </div>
    ),
  }))

  const handleSort = (column) => {
    if (sorting) return
    startSort()
    setParams((prev) => ({
      ...prev,
      column: column,
      dir: prev.column === column && prev.dir === 'asc' ? 'desc' : 'asc',
    }))
  }

  const sortableHeader = (column, label) => (
    <div className="sortable-header sortable-header-arrows" onClick={() => handleSort(column)}>
      {label}
      <SortArrows active={params.column === column} dir={params.dir} />
    </div>
  )

  const columns = [
    { key: 'name', label: sortableHeader('name', 'Departamento') },
    { key: 'type', label: <div className="text-center">Tipo</div> },
    { key: 'cities_count', label: <div className="text-center">Ciudades registradas</div> },
    { key: 'acciones', label: <div className="sortable-header text-center">Acciones</div> },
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

  if (!country) {
    return <PageSkeleton />
  }

  return (
    <CCard className="mb-4 p-3 p-md-4 shadow-sm border-0 animate-fade-in">
      <div className="list-header mb-3">
        <div className="d-flex align-items-center">
          <IoMdArrowDropright className="text-kanri-red" size={35} />
          <div className="font-montserrat d-flex flex-column lh-1">
            <span className="fw-bold fs-5 font-montserrat">Departamentos</span>
            <span className="list-parent-label">
              <FolderOpen size={13} />
              País: <strong>{country?.name}</strong>
            </span>
          </div>
        </div>
        <div className="list-header-controls">
          <CButton
            className="d-flex align-items-center gap-2 font-poppins btn-primary-revolve me-2 list-header-action"
            onClick={() => onChangeView({ name: 'list', title: 'Listar Países' })}
          >
            <ArrowLeftCircle size={16} /> Volver
          </CButton>
        </div>
      </div>
      <div className="list-summary">
        <div className="list-header-search">
          <Search size={15} className="list-header-search-icon" />
          <CFormInput
            className="font-inter"
            placeholder="Buscar departamento..."
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value.toUpperCase())}
          />
          {searchInput !== searched && (
            <CSpinner size="sm" className="list-header-search-spinner" />
          )}
        </div>
        <small className="text-muted font-inter list-summary-legend">
          {sorting && <CSpinner size="sm" className="list-header-legend-spinner" />}
          {data?.meta?.pagination?.total
            ? `Mostrando ${(currentPage - 1) * Number(params.per_page) + 1}–${Math.min(
                currentPage * Number(params.per_page),
                data.meta.pagination.total,
              )} de ${data.meta.pagination.total} ${plural(data.meta.pagination.total, 'departamento', 'departamentos')}`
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
              {loading || !formattedData ? (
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
                    Este país no tiene departamentos registrados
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
  )
}

export default Departments
