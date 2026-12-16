import { useEffect, useMemo, useState } from 'react'
import {
  CButton,
  CFormInput,
  CFormSelect,
  CModal,
  CModalBody,
  CModalHeader,
  CModalTitle,
  CSpinner,
} from '@coreui/react'
import { BadgeAlert, Download, Info, RotateCcw, Search, TableProperties } from 'lucide-react'
import SortArrows from '@/components/SortArrows'
import { thStyle, thStyleGroup } from '@/components/StyleManagementCollection'
import downloadExcel from '@/utils/downloadExcel'
import {
  ROWS_STEP,
  applyColumnFilters,
  displayOf,
  filterColumns,
  filterOptions,
  hasMore,
  mergeIndices,
  mergeSpans,
  nearBottom,
  nextShown,
  shouldLoad,
  shownLabel,
  shownRows,
} from '@/utils/assistantTables'
import tableLayout from '@/utils/tableLayout'
import { useAssistant } from './AssistantContext'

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

const SortHeader = ({ column, index, sort, onSort, ...props }) => (
  <th className="text-center align-middle text-uppercase" {...props} onClick={() => onSort(index)}>
    <div className="sortable-header sortable-header-arrows">
      {label(column)}
      <SortArrows active={sort.column === index} dir={sort.direction} />
    </div>
  </th>
)

