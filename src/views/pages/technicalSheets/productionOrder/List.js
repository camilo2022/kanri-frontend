import { useState } from 'react'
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
import AuditTimelineButton from '@/components/AuditTimelineButton'
import { IoMdArrowDropright } from 'react-icons/io'
import { useEffect } from 'react'
import {
  Pencil,
  CirclePlus,
  ChevronsLeft,
  ChevronsRight,
  ChevronLeft,
  ChevronRight,
  ArrowLeftCircle,
  FileBox,
  SquareBottomDashedScissors,
  Activity,
  Search,
  Hourglass,
} from 'lucide-react'
import no_data from '../../../../assets/images/no-data.png'
import { Toast } from '@/components/Toast'
import { useSelector } from 'react-redux'
import PageSkeleton from '@/components/PageSkeleton'
import { thStyle } from '@/components/StyleManagementCollection'
import DataLoader from '@/components/DataLoader'
import useScrollTopOnPageChange from '@/hooks/useScrollTopOnPageChange'
import SortArrows from '@/components/SortArrows'

export const List = ({
  data,
  loading,
  fetchProductionOrders,
  onChangeView,
  errors,
  technical_sheet,
  pdf_production_order,
  pdf_technical_sheet,
  generatingPdf,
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
  useScrollTopOnPageChange(params.page, data?.meta?.pagination?.current_page)
  const [searchInput, setSearchInput] = useState('')
  const [searched, setSearched] = useState('')

  useEffect(() => {
    if (!technical_sheet) return
    const handler = setTimeout(() => {
      const currentParams = { ...params, search: searchInput }
      technical_sheet &&
        Promise.resolve(fetchProductionOrders(technical_sheet?.id, currentParams)).finally(() =>
          setSearched(currentParams.search),
        )
    }, 200)

    return () => clearTimeout(handler)
  }, [technical_sheet, params.page, params.per_page, params.column, params.dir, params.search])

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

  const getStatusClass = (status) => {
    switch (status) {
      case 'Aprobado':
        return 'status-badge-approved'

      case 'En revision':
        return 'status-badge-review'

      case 'Pendiente':
        return 'status-badge-pending'

      case 'Cancelado':
        return 'status-badge-rejected'

      default:
        return 'status-badge-empty'
    }
  }

  const formattedData = data?.production_orders?.map((production_order) => {
    return {
      ...production_order,
      references: `${production_order.technical_sheet.product.code}${
        production_order.production_order_details.some((item) => item.destination === 'STARA')
          ? ` | ${production_order.technical_sheet.products[0].code}`
          : ''
      }`,
      consecutive: production_order.consecutive || '-',
      cut: production_order.cut || '-',
      total: production_order.production_order_details
        .find((item) => item.model_type === 'App\\Models\\Supply')
        ?.production_order_detail_quantities?.reduce((acc, item) => {
          return acc + item.quantity
        }, 0),
      status: (
        <div className={`status-badge ${getStatusClass(production_order.status)}`}>
          {production_order.status}
        </div>
      ),
      acciones: (
        <div className="d-flex gap-2 justify-content-center">
          <AuditTimelineButton
            permission="technical_sheets.production_orders.audit"
            disabled={!!generatingPdf || !production_order.has_audits}
            onClick={() =>
              onChangeView({
                name: 'timeline',
                title: 'Historial de cambios',
                production_order: production_order,
              })
            }
          />
          <div className="position-relative">
            {!production_order.deleted_at && (
              <AppTooltip content="Editar" placement="top">
                <button
                  className="action-btn edit-btn"
                  disabled={
                    !!generatingPdf ||
                    !user_active?.permissions.some((p) => p.name === 'products.find') ||
                    !user_active?.permissions.some((p) => p.name === 'products.update')
                  }
                  onClick={() =>
                    onChangeView({
                      name: 'edit',
                      title: 'Editar Orden de Producción',
                      production_order: production_order.id,
                    })
                  }
                >
                  <Pencil size={18} strokeWidth={1.5} />
                </button>
              </AppTooltip>
            )}
          </div>
          <div className="position-relative">
            {!production_order.deleted_at && production_order.uuid && (
              <AppTooltip
                content={
                  generatingPdf === `production_order-${production_order.uuid}`
                    ? 'Generando orden de producción…'
                    : 'Descargar orden de producción'
                }
                placement="top"
              >
                <button
                  className={`action-btn download-btn ${generatingPdf === `production_order-${production_order.uuid}` ? 'action-btn-processing' : ''}`}
                  disabled={
                    !!generatingPdf ||
                    !user_active?.permissions.some((p) => p.name === 'products.find') ||
                    !user_active?.permissions.some((p) => p.name === 'products.update')
                  }
                  onClick={() => pdf_production_order(production_order.uuid)}
                >
                  {generatingPdf === `production_order-${production_order.uuid}` ? (
                    <Hourglass size={18} strokeWidth={1.5} className="pdf-processing-icon" />
                  ) : (
                    <SquareBottomDashedScissors size={18} strokeWidth={1.5} />
                  )}
                </button>
              </AppTooltip>
            )}
          </div>
          <div className="position-relative">
            {!production_order.deleted_at && production_order.uuid && (
              <AppTooltip
                content={
                  generatingPdf === `technical_sheet-${production_order.uuid}`
                    ? 'Generando ficha técnica…'
                    : 'Descargar ficha técnica'
                }
                placement="top"
              >
                <button
                  className={`action-btn sheet-pdf-btn ${generatingPdf === `technical_sheet-${production_order.uuid}` ? 'action-btn-processing' : ''}`}
                  disabled={
                    !!generatingPdf ||
                    !user_active?.permissions.some((p) => p.name === 'products.find') ||
                    !user_active?.permissions.some((p) => p.name === 'products.update')
                  }
                  onClick={() => pdf_technical_sheet(production_order.uuid)}
                >
                  {generatingPdf === `technical_sheet-${production_order.uuid}` ? (
                    <Hourglass size={18} strokeWidth={1.5} className="pdf-processing-icon" />
                  ) : (
                    <FileBox size={18} strokeWidth={1.5} />
                  )}
                </button>
              </AppTooltip>
            )}
          </div>
          <div className="position-relative">
            {!production_order.deleted_at && (
              <AppTooltip content="Ver productividad" placement="top">
                <button
                  className="action-btn dashboard-btn"
                  disabled={
                    !!generatingPdf ||
                    !user_active?.permissions.some((p) => p.name === 'products.find')
                  }
                  onClick={() =>
                    onChangeView({
                      name: 'productivity',
                      title: 'Productividad de la orden de producción',
                      production_order: production_order,
                    })
                  }
                >
                  <Activity size={18} strokeWidth={1.5} />
                </button>
              </AppTooltip>
            )}
          </div>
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
      key: 'consecutive',
      label: (
        <div
          className="sortable-header sortable-header-arrows"
          onClick={() => handleSort('consecutive')}
        >
          Código
          <SortArrows active={params.column === 'consecutive'} dir={params.dir} />
        </div>
      ),
    },
    {
      key: 'cut',
      label: (
        <div className="sortable-header sortable-header-arrows" onClick={() => handleSort('cut')}>
          Lote
          <SortArrows active={params.column === 'cut'} dir={params.dir} />
        </div>
      ),
    },
    {
      key: 'references',
      label: <div className="text-center">Referencias</div>,
    },
    {
      key: 'total',
      label: <div className="text-center">Cantidad</div>,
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
      label: <div className="sortable-header text-center">Acciones </div>,
    },
  ]

  if (!technical_sheet || !data) {
    return <PageSkeleton />
  }

  return (
    <>
      <CCard className="mb-4 p-3 p-md-4 shadow-sm border-0 animate-fade-in">
        <div className="list-header mb-3">
          <div className="d-flex align-items-center">
            <IoMdArrowDropright className="text-kanri-red" size={35} />
            <div className="d-flex flex-column lh-sm">
              <span className="fw-bold fs-5 font-montserrat">Ordenes de Producción</span>
            </div>
          </div>
          <div className="list-header-controls">
            <CButton
              className="d-flex align-items-center gap-2 font-poppins btn-primary-revolve"
              disabled={!!generatingPdf}
              onClick={() => {
                onChangeView({ name: 'back', title: 'Listar Productos' })
              }}
            >
              <ArrowLeftCircle size={16} /> Volver
            </CButton>
            <CButton
              variant="outline"
              className="font-poppins btn-primary-dark d-flex align-items-center gap-2 list-header-action"
              disabled={
                !!generatingPdf ||
                !user_active?.permissions.some(
                  (p) => p.name === 'technical_sheets.production_orders.store',
                )
              }
              onClick={() => onChangeView({ name: 'create', title: 'Crear orden de producción' })}
            >
              <CirclePlus size={18} />
              <span>Crear Orden</span>
            </CButton>
          </div>
        </div>
        <div className="list-summary">
          <div className="list-header-search">
            <Search size={15} className="list-header-search-icon" />
            <CFormInput
              className="font-inter"
              placeholder="Buscar orden de producción..."
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value.toUpperCase())}
            />
            {searchInput !== searched && (
              <CSpinner size="sm" className="list-header-search-spinner" />
            )}
          </div>
          <small className="text-muted font-inter">
            {data?.meta?.pagination?.total
              ? `Mostrando ${(currentPage - 1) * Number(params.per_page) + 1}–${Math.min(
                  currentPage * Number(params.per_page),
                  data.meta.pagination.total,
                )} de ${data.meta.pagination.total} órdenes`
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
                {!data?.production_orders?.length && loading ? (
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
        </div>
      </CCard>
    </>
  )
}

export default List
