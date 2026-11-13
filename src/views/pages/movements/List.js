import { useState } from 'react'
import { CCard, CFormInput, CPagination, CPaginationItem, CFormSelect } from '@coreui/react'
import AppTooltip from '@/components/AppTooltip'
import AuditTimelineButton from '@/components/AuditTimelineButton'
import { IoMdArrowDropright } from 'react-icons/io'
import { useEffect } from 'react'
import {
  ChevronUp,
  ChevronDown,
  ChevronsLeft,
  ChevronsRight,
  ChevronLeft,
  ChevronRight,
  FileText,
  Eye,
  Search,
} from 'lucide-react'
import no_data from '../../../assets/images/no-data.png'
import { Toast } from '@/components/Toast'
import { thStyle } from '@/components/StyleManagementCollection'

export const List = ({ data, loading, fetchMovements, onChangeView, errors }) => {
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
    const handler = setTimeout(() => {
      const currentParams = { ...params, search: searchInput }
      fetchMovements(currentParams)
    }, 500)

    return () => clearTimeout(handler)
  }, [params.page, params.per_page, params.column, params.dir, params.search])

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
        technicalSheet?.collection?.settings?.code ?? 'N/A',
        technicalSheet?.collection?.name ?? '-',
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
      key: 'trademark',
      label: (
        <div
          className="sortable-header text-center"
          style={{ width: '150px' }}
          onClick={() => handleSort('trademark')}
        >
          Marca{' '}
          {params.column === 'trademark' &&
            (params.dir === 'asc' ? <ChevronUp size={14} /> : <ChevronDown size={14} />)}
        </div>
      ),
    },
    {
      key: 'collection',
      label: (
        <div
          className="sortable-header text-center"
          style={{ width: '200px' }}
          onClick={() => handleSort('collection')}
        >
          Colección{' '}
          {params.column === 'collection' &&
            (params.dir === 'asc' ? <ChevronUp size={14} /> : <ChevronDown size={14} />)}
        </div>
      ),
    },
    {
      key: 'garment_type',
      label: (
        <div
          className="sortable-header text-center"
          style={{ width: '150px' }}
          onClick={() => handleSort('garment_type')}
        >
          Tipo de Prenda{' '}
          {params.column === 'garment_type' &&
            (params.dir === 'asc' ? <ChevronUp size={14} /> : <ChevronDown size={14} />)}
        </div>
      ),
    },
    {
      key: 'reference',
      label: (
        <div
          className="sortable-header text-center"
          style={{ width: '120px' }}
          onClick={() => handleSort('reference')}
        >
          Referencia{' '}
          {params.column === 'reference' &&
            (params.dir === 'asc' ? <ChevronUp size={14} /> : <ChevronDown size={14} />)}
        </div>
      ),
    },
    {
      key: 'color',
      label: (
        <div
          className="sortable-header text-center"
          style={{ width: '150px' }}
          onClick={() => handleSort('color')}
        >
          Color{' '}
          {params.column === 'color' &&
            (params.dir === 'asc' ? <ChevronUp size={14} /> : <ChevronDown size={14} />)}
        </div>
      ),
    },
    {
      key: 'category',
      label: (
        <div
          className="sortable-header text-center"
          style={{ width: '120px' }}
          onClick={() => handleSort('category')}
        >
          Categoría{' '}
          {params.column === 'category' &&
            (params.dir === 'asc' ? <ChevronUp size={14} /> : <ChevronDown size={14} />)}
        </div>
      ),
    },
    {
      key: 'destination',
      label: (
        <div
          className="sortable-header text-center"
          style={{ width: '120px' }}
          onClick={() => handleSort('destination')}
        >
          Destino{' '}
          {params.column === 'destination' &&
            (params.dir === 'asc' ? <ChevronUp size={14} /> : <ChevronDown size={14} />)}
        </div>
      ),
    },
    {
      key: 'process',
      label: (
        <div
          className="sortable-header text-center"
          style={{ width: '120px' }}
          onClick={() => handleSort('process')}
        >
          Proceso{' '}
          {params.column === 'process' &&
            (params.dir === 'asc' ? <ChevronUp size={14} /> : <ChevronDown size={14} />)}
        </div>
      ),
    },
    {
      key: 'batch',
      label: (
        <div className="sortable-header text-center" onClick={() => handleSort('batch')}>
          Lote{' '}
          {params.column === 'batch' &&
            (params.dir === 'asc' ? <ChevronUp size={14} /> : <ChevronDown size={14} />)}
        </div>
      ),
    },
    {
      key: 'cantity',
      label: (
        <div className="sortable-header text-center" onClick={() => handleSort('cantity')}>
          Cantidad{' '}
          {params.column === 'cantity' &&
            (params.dir === 'asc' ? <ChevronUp size={14} /> : <ChevronDown size={14} />)}
        </div>
      ),
    },
    {
      key: 'inventary',
      label: (
        <div className="sortable-header text-center" onClick={() => handleSort('inventary')}>
          Inventario{' '}
          {params.column === 'inventary' &&
            (params.dir === 'asc' ? <ChevronUp size={14} /> : <ChevronDown size={14} />)}
        </div>
      ),
    },
    {
      key: 'pending',
      label: (
        <div className="sortable-header text-center" onClick={() => handleSort('pending')}>
          Pendiente{' '}
          {params.column === 'pending' &&
            (params.dir === 'asc' ? <ChevronUp size={14} /> : <ChevronDown size={14} />)}
        </div>
      ),
    },
    {
      key: 'status',
      label: (
        <div className="sortable-header text-center" onClick={() => handleSort('status')}>
          Estado{' '}
          {params.column === 'status' &&
            (params.dir === 'asc' ? <ChevronUp size={14} /> : <ChevronDown size={14} />)}
        </div>
      ),
    },
    {
      key: 'acciones',
      label: <div className="sortable-header text-center">Acciones</div>,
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

  return (
    <>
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
          <div className="list-header-search">
            <Search size={15} className="list-header-search-icon" />
            <CFormInput
              className="font-inter"
              placeholder="Buscar movimiento..."
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value.toUpperCase())}
            />
          </div>
          <small className="text-muted font-inter">
            {data?.meta?.pagination?.total
              ? `Mostrando ${(currentPage - 1) * Number(params.per_page) + 1}–${Math.min(
                  currentPage * Number(params.per_page),
                  data.meta.pagination.total,
                )} de ${data.meta.pagination.total} movimientos`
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