const GridTable = ({ columns, groups, rows, merge, sort, onSort, scrollable, onBottom }) => {
  const { order, cells, grouped } = useMemo(() => tableLayout(columns, groups), [columns, groups])
  const spans = useMemo(() => mergeSpans(rows, merge), [rows, merge])

  return (
    <div className="bg-white border rounded-3 overflow-hidden border-kanri assistant-grid">
      <div
        className={`table-responsive${scrollable ? ' assistant-tt-scroll' : ''}`}
        onScroll={(event) => nearBottom(event.currentTarget) && onBottom()}
      >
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
            {rows.map((row, position) => (
              <tr key={position}>
                {order.map((index) => {
                  const span = spans[index]?.[position]
                  if (span === 0) return null

                  return (
                    <td
                      key={index}
                      rowSpan={span > 1 ? span : undefined}
                      className="table-cell py-2 px-2 text-center align-middle fs-sm"
                    >
                      {row[index] ?? ''}
                    </td>
                  )
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}

const ExcelButton = ({ exporting, disabled, onClick }) => (
  <CButton
    variant="outline"
    className="font-poppins btn-primary-dark d-flex align-items-center gap-2 list-header-action"
    disabled={disabled}
    onClick={onClick}
  >
    {exporting ? <CSpinner size="sm" /> : <Download size={16} />}
    Excel
  </CButton>
)

const TableView = ({ title, data, compact = false }) => {
  const [search, setSearch] = useState('')
  const [sort, setSort] = useState({ column: null, direction: 'asc' })
  const [selected, setSelected] = useState({})
  const [shown, setShown] = useState(ROWS_STEP)
  const [exporting, setExporting] = useState(false)

  const merge = useMemo(() => mergeIndices(data.columns, data.merge), [data.columns, data.merge])
  const filters = useMemo(
    () => (compact ? [] : filterColumns(data.columns, data.rows, data.filters)),
    [compact, data.columns, data.rows, data.filters],
  )
  const searchable = useMemo(() => data.rows.map((row) => row.join(' ').toLowerCase()), [data.rows])

  const rows = useMemo(() => {
    const text = search.trim().toLowerCase()
    let result = text
      ? data.rows.filter((row, index) => searchable[index].includes(text))
      : data.rows
    result = applyColumnFilters(result, selected)
    if (sort.column !== null) {
      const factor = sort.direction === 'asc' ? 1 : -1
      result = [...result].sort((a, b) => factor * compare(a[sort.column], b[sort.column]))
    }
    return result
  }, [data.rows, searchable, search, selected, sort])

  const visible = useMemo(() => rows.slice(0, shownRows(shown, rows.length)), [rows, shown])

  const onSearch = (value) => {
    setSearch(value)
    setShown(ROWS_STEP)
  }

  const onFilter = (column, value) => {
    setSelected((current) => ({ ...current, [column]: value }))
    setShown(ROWS_STEP)
  }

  const onSort = (column) => {
    setSort((current) => ({
      column,
      direction: current.column === column && current.direction === 'asc' ? 'desc' : 'asc',
    }))
    setShown(ROWS_STEP)
  }

  const exportExcel = async () => {
    setExporting(true)
    try {
      await downloadExcel(title, data.columns, rows, data.groups, data.columns.map(label))
    } finally {
      setExporting(false)
    }
  }

  return (
    <>
      {compact ? (
        <div className="assistant-table-tools is-compact">
          <ExcelButton
            exporting={exporting}
            disabled={exporting || !rows.length}
            onClick={exportExcel}
          />
        </div>
      ) : (
        <>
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
              exporting={exporting}
              disabled={exporting || !rows.length}
              onClick={exportExcel}
            />
          </div>
          {filters.length > 0 && (
            <div className="assistant-table-filters">
              {filters.map((column) => (
                <CFormSelect
                  key={column}
                  className="font-inter"
                  aria-label={label(data.columns[column])}
                  value={selected[column] ?? ''}
                  onChange={(event) => onFilter(column, event.target.value)}
                >
                  <option value="">{label(data.columns[column])}: todos</option>
                  {filterOptions(data.rows, column).map((option) => (
                    <option key={option} value={option}>
                      {option}
                    </option>
                  ))}
                </CFormSelect>
              ))}
            </div>
          )}
          <div className="assistant-table-shown">{shownLabel(visible.length, rows.length)}</div>
        </>
      )}
      {rows.length ? (
        <GridTable
          columns={data.columns}
          groups={data.groups}
          rows={visible}
          merge={merge}
          sort={sort}
          onSort={onSort}
          scrollable={!compact}
          onBottom={() =>
            hasMore(visible.length, rows.length) && setShown(nextShown(visible.length, rows.length))
          }
        />
      ) : (
        <div className="assistant-table-empty">No hay filas que coincidan con la búsqueda.</div>
      )}
    </>
  )
}

const Notices = ({ data }) => (
  <>
    {data.refreshed && (
      <div className="assistant-table-note">
        <Info size={14} />
        <span>
          Datos actualizados al {when(data.loadedAt)}. Cuando Blessi respondió (
          {day(data.answeredAt)}) eran {count(data.originalTotal)}
          {data.total !== data.originalTotal ? `; ahora son ${count(data.total)}.` : '.'}
        </span>
      </div>
    )}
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
  const [state, setState] = useState({ data: null, error: null })

  useEffect(() => {
    if (!enabled) return undefined
    let active = true
    loadTable(messageId, index).then((result) => {
      if (!active) return
      setState(
        result.error ? { data: null, error: result.error } : { data: result.table, error: null },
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

const Loading = () => (
  <div className="assistant-table-loading">
    <CSpinner size="sm" /> Cargando la tabla
  </div>
)

const InlineTable = ({ messageId, table, onRetry }) => {
  const { data, error } = useTableData(messageId, table.index, true)

  return (
    <div className={`assistant-table-card is-inline${error ? ' is-error' : ''}`}>
      <div className="assistant-table-head">
        <strong>{table.title}</strong>
      </div>
      {!data && !error && <Loading />}
      {error && <LoadError error={error} onRetry={onRetry} />}
      {data && (
        <>
          <Notices data={data} />
          <TableView title={table.title} data={data} compact />
        </>
      )}
    </div>
  )
}

const WindowBody = ({ messageId, table, opened, onRetry }) => {
  const { data, error } = useTableData(messageId, table.index, opened)

  return (
    <>
      {!data && !error && <Loading />}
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
        <CModalHeader className="modal-header-soft">
          <CModalTitle className="modal-title-soft">{table.title}</CModalTitle>
        </CModalHeader>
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
