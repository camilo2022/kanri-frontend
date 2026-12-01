import { useEffect, useState } from 'react'
import {
  CCard,
  CButton,
  CFormInput,
  CFormSelect,
  CPagination,
  CPaginationItem,
  CSpinner,
} from '@coreui/react'
import { IoMdArrowDropright } from 'react-icons/io'
import {
  ArrowLeftCircle,
  ArrowRightLeft,
  ChevronsLeft,
  ChevronsRight,
  ChevronLeft,
  ChevronRight,
  FolderOpen,
  Search,
} from 'lucide-react'
import { useSelector } from 'react-redux'
import no_data from '../../../assets/images/no-data.png'
import AppTooltip from '@/components/AppTooltip'
import DataLoader from '@/components/DataLoader'
import HoldingTransferModal from '@/components/HoldingTransferModal'
import SortArrows from '@/components/SortArrows'
import { Toast } from '@/components/Toast'
import { thStyle, thStyleGroup } from '@/components/StyleManagementCollection'
import useScrollTopOnPageChange from '@/hooks/useScrollTopOnPageChange'
import useSortLock from '@/hooks/useSortLock'
import useModalPresence from '@/hooks/useModalPresence'
import { hasPermission } from '@/utils/permissions'

const HoldingSkeleton = ({ columns = 9, rows = 6 }) => (
  <div>
    <div className="skeleton-row skeleton-row-head">
      {Array.from({ length: columns }, (_, index) => (
        <span key={index} className="skeleton" style={{ height: 14 }} />
      ))}
    </div>
    {Array.from({ length: rows }, (_, row) => (
      <div key={row} className="skeleton-row">
        {Array.from({ length: columns }, (_, index) => (
          <span
            key={index}
            className="skeleton"
            style={{ height: 12, width: `${55 + ((row + index) % 3) * 15}%` }}
          />
        ))}
      </div>
    ))}
  </div>
)

