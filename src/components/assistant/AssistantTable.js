import { useEffect, useMemo, useRef, useState } from 'react'
import { CButton, CModal, CModalBody, CModalHeader, CModalTitle, CSpinner } from '@coreui/react'
import {
  ArrowDown,
  ArrowUp,
  BadgeAlert,
  Download,
  Info,
  Maximize2,
  RotateCcw,
  Search,
} from 'lucide-react'
import downloadExcel from '@/utils/downloadExcel'
import tableLayout from '@/utils/tableLayout'
import { useAssistant } from './AssistantContext'

const ROW_HEIGHT = 34
const COLUMN_MIN = 150
const OVERSCAN = 8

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

const VirtualRows = ({ columns, groups, rows, height, sort, onSort }) => {
  const box = useRef(null)
  const [scrollTop, setScrollTop] = useState(0)
  const { order, cells, grouped } = useMemo(() => tableLayout(columns, groups), [columns, groups])
  const template = `repeat(${columns.length}, minmax(${COLUMN_MIN}px, 1fr))`
  const start = Math.max(Math.floor(scrollTop / ROW_HEIGHT) - OVERSCAN, 0)
  const end = Math.min(start + Math.ceil(height / ROW_HEIGHT) + OVERSCAN * 2, rows.length)

  useEffect(() => {
    if (box.current) box.current.scrollTop = 0
  }, [rows])

  return (
    <div
      ref={box}
      className="assistant-vt"
      style={{ height }}
      onScroll={(event) => setScrollTop(event.currentTarget.scrollTop)}
    >
      <div className="assistant-vt-inner" style={{ minWidth: columns.length * COLUMN_MIN }}>
        <div
          className={`assistant-vt-head${grouped ? ' is-grouped' : ''}`}
          style={{ gridTemplateColumns: template }}
        >
          {cells.flatMap((cell) => {
            const header = (index, extra) => (
              <button
                type="button"
                key={columns[index]}
                className="assistant-vt-th"
                style={extra}
                onClick={() => onSort(index)}
              >
                <span>{label(columns[index])}</span>
                {sort.column === index &&
                  (sort.direction === 'asc' ? <ArrowUp size={12} /> : <ArrowDown size={12} />)}
              </button>
            )

            if (!cell.title) {
              return header(
                cell.indices[0],
                grouped ? { gridColumn: cell.start, gridRow: '1 / span 2' } : undefined,
              )
            }

            return [
              <span
                key={`group-${cell.title}`}
                className="assistant-vt-group"
                style={{ gridColumn: `${cell.start} / span ${cell.indices.length}`, gridRow: 1 }}
              >
                {cell.title}
              </span>,
              ...cell.indices.map((index, offset) =>
                header(index, { gridColumn: cell.start + offset, gridRow: 2 }),
              ),
            ]
          })}
        </div>
        <div className="assistant-vt-body" style={{ height: rows.length * ROW_HEIGHT }}>
          {rows.slice(start, end).map((row, offset) => (
            <div
              key={start + offset}
              className="assistant-vt-row"
              style={{
                top: (start + offset) * ROW_HEIGHT,
                height: ROW_HEIGHT,
                gridTemplateColumns: template,
              }}
            >
              {order.map((index) => (
                <span key={index} className="assistant-vt-td" title={row[index] ?? ''}>
                  {row[index] ?? ''}
                </span>
              ))}
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}

const TableView = ({ title, data, height }) => {
  const [search, setSearch] = useState('')
  const [sort, setSort] = useState({ column: null, direction: 'asc' })
  const [exporting, setExporting] = useState(false)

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

  const onSort = (column) =>
    setSort((current) => ({
      column,
      direction: current.column === column && current.direction === 'asc' ? 'desc' : 'asc',
    }))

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
      <div className="assistant-table-tools">
        <div className="assistant-table-search">
          <Search size={14} />
          <input
            type="text"
            className="custom-input"
            placeholder="Buscar en la tabla"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
          />
        </div>
        <span className="assistant-table-count">
          {search.trim()
            ? `${count(rows.length)} de ${count(data.rows.length)} filas`
            : `${count(data.rows.length)} filas`}
        </span>
        <CButton
          color="primary"
          size="sm"
          variant="outline"
          className="d-inline-flex align-items-center gap-1"
          disabled={exporting || !rows.length}
          onClick={exportExcel}
        >
          {exporting ? <CSpinner size="sm" /> : <Download size={14} />}
          Descargar Excel
        </CButton>
      </div>
      {rows.length ? (
        <VirtualRows
          columns={data.columns}
          groups={data.groups}
          rows={rows}
          height={height}
          sort={sort}
          onSort={onSort}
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

const TableCard = ({ messageId, table, onRetry }) => {
  const { loadTable } = useAssistant()
  const [data, setData] = useState(null)
  const [error, setError] = useState(null)
  const [expanded, setExpanded] = useState(false)

  useEffect(() => {
    let active = true
    loadTable(messageId, table.index).then((result) => {
      if (!active) return
      if (result.error) setError(result.error)
      else setData(result.table)
    })
    return () => {
      active = false
    }
  }, [loadTable, messageId, table.index])

  return (
    <div className={`assistant-table-card${error ? ' is-error' : ''}`}>
      <div className="assistant-table-head">
        <strong>{table.title}</strong>
        {data && (
          <button
            type="button"
            className="assistant-table-expand"
            aria-label="Ampliar la tabla"
            onClick={() => setExpanded(true)}
          >
            <Maximize2 size={14} />
          </button>
        )}
      </div>
      {!data && !error && (
        <div className="assistant-table-loading">
          <CSpinner size="sm" /> Cargando la tabla
        </div>
      )}
      {error && (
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
      )}
      {data && (
        <>
          <Notices data={data} />
          <TableView title={table.title} data={data} height={300} />
          <CModal
            visible={expanded}
            onClose={() => setExpanded(false)}
            size="xl"
            alignment="center"
            className="font-montserrat"
          >
            <CModalHeader className="modal-header-soft">
              <CModalTitle className="modal-title-soft">{table.title}</CModalTitle>
            </CModalHeader>
            <CModalBody>
              <Notices data={data} />
              <TableView
                title={table.title}
                data={data}
                height={Math.round(window.innerHeight * 0.6)}
              />
            </CModalBody>
          </CModal>
        </>
      )}
    </div>
  )
}

const AssistantTable = ({ messageId, table }) => {
  const [attempt, setAttempt] = useState(0)

  return (
    <TableCard
      key={attempt}
      messageId={messageId}
      table={table}
      onRetry={() => setAttempt((current) => current + 1)}
    />
  )
}

export default AssistantTable
