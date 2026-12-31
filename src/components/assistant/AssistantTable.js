import { useEffect, useMemo, useState } from 'react'
import {
  CButton,
  CFormInput,
  CFormSelect,
  CModal,
  CModalBody,
  CModalTitle,
  CPagination,
  CPaginationItem,
  CSpinner,
} from '@coreui/react'
import {
  BadgeAlert,
  ChevronLeft,
  ChevronRight,
  ChevronsLeft,
  ChevronsRight,
  FileSpreadsheet,
  Info,
  RotateCcw,
  Search,
  SearchX,
  TableProperties,
} from 'lucide-react'
import AppTooltip from '@/components/AppTooltip'
import SortArrows from '@/components/SortArrows'
import { thStyle, thStyleGroup } from '@/components/StyleManagementCollection'
import downloadExcel from '@/utils/downloadExcel'
import {
  DEFAULT_PER_PAGE,
  PER_PAGE_OPTIONS,
  clampPage,
  curveCell,
  curveColumns,
  displayOf,
  mergeIndices,
  mergeSpans,
  pageRows,
  pageWindow,
  rangeLabel,
  shouldLoad,
  totalPages,
} from '@/utils/assistantTables'
import tableLayout from '@/utils/tableLayout'
import AssistantAvatar from './AssistantAvatar'
import { useAssistant } from './AssistantContext'
import ModalHeader from '@/components/ModalHeader'

const label = (column) => {
  const text = column.replace(/_/g, ' ').trim()
  return text.charAt(0).toUpperCase() + text.slice(1)
}

const when = (value) =>
  new Date(value).toLocaleString('es-CO', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  })

const day = (value) =>
  new Date(value).toLocaleDateString('es-CO', { day: 'numeric', month: 'long', year: 'numeric' })

const count = (value) => Number(value).toLocaleString('es-CO')

const compare = (a, b) => {
  if (a === null || a === '') return 1
  if (b === null || b === '') return -1
  if (typeof a === 'number' && typeof b === 'number') return a - b
  return String(a).localeCompare(String(b), 'es', { numeric: true, sensitivity: 'base' })
}

const CURVE_CELL = { background: 'var(--kanri-blue-wash)' }

const SortHeader = ({ column, index, sort, onSort, ...props }) => (
  <th className="text-center align-middle text-uppercase" {...props} onClick={() => onSort(index)}>
    <div className="sortable-header sortable-header-arrows">
      {label(column)}
      <SortArrows active={sort.column === index} dir={sort.direction} />
    </div>
  </th>
)