export const Holding = ({
  process,
  data,
  loading,
  fetchHolding,
  fetchLotMovements,
  save,
  onChangeView,
  errors,
}) => {
  const user_active = useSelector((state) => state.user)
  const [params, setParams] = useState({
    search: '',
    per_page: 10,
    page: 1,
    column: 'updated_at',
    dir: 'desc',
  })
  useScrollTopOnPageChange(params.page, data?.meta?.pagination?.current_page)
  const [searchInput, setSearchInput] = useState('')
  const [searched, setSearched] = useState('')
  const [loaded, setLoaded] = useState(false)
  const { sorting, startSort, endSort } = useSortLock(params)
  const [transfer, setTransfer] = useState(null)
  const shownTransfer = useModalPresence(transfer)

  useEffect(() => {
    const handler = setTimeout(() => {
      const currentParams = { ...params, search: searchInput }
      Promise.resolve(fetchHolding(currentParams)).finally(() => {
        setSearched(currentParams.search)
        setLoaded(true)
        endSort(currentParams)
      })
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
    if (errors && Object.keys(errors).length !== 0) {
      Toast.fire({
        icon: 'error',
        title: errors.message,
      })
    }
  }, [errors])

  const handleSort = (column) => {
    if (sorting) return
    startSort()
    setParams((prev) => ({
      ...prev,
      column: column,
      dir: prev.column === column && prev.dir === 'asc' ? 'desc' : 'asc',
    }))
  }

  const sumOf = (details, statuses) =>
    (details ?? [])
      .filter((detail) => statuses.includes(detail.status))
      .flatMap((detail) => detail.movement_detail_quantities ?? [])

  const formattedData = (data?.movements ?? []).map((movement) => {
    const detail = movement.production_order_detail
    const model = detail?.model
    const technicalSheet = model?.technical_sheet ?? model?.technical_sheets?.[0]
    const received = sumOf(movement.movement_details_input, ['Aprobado'])
    const dispatched = sumOf(movement.movement_details_output, ['Aprobado', 'Pendiente'])

    const stock = [...new Map(received.map((item) => [item.size_id, item.size])).entries()]
      .map(([sizeId, size]) => ({
        id: sizeId,
        name: size?.name ?? '-',
        available:
          received
            .filter((item) => item.size_id === sizeId)
            .reduce((total, item) => total + Number(item.quantity), 0) -
          dispatched
            .filter((item) => item.size_id === sizeId)
            .reduce((total, item) => total + Number(item.quantity), 0),
      }))
      .sort((a, b) => a.id - b.id)

    const lastEntry = (movement.movement_details_input ?? [])
      .filter((item) => item.status === 'Aprobado')
      .map((item) => item.created_at)
      .sort()
      .pop()

    const row = {
      movement,
      reference: `${model?.code ?? '-'}-${detail?.production_order?.cut ?? '-'}`,
      stock,
    }

    return {
      id: movement.id,
      reference: row.reference,
      destination: detail?.destination ?? '-',
      collection: [
        technicalSheet?.collection?.name ?? 'N/A',
        technicalSheet?.collection?.description ?? '-',
      ].join(' - '),
      garment_type: [
        technicalSheet?.garment_type?.settings?.code ?? 'N/A',
        technicalSheet?.garment_type?.name ?? '-',
      ].join(' - '),
      units: stock.reduce((total, size) => total + size.available, 0),
      stock,
      last_entry: lastEntry ? lastEntry.slice(0, 10) : '-',
      acciones: (
        <div className="d-flex gap-2 justify-content-center">
          <AppTooltip content="Trasladar" placement="top">
            <button
              className="action-btn btn-teal"
              disabled={!hasPermission(user_active, 'movements.save')}
              onClick={() => setTransfer(row)}
            >
              <ArrowRightLeft size={18} strokeWidth={1.5} />
            </button>
          </AppTooltip>
        </div>
      ),
    }
  })

  const sortable = (column, label) => (
    <div className="sortable-header sortable-header-arrows" onClick={() => handleSort(column)}>
      {label}
      <SortArrows active={params.column === column} dir={params.dir} />
    </div>
  )

  const leadingColumns = [
    { key: 'reference', width: 160, label: sortable('reference', 'Referencia') },
    { key: 'destination', width: 130, label: sortable('destination', 'Destino') },
    { key: 'collection', width: 240, label: sortable('collection', 'Colección') },
    { key: 'garment_type', width: 240, label: sortable('garment_type', 'Tipo de prenda') },
    {
      key: 'units',
      width: 110,
      label: <div className="sortable-header text-center">Unidades</div>,
    },
  ]

  const trailingColumns = [
    {
      key: 'last_entry',
      width: 150,
      label: <div className="sortable-header text-center">Último ingreso</div>,
    },
    {
      key: 'acciones',
      width: 110,
      label: <div className="sortable-header text-center">Acciones</div>,
    },
  ]

  const sizeColumns = [
    ...new Map(
      formattedData.flatMap((item) =>
        item.stock.filter((size) => size.available > 0).map((size) => [size.id, size.name]),
      ),
    ).entries(),
  ]
    .map(([id, name]) => ({ id, name }))
    .sort((a, b) => a.id - b.id)

  const totalColumns = leadingColumns.length + (sizeColumns.length || 1) + trailingColumns.length

  const sizeCell = (item, size) => item.stock.find((entry) => entry.id === size.id)?.available || 0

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

  return (
    <CCard className="mb-4 p-3 p-md-4 shadow-sm border-0 animate-fade-in">
      <div className="list-header mb-3">
        <div className="d-flex align-items-center">
          <IoMdArrowDropright className="text-kanri-red" size={35} />
          <div className="font-montserrat d-flex flex-column lh-1">
            <span className="fw-bold fs-5 font-montserrat">Unidades almacenadas</span>
            <span className="list-parent-label">
              <FolderOpen size={13} />
              Proceso: <strong>{process?.name}</strong>
            </span>
          </div>
        </div>
        <div className="list-header-controls">
          <CButton
            className="d-flex align-items-center gap-2 font-poppins btn-primary-revolve me-2"
            onClick={() => onChangeView({ name: 'list', title: 'Listar Procesos' })}
          >
            <ArrowLeftCircle size={18} />
            <span>Volver</span>
          </CButton>
        </div>
      </div>
      <div className="list-summary">
        <div className="list-header-search">
          <Search size={15} className="list-header-search-icon" />
          <CFormInput
            className="font-inter"
            placeholder="Buscar referencia..."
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
              )} de ${data.meta.pagination.total} referencias`
            : 'Sin registros'}
        </small>
      </div>
      <div className="bg-white border rounded-3 overflow-hidden border-kanri mb-4">
        {!loaded ? (
          <HoldingSkeleton />
        ) : (
          <div className="table-responsive">
            <table className="table table-hover align-middle mb-0 text-center font-inter grid-table-management">
              <thead>
                <tr className="font-poppins">
                  {leadingColumns.map((col) => (
                    <th
                      key={col.key}
                      rowSpan={2}
                      className="text-center align-middle text-uppercase"
                      style={{ ...thStyle, minWidth: col.width }}
                    >
                      {col.label}
                    </th>
                  ))}
                  <th
                    colSpan={sizeColumns.length || 1}
                    className="text-center align-middle text-uppercase"
                    style={thStyleGroup}
                  >
                    Tallas
                  </th>
                  {trailingColumns.map((col) => (
                    <th
                      key={col.key}
                      rowSpan={2}
                      className="text-center align-middle text-uppercase"
                      style={{ ...thStyle, minWidth: col.width }}
                    >
                      {col.label}
                    </th>
                  ))}
                </tr>
                <tr className="font-poppins">
                  {sizeColumns.length > 0 ? (
                    sizeColumns.map((size) => (
                      <th
                        key={size.id}
                        className="text-center align-middle text-uppercase"
                        style={{ ...thStyleGroup, minWidth: '84px' }}
                      >
                        {size.name}
                      </th>
                    ))
                  ) : (
                    <th className="text-center align-middle" style={thStyleGroup}>
                      -
                    </th>
                  )}
                </tr>
              </thead>
              <tbody>
                {loading ? (
                  <tr>
                    <td colSpan={totalColumns} className="py-5 border-0">
                      <DataLoader />
                    </td>
                  </tr>
                ) : formattedData.length > 0 ? (
                  formattedData.map((item, index) => (
                    <tr
                      key={item.id}
                      className="list-row-fade"
                      style={{ animationDelay: `${Math.min(index, 15) * 25}ms` }}
                    >
                      {leadingColumns.map((col) => (
                        <td
                          key={col.key}
                          className="table-cell text-center"
                          style={{ minWidth: col.width }}
                        >
                          {item[col.key]}
                        </td>
                      ))}
                      {sizeColumns.length > 0 ? (
                        sizeColumns.map((size) => (
                          <td key={size.id} className="table-cell text-center">
                            {sizeCell(item, size)}
                          </td>
                        ))
                      ) : (
                        <td className="table-cell text-center">-</td>
                      )}
                      {trailingColumns.map((col) => (
                        <td key={col.key} className="table-cell text-center">
                          {item[col.key]}
                        </td>
                      ))}
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan={totalColumns} className="text-muted p-4">
                      <img src={no_data} className="img-fluid empty-state-img" />
                      <br />
                      No hay unidades almacenadas
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        )}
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
      <HoldingTransferModal
        visible={!!transfer}
        row={shownTransfer}
        process={process}
        fetchLotMovements={fetchLotMovements}
        save={save}
        onClose={() => setTransfer(null)}
        onSaved={() => fetchHolding({ ...params, search: searchInput })}
      />
    </CCard>
  )
}

export default Holding
