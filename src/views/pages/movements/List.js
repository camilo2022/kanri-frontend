import { useState, useRef } from 'react'
import {
  CCard,
  CFormInput,
  CPagination,
  CPaginationItem,
  CFormSelect,
  CSpinner,
} from '@coreui/react'
import AppTooltip from '@/components/AppTooltip'
import AuditTimelineButton from '@/components/AuditTimelineButton'
import { IoMdArrowDropright } from 'react-icons/io'
import { useEffect } from 'react'
import { ChevronsLeft, ChevronsRight, ChevronLeft, ChevronRight, Eye, Search } from 'lucide-react'
import no_data from '../../../assets/images/no-data.png'
import { Toast } from '@/components/Toast'
import { thStyle } from '@/components/StyleManagementCollection'
import DataLoader from '@/components/DataLoader'
import useScrollTopOnPageChange from '@/hooks/useScrollTopOnPageChange'
import SortArrows from '@/components/SortArrows'
import useSortLock from '@/hooks/useSortLock'
import { plural } from '@/utils/plural'
import FilterPanel from '@/components/FilterPanel'
import FilterButton from '@/components/FilterButton'

export const List = ({
  data,
  loading,
  fetchMovements,
  filterOptions,
  fetchFilterOptions,
  onChangeView,
  errors,
}) => {
  const [params, setParams] = useState({
    search: '',
    per_page: 10,
    page: 1,
    column: 'id',
    dir: 'asc',
    with_trashed: true,
    with_stock: true,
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

  useEffect(() => {
    const handler = setTimeout(() => {
      const request = ++searchRequest.current
      const currentParams = { ...params, search: searchInput }
      Promise.resolve(fetchMovements(currentParams))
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
  }, [
    params.page,
    params.per_page,
    params.column,
    params.dir,
    params.search,
    params.with_stock,
    params.filters,
  ])

  useEffect(() => {
    if (Object.keys(errors).length !== 0) {
      Toast.fire({
        icon: 'error',
        title: errors.message,
      })
    }
  }, [errors])

  const formattedData = (data?.movements ?? []).map((movement) => {
    const detail = movement?.production_order_detail
    const model = detail?.model
    const technicalSheet = model?.technical_sheet ?? model?.technical_sheets?.[0]

    const inputDetails = movement?.movement_details_input ?? []
    const outputDetails = movement?.movement_details_output ?? []

    const sumQuantities = (details) =>
      (details ?? []).reduce(
        (total, item) =>
          total +
          (item?.movement_detail_quantities ?? []).reduce(
            (subtotal, quantity) => subtotal + (Number(quantity?.quantity) || 0),
            0,
          ),
        0,
      )

    const approvedInput = inputDetails.filter((item) => item?.status === 'Aprobado')

    const inventoryInput = sumQuantities(approvedInput)

    const inventoryOutput = sumQuantities(
      outputDetails.filter((item) => item?.status === 'Aprobado' || item?.status === 'Pendiente'),
    )

    return {
      ...movement,
      trademark: model?.trademark?.name ?? '-',
      collection: [
        technicalSheet?.collection?.name ?? 'N/A',
        technicalSheet?.collection?.description ?? '-',
      ].join(' - '),
      garment_type: [
        technicalSheet?.garment_type?.settings?.code ?? 'N/A',
        technicalSheet?.garment_type?.name ?? '-',
      ].join(' - '),

      reference: `${model?.code ?? '-'}-${detail?.production_order?.cut ?? '-'}`,

      color:
        [technicalSheet?.color?.settings?.code, technicalSheet?.color?.name]
          .filter(Boolean)
          .join(' - ') || '-',

      category: model?.subcategory?.category?.[0]?.name ?? '-',

      destination: detail?.destination ?? movement?.destination ?? '-',

      process: movement?.model?.name ?? '-',

      batch: (detail?.production_order_detail_quantities ?? []).reduce(
        (total, item) => total + (Number(item?.quantity) || 0),
        0,
      ),

      cantity: sumQuantities(approvedInput),

      inventary: inventoryInput - inventoryOutput,

      pending: sumQuantities(inputDetails.filter((item) => item?.status === 'Pendiente')),

      status: movement?.status ?? '-',

      acciones: (
        <div className="d-flex gap-2 justify-content-center">
          <AuditTimelineButton
            permission="movements.audit"
            disabled={!movement.has_audits}
            onClick={() =>
              onChangeView({ name: 'timeline', title: 'Historial de cambios', movement: movement })
            }
          />
          <AppTooltip content="Ver Detalles" placement="top">
            <button
              className="action-btn btn-teal"
              onClick={() =>
                onChangeView({
                  name: 'show',
                  title: 'Visualizar Movimiento',
                  movement,
                })
              }
            >
              <Eye size={18} strokeWidth={1.5} />
            </button>
          </AppTooltip>
        </div>
      ),
    }
  })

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
      key: 'id',
      label: (
        <div className="sortable-header sortable-header-arrows" onClick={() => handleSort('id')}>
          #<SortArrows active={params.column === 'id'} dir={params.dir} />
        </div>
      ),
    },
    {
      key: 'trademark',
      label: (
        <div
          className="sortable-header sortable-header-arrows"
          style={{ width: '150px' }}
          onClick={() => handleSort('trademark')}
        >
          Marca
          <SortArrows active={params.column === 'trademark'} dir={params.dir} />
        </div>
      ),
    },
    {
      key: 'collection',
      label: (
        <div
          className="sortable-header sortable-header-arrows"
          style={{ width: '200px' }}
          onClick={() => handleSort('collection')}
        >
          Colección
          <SortArrows active={params.column === 'collection'} dir={params.dir} />
        </div>
      ),
    },
    {
      key: 'garment_type',
      label: (
        <div
          className="sortable-header sortable-header-arrows"
          style={{ width: '170px' }}
          onClick={() => handleSort('garment_type')}
        >
          Tipo de Prenda
          <SortArrows active={params.column === 'garment_type'} dir={params.dir} />
        </div>
      ),
    },
    {
      key: 'reference',
      label: (
        <div
          className="sortable-header sortable-header-arrows"
          style={{ width: '150px' }}
          onClick={() => handleSort('reference')}
        >
          Referencia
          <SortArrows active={params.column === 'reference'} dir={params.dir} />
        </div>
      ),
    },
    {
      key: 'color',
      label: (
        <div
          className="sortable-header sortable-header-arrows"
          style={{ width: '150px' }}
          onClick={() => handleSort('color')}
        >
          Color
          <SortArrows active={params.column === 'color'} dir={params.dir} />
        </div>
      ),
    },
    {
      key: 'category',
      label: (
        <div
          className="sortable-header sortable-header-arrows"
          style={{ width: '150px' }}
          onClick={() => handleSort('category')}
        >
          Categoría
          <SortArrows active={params.column === 'category'} dir={params.dir} />
        </div>
      ),
    },
    {
      key: 'destination',
      label: (
        <div
          className="sortable-header sortable-header-arrows"
          style={{ width: '120px' }}
          onClick={() => handleSort('destination')}
        >
          Destino
          <SortArrows active={params.column === 'destination'} dir={params.dir} />
        </div>
      ),
    },
    {
      key: 'process',
      label: (
        <div
          className="sortable-header sortable-header-arrows"
          style={{ width: '120px' }}
          onClick={() => handleSort('process')}
        >
          Proceso
          <SortArrows active={params.column === 'process'} dir={params.dir} />
        </div>
      ),
    },
    {
      key: 'batch',
      label: (
        <div className="sortable-header sortable-header-arrows" onClick={() => handleSort('batch')}>
          Lote
          <SortArrows active={params.column === 'batch'} dir={params.dir} />
        </div>
      ),
    },
    {
      key: 'cantity',
      label: (
        <div
          className="sortable-header sortable-header-arrows"
          onClick={() => handleSort('cantity')}
        >
          Cantidad
        </div>
      ),
    },
    {
      key: 'inventary',
      label: (
        <div
          className="sortable-header sortable-header-arrows"
          onClick={() => handleSort('inventary')}
        >
          Inventario
        </div>
      ),
    },
    {
      key: 'pending',
      label: (
        <div
          className="sortable-header sortable-header-arrows"
          onClick={() => handleSort('pending')}
        >
          Pendiente
        </div>
      ),
    },
    {
      key: 'status',
      label: (
        <div
          className="sortable-header sortable-header-arrows"
          onClick={() => handleSort('status')}
        >
          Estado
          <SortArrows active={params.column === 'status'} dir={params.dir} />
        </div>
      ),
    },
    {
      key: 'acciones',
      label: <div className="sortable-header text-center">Acciones</div>,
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

  const getStatusClass = (status) => {
    switch (status) {
      case 'Movimiento':
        return 'status-badge-income'

      case 'Salida':
        return 'status-badge-rejected'

      default:
        return 'status-badge-approved'
    }
  }

  const filterFields = [
    { key: 'process', label: 'Proceso' },
    { key: 'trademark', label: 'Marca' },
    { key: 'collection', label: 'Colección' },
    { key: 'garment_type', label: 'Tipo de prenda' },
    { key: 'color', label: 'Color' },
    { key: 'category', label: 'Categoría' },
    { key: 'destination', label: 'Destino' },
    { key: 'status', label: 'Estado' },
  ]
  const filterToggles = [{ key: 'with_stock', label: 'Solo con inventario' }]
  const appliedFilters = { ...(params.with_stock ? { with_stock: true } : {}), ...params.filters }

  return (
    <>
      <FilterPanel
        visible={showFilters}
        title="Filtrar Movimientos"
        fields={filterFields}
        toggles={filterToggles}
        options={filterOptions}
        applied={appliedFilters}
        errors={filterErrors}
        fetchOptions={fetchFilterOptions}
        onApply={({ with_stock, ...filters }) => {
          setShowFilters(false)
          setFiltering(true)
          setParams((prev) => ({ ...prev, filters, with_stock: !!with_stock, page: 1 }))
        }}
        onClose={() => setShowFilters(false)}
      />
      <CCard className="mb-4 p-3 p-md-4 shadow-sm border-0 animate-fade-in">
        <div className="list-header mb-3">
          <div className="d-flex align-items-center">
            <IoMdArrowDropright className="text-kanri-red" size={35} />
            <div className="d-flex flex-column lh-sm">
              <span className="fw-bold fs-5 font-montserrat">Movimientos</span>
            </div>
          </div>
        </div>
        <div className="list-summary">
          <div className="list-summary-tools">
            <div className="list-header-search">
              <Search size={15} className="list-header-search-icon" />
              <CFormInput
                className="font-inter"
                placeholder="Buscar movimiento..."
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
              toggles={filterToggles}
              options={filterOptions}
              applied={appliedFilters}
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
                )} de ${data.meta.pagination.total} ${plural(data.meta.pagination.total, 'movimiento', 'movimientos')}`
              : !loading && 'Sin registros'}
          </small>
        </div>

        <div className="bg-white border rounded-3 overflow-hidden border-kanri mb-4">
          <div className="table-responsive table-loader-scope">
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
                      <div className="table-loader-visible">
                        <DataLoader />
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
                          {col.key === 'status' ? (
                            <div className={`status-badge ${getStatusClass(item.status)}`}>
                              {item.status}
                            </div>
                          ) : (
                            item[col.key]
                          )}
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