const GridTable = ({ columns, groups, rows, merge, sort, onSort, scrollable }) => {
  const { order, cells, grouped } = useMemo(() => tableLayout(columns, groups), [columns, groups])
  const curve = useMemo(() => curveColumns(columns, groups), [columns, groups])
  const spans = useMemo(() => mergeSpans(rows, merge), [rows, merge])

  return (
    <div className="bg-white border rounded-3 overflow-hidden border-kanri assistant-grid">
      <div className={`table-responsive${scrollable ? ' assistant-tt-scroll' : ''}`}>
        <table className="table table-hover align-middle mb-0 text-center font-inter grid-table-management">
          <thead className="table-sticky-head">
            <tr className="font-poppins">
              {cells.map((cell) =>
                cell.title ? (
                  <th
                    key={`group-${cell.title}`}
                    colSpan={cell.indices.length}
                    className="text-center align-middle text-uppercase"
                    style={thStyleGroup}
                  >
                    {cell.title}
                  </th>
                ) : (
                  <SortHeader
                    key={columns[cell.indices[0]]}
                    column={columns[cell.indices[0]]}
                    index={cell.indices[0]}
                    sort={sort}
                    onSort={onSort}
                    rowSpan={grouped ? 2 : 1}
                    style={thStyle}
                  />
                ),
              )}
            </tr>
            {grouped && (
              <tr className="font-poppins">
                {cells
                  .filter((cell) => cell.title)
                  .flatMap((cell) =>
                    cell.indices.map((index) => (
                      <SortHeader
                        key={columns[index]}
                        column={columns[index]}
                        index={index}
                        sort={sort}
                        onSort={onSort}
                        style={thStyleGroup}
                      />
                    )),
                  )}
              </tr>
            )}
          </thead>
          <tbody>
            {rows.map((row, position) => {
              let first = true

              return (
                <tr key={position}>
                  {order.map((index) => {
                    const span = spans[index]?.[position]
                    if (span === 0) return null

                    // La primera celda que se dibuja en una fila cuyas columnas iniciales están combinadas conserva la línea que la separa
                    const continued = first && index !== order[0]
                    first = false

                    return (
                      <td
                        key={index}
                        rowSpan={span > 1 ? span : undefined}
                        style={curve.has(index) ? CURVE_CELL : undefined}
                        className={`table-cell py-2 px-2 text-center align-middle fs-sm${continued ? ' assistant-tt-continued' : ''}`}
                      >
                        {curve.has(index) ? curveCell(row[index]) : (row[index] ?? '')}
                      </td>
                    )
                  })}
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>
    </div>
  )
}

const ExcelButton = ({ exporting, disabled, onClick, large = false }) => (
  <AppTooltip content="Descargar Excel" placement="bottom">
    <button
      type="button"
      className={`assistant-excel${large ? ' is-large' : ''}`}
      aria-label="Descargar Excel"
      disabled={disabled}
      onClick={onClick}
    >
      {exporting ? <CSpinner size="sm" /> : <FileSpreadsheet size={large ? 20 : 14} />}
    </button>
  </AppTooltip>
)

const Pager = ({ page, pages, perPage, total, onPage, onPerPage }) => {
  const { pages: numbers, start, end } = pageWindow(page, pages)

  return (
    <div className="list-footer font-poppins assistant-table-footer">
      <div className="d-flex align-items-center gap-2 text-muted small">
        Ver
        <CFormSelect
          className="per-page-select"
          size="sm"
          value={perPage}
          onChange={(event) => onPerPage(Number(event.target.value))}
        >
          {PER_PAGE_OPTIONS.map((option) => (
            <option key={option} value={option}>
              {option}
            </option>
          ))}
        </CFormSelect>
        registros por página
      </div>
      <div className="d-flex align-items-center flex-wrap gap-3 ms-auto">
        <small className="text-muted font-inter">{rangeLabel(page, perPage, total)}</small>
        <CPagination size="sm" aria-label="Navegación de páginas">
          <CPaginationItem
            aria-label="Primera página"
            disabled={page === 1}
            onClick={() => onPage(1)}
          >
            <ChevronsLeft size={14} />
          </CPaginationItem>
          <CPaginationItem
            aria-label="Página anterior"
            disabled={page === 1}
            onClick={() => onPage(page - 1)}
          >
            <ChevronLeft size={14} />
          </CPaginationItem>
          {start > 1 && <CPaginationItem disabled>...</CPaginationItem>}
          {numbers.map((number) => (
            <CPaginationItem
              className="cursor-pointer"
              key={number}
              aria-label={`Página ${number}`}
              active={number === page}
              onClick={() => onPage(number)}
            >
              {number}
            </CPaginationItem>
          ))}
          {end < pages && <CPaginationItem disabled>...</CPaginationItem>}
          <CPaginationItem
            aria-label="Página siguiente"
            disabled={page === pages}
            onClick={() => onPage(page + 1)}
          >
            <ChevronRight size={14} />
          </CPaginationItem>
          <CPaginationItem
            aria-label="Última página"
            disabled={page === pages}
            onClick={() => onPage(pages)}
          >
            <ChevronsRight size={14} />
          </CPaginationItem>
        </CPagination>
      </div>
    </div>
  )
}

const NoMatches = () => (
  <div className="assistant-table-empty">
    <span className="assistant-table-sad">
      <AssistantAvatar size={64} round state="idle" idleWave={false} decorative />
      <SearchX size={18} aria-hidden="true" />
    </span>
    <span>No hay filas que coincidan con la búsqueda.</span>
  </div>
)

const TableView = ({ title, data, compact = false }) => {
  const [search, setSearch] = useState('')
  const [sort, setSort] = useState({ column: null, direction: 'asc' })
  const [page, setPage] = useState(1)
  const [perPage, setPerPage] = useState(DEFAULT_PER_PAGE)
  const [exporting, setExporting] = useState(false)

  const merge = useMemo(() => mergeIndices(data.columns, data.merge), [data.columns, data.merge])
  const searchable = useMemo(() => data.rows.map((row) => row.join(' ').toLowerCase()), [data.rows])

  const rows = useMemo(() => {
    const text = search.trim().toLowerCase()
    let result = text
      ? data.rows.filter((row, index) => searchable[index].includes(text))
      : data.rows
    if (sort.column !== null) {
      const factor = sort.direction === 'asc' ? 1 : -1
      result = [...result].sort((a, b) => factor * compare(a[sort.column], b[sort.column]))
    }
    return result
  }, [data.rows, searchable, search, sort])

  const pages = totalPages(rows.length, perPage)
  const current = clampPage(page, rows.length, perPage)
  const visible = compact ? rows : pageRows(rows, current, perPage)

  const onSearch = (value) => {
    setSearch(value)
    setPage(1)
  }

  const onSort = (column) => {
    setSort((state) => ({
      column,
      direction: state.column === column && state.direction === 'asc' ? 'desc' : 'asc',
    }))
    setPage(1)
  }

  const exportExcel = async () => {
    setExporting(true)
    try {
      await downloadExcel(title, data.columns, rows, data.groups, data.columns.map(label))
    } finally {
      setExporting(false)
    }
  }

  if (compact) {
    return (
      <div className="assistant-table-line">
        <div className="assistant-table-card is-inline">
          <div className="assistant-table-head">
            <strong>{title}</strong>
          </div>
          <Notices data={data} />
          {rows.length ? (
            <GridTable
              columns={data.columns}
              groups={data.groups}
              rows={visible}
              merge={merge}
              sort={sort}
              onSort={onSort}
            />
          ) : (
            <NoMatches />
          )}
        </div>
        <ExcelButton
          exporting={exporting}
          disabled={exporting || !rows.length}
          onClick={exportExcel}
        />
      </div>
    )
  }

  return (
    <div className="assistant-table-view">
      <div className="assistant-table-tools">
        <div className="list-header-search assistant-table-search">
          <Search size={15} className="list-header-search-icon" />
          <CFormInput
            className="font-inter"
            placeholder="Buscar en la tabla"
            aria-label="Buscar en la tabla"
            value={search}
            onChange={(event) => onSearch(event.target.value)}
          />
        </div>
        <ExcelButton
          large
          exporting={exporting}
          disabled={exporting || !rows.length}
          onClick={exportExcel}
        />
      </div>
      {rows.length ? (
        <>
          <GridTable
            columns={data.columns}
            groups={data.groups}
            rows={visible}
            merge={merge}
            sort={sort}
            onSort={onSort}
            scrollable
          />
          <Pager
            page={current}
            pages={pages}
            perPage={perPage}
            total={rows.length}
            onPage={setPage}
            onPerPage={(value) => {
              setPerPage(value)
              setPage(1)
            }}
          />
        </>
      ) : (
        <NoMatches />
      )}
    </div>
  )
}

const Notices = ({ data }) => (
  <>
    {data.truncated && (
      <div className="assistant-table-note is-warning">
        <BadgeAlert size={14} />
        <span>
          Se muestran las primeras {count(data.rows.length)} filas y la consulta tiene más. Pídele a
          Blessi un filtro (por proceso, fecha o marca) para ver el resto.
        </span>
      </div>
    )}
  </>
)

const useTableData = (messageId, index, enabled) => {
  const { loadTable } = useAssistant()
  const [state, setState] = useState({ data: null, error: null, unavailable: false })

  useEffect(() => {
    if (!enabled) return undefined
    let active = true
    loadTable(messageId, index).then((result) => {
      if (!active) return
      setState(
        result.unavailable
          ? { data: null, error: null, unavailable: true }
          : result.error
            ? { data: null, error: result.error, unavailable: false }
            : { data: result.table, error: null, unavailable: false },
      )
    })
    return () => {
      active = false
    }
  }, [enabled, loadTable, messageId, index])

  return state
}

const LoadError = ({ error, onRetry }) => (
  <div className="assistant-table-note is-error">
    <BadgeAlert size={14} />
    <span>{error}</span>
    <CButton
      size="sm"
      color="danger"
      variant="outline"
      className="d-inline-flex align-items-center gap-1 ms-auto"
      onClick={onRetry}
    >
      <RotateCcw size={12} /> Reintentar
    </CButton>
  </div>
)

const Unavailable = () => (
  <div className="assistant-table-note is-muted">
    <Info size={14} />
    <span>Esta tabla ya no está disponible.</span>
  </div>
)

const UnavailableCard = ({ title }) => (
  <div className="assistant-tr-open is-unavailable">
    <span className="assistant-tr-icon">
      <TableProperties size={22} aria-hidden="true" />
    </span>
    <span className="assistant-tr-open-text">
      <strong>{title}</strong>
      <small>Esta tabla ya no está disponible.</small>
    </span>
  </div>
)

const LoadingCard = ({ title }) => (
  <div className="assistant-tr-open is-loading" role="status">
    <span className="assistant-tr-icon">
      <TableProperties size={22} aria-hidden="true" />
    </span>
    <span className="assistant-tr-open-text">
      <strong>{title}</strong>
      <small>Cargando la tabla…</small>
    </span>
    <CSpinner size="sm" className="assistant-tr-open-spinner" />
  </div>
)

const Loading = () => (
  <div className="assistant-preview-loading assistant-tt-loading is-working" role="status">
    <AssistantAvatar size={150} state="think" idleWave={false} decorative />
    <span className="assistant-working-text">Blessi está armando la tabla…</span>
  </div>
)

const InlineTable = ({ messageId, table, onRetry }) => {
  const { data, error, unavailable } = useTableData(messageId, table.index, true)

  if (data) return <TableView title={table.title} data={data} compact />

  if (unavailable) return <UnavailableCard title={table.title} />

  if (!error) return <LoadingCard title={table.title} />

  return (
    <div className="assistant-table-card is-inline is-error">
      <div className="assistant-table-head">
        <strong>{table.title}</strong>
      </div>
      <LoadError error={error} onRetry={onRetry} />
    </div>
  )
}

const WindowBody = ({ messageId, table, opened, onRetry }) => {
  const { data, error, unavailable } = useTableData(messageId, table.index, opened)

  return (
    <>
      {!data && !error && !unavailable && <Loading />}
      {unavailable && <Unavailable />}
      {error && <LoadError error={error} onRetry={onRetry} />}
      {data && (
        <>
          <Notices data={data} />
          <TableView title={table.title} data={data} />
        </>
      )}
    </>
  )
}

const WindowTable = ({ messageId, table }) => {
  const [open, setOpen] = useState(false)
  const [opened, setOpened] = useState(false)
  const [attempt, setAttempt] = useState(0)

  const show = () => {
    setOpened(true)
    setOpen(true)
  }

  return (
    <>
      <button type="button" className="assistant-tr-open" onClick={show}>
        <span className="assistant-tr-icon">
          <TableProperties size={22} aria-hidden="true" />
        </span>
        <span className="assistant-tr-open-text">
          <strong>{table.title}</strong>
        </span>
        <span className="assistant-tr-open-go">Abrir</span>
      </button>
      <CModal
        visible={open}
        onClose={() => setOpen(false)}
        size="xl"
        alignment="center"
        className="font-montserrat"
      >
        <ModalHeader className="modal-header-soft">
          <CModalTitle className="modal-title-soft">{table.title}</CModalTitle>
        </ModalHeader>
        <CModalBody>
          <WindowBody
            key={attempt}
            messageId={messageId}
            table={table}
            opened={shouldLoad({ display: 'window', opened })}
            onRetry={() => setAttempt((current) => current + 1)}
          />
        </CModalBody>
      </CModal>
    </>
  )
}

const AssistantTable = ({ messageId, table }) => {
  const [attempt, setAttempt] = useState(0)

  if (table.available === false) return <UnavailableCard title={table.title} />

  if (displayOf(table) === 'inline') {
    return (
      <InlineTable
        key={attempt}
        messageId={messageId}
        table={table}
        onRetry={() => setAttempt((current) => current + 1)}
      />
    )
  }

  return <WindowTable messageId={messageId} table={table} />
}

export default AssistantTable
