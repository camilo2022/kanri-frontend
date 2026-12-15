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
import { thStyle, thStyleGroup } from '@/components/StyleManagementCollection'
import { ArrowRight, RotateCcw, Search, TableProperties } from 'lucide-react'
import { useCallback, useEffect, useState } from 'react'
import AssistantChatService from '@/services/assistant-chat.service'
import AssistantAvatar from './AssistantAvatar'
import {
  applyFilters,
  buttonSummary,
  groupByReference,
  groupSummary,
  optionsOf,
  plural,
  processesOf,
  showsInline,
  sizeColumns,
  unitsOf,
  unitsOfSize,
} from '@/utils/assistantTransfers'

const formatDate = (value) => {
  if (!value) return null
  const date = new Date(`${value}T00:00:00`)
  if (Number.isNaN(date.getTime())) return value
  return [date.getDate(), date.getMonth() + 1, date.getFullYear()]
    .map((part) => String(part).padStart(2, '0'))
    .join('-')
}

const useTransfers = (messageId) => {
  const [data, setData] = useState(null)
  const [error, setError] = useState(null)
  const [loading, setLoading] = useState(false)

  const load = useCallback(async () => {
    setLoading(true)
    setError(null)
    const result = await AssistantChatService.getTransfers(messageId)
    if (result.error) setError(result.error)
    else setData(result)
    setLoading(false)
  }, [messageId])

  return { data, error, loading, load }
}

const Curve = ({ transfer }) => (
  <div className="assistant-tr-scroll">
    <div className="assistant-tr-curve" role="table" aria-label="Curva del traslado">
      <div className="assistant-tr-sizes" role="row">
        {transfer.sizes.map((size) => (
          <div className="assistant-tr-cell" role="cell" key={size.name}>
            <span className="assistant-tr-head">{size.name}</span>
            <strong>{size.units}</strong>
          </div>
        ))}
        <div className="assistant-tr-cell is-total" role="cell">
          <span className="assistant-tr-head">Total</span>
          <strong>{transfer.total}</strong>
        </div>
      </div>
    </div>
  </div>
)

const Transfer = ({ transfer }) => (
  <div className="assistant-tr-transfer">
    <div className="assistant-tr-route">
      <strong>{transfer.from || '—'}</strong>
      <ArrowRight size={16} aria-hidden="true" />
      <strong>{transfer.to || '—'}</strong>
      {transfer.bodega && <span className="assistant-tr-chip">{transfer.bodega}</span>}
      {transfer.date && <small>{formatDate(transfer.date)}</small>}
    </div>
    <Curve transfer={transfer} />
  </div>
)

const Groups = ({ transfers }) => (
  <div className="assistant-tr-groups">
    {groupByReference(transfers).map((group) => (
      <section className="assistant-tr-group" key={group.reference}>
        <header>
          <strong>{group.reference}</strong>
          <small>{groupSummary(group)}</small>
        </header>
        {group.transfers.map((transfer, index) => (
          <Transfer key={`${group.reference}-${index}`} transfer={transfer} />
        ))}
      </section>
    ))}
  </div>
)

const TransfersTable = ({ transfers }) => {
  const columns = sizeColumns(transfers)

  return (
    <div className="bg-white border rounded-3 overflow-hidden border-kanri">
      <div className="table-responsive assistant-tt-scroll">
        <table
          className="table align-middle mb-0 w-100 text-center"
          style={{ borderCollapse: 'separate', borderSpacing: 0 }}
        >
          <thead className="table-sticky-head">
            <tr className="font-poppins">
              {[
                ['REFERENCIA', 130],
                ['COLECCIÓN', 130],
                ['MARCA', 110],
              ].map(([title, width]) => (
                <th
                  key={title}
                  rowSpan={2}
                  className="text-center align-middle"
                  style={{ ...thStyle, minWidth: `${width}px` }}
                >
                  {title}
                </th>
              ))}
              <th colSpan={2} className="text-center align-middle" style={thStyleGroup}>
                PROCESO
              </th>
              {[
                ['DESTINO', 110],
                ['FECHA', 110],
              ].map(([title, width]) => (
                <th
                  key={title}
                  rowSpan={2}
                  className="text-center align-middle"
                  style={{ ...thStyle, minWidth: `${width}px` }}
                >
                  {title}
                </th>
              ))}
              <th
                colSpan={columns.length}
                className="text-center align-middle"
                style={thStyleGroup}
              >
                CURVA
              </th>
              <th
                rowSpan={2}
                className="text-center align-middle"
                style={{ ...thStyle, minWidth: '90px', borderRight: 0 }}
              >
                TOTAL
              </th>
            </tr>
            <tr className="font-poppins">
              {['DE', 'A'].map((title) => (
                <th
                  key={title}
                  className="text-center"
                  style={{ ...thStyleGroup, minWidth: '120px' }}
                >
                  {title}
                </th>
              ))}
              {columns.map((column) => (
                <th
                  key={column.id}
                  className="text-center"
                  style={{ ...thStyleGroup, minWidth: '56px' }}
                >
                  {column.name}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="font-inter">
            {groupByReference(transfers).map((group) =>
              group.transfers.map((transfer, index) => (
                <tr key={`${group.reference}-${index}`}>
                  {index === 0 && (
                    <>
                      <td
                        rowSpan={group.transfers.length}
                        className="table-cell assistant-tt-ref py-2 px-2 text-center align-middle fs-sm"
                      >
                        <strong>{group.reference}</strong>
                      </td>
                      <td
                        rowSpan={group.transfers.length}
                        className="table-cell py-2 px-2 text-center align-middle fs-sm"
                      >
                        {transfer.collection || '-'}
                      </td>
                      <td
                        rowSpan={group.transfers.length}
                        className="table-cell py-2 px-2 text-center align-middle fs-sm"
                      >
                        {transfer.trademark || '-'}
                      </td>
                    </>
                  )}
                  <td
                    className={`table-cell py-2 px-2 text-center align-middle fs-sm text-nowrap${index > 0 ? ' assistant-tt-continued' : ''}`}
                  >
                    {transfer.from || '-'}
                  </td>
                  <td className="table-cell py-2 px-2 text-center align-middle fs-sm text-nowrap">
                    {transfer.to || '-'}
                  </td>
                  <td className="table-cell py-2 px-2 text-center align-middle fs-sm">
                    {transfer.bodega || '-'}
                  </td>
                  <td className="table-cell py-2 px-2 text-center align-middle fs-sm text-nowrap">
                    {formatDate(transfer.date) || '-'}
                  </td>
                  {columns.map((column) => {
                    const units = unitsOfSize(transfer, column)
                    return (
                      <td
                        key={column.id}
                        className="table-cell py-2 px-2 text-center align-middle fs-sm"
                        style={{ background: 'var(--kanri-blue-wash)' }}
                      >
                        {units ? units : <span className="assistant-tt-zero">–</span>}
                      </td>
                    )
                  })}
                  <td className="table-cell py-2 px-2 text-center align-middle fs-sm fw-bold">
                    {transfer.total}
                  </td>
                </tr>
              )),
            )}
          </tbody>
        </table>
      </div>
    </div>
  )
}

const FilterSelect = ({ label, value, options, onChange }) => (
  <CFormSelect
    className="font-inter"
    aria-label={label}
    value={value}
    onChange={(event) => onChange(event.target.value)}
  >
    <option value="">{label}: todos</option>
    {options.map((option) => (
      <option key={option} value={option}>
        {option}
      </option>
    ))}
  </CFormSelect>
)

const Status = ({ loading, error, onRetry }) => {
  if (loading) {
    return (
      <div className="assistant-tr-status">
        <CSpinner size="sm" /> Cargando los traslados…
      </div>
    )
  }

  if (error) {
    return (
      <div className="assistant-tr-status is-error">
        <span>{error}</span>
        <CButton
          size="sm"
          color="danger"
          variant="outline"
          className="d-inline-flex align-items-center gap-1"
          onClick={onRetry}
        >
          <RotateCcw size={12} /> Reintentar
        </CButton>
      </div>
    )
  }

  return null
}

const Inline = ({ messageId }) => {
  const { data, error, loading, load } = useTransfers(messageId)

  useEffect(() => {
    load()
  }, [load])

  return (
    <div className="assistant-tr">
      <Status loading={loading} error={error} onRetry={load} />
      {data && data.transfers.length === 0 && (
        <div className="assistant-tr-status">Ya no hay traslados pendientes.</div>
      )}
      {data && data.transfers.length > 0 && <Groups transfers={data.transfers} />}
    </div>
  )
}

const Window = ({ messageId, info }) => {
  const [open, setOpen] = useState(false)
  const [query, setQuery] = useState('')
  const [filters, setFilters] = useState({ collection: '', trademark: '', process: '' })
  const { data, error, loading, load } = useTransfers(messageId)

  const setFilter = (name) => (value) => setFilters((current) => ({ ...current, [name]: value }))
  const filtering = query.trim() !== '' || Object.values(filters).some(Boolean)

  const show = () => {
    setOpen(true)
    if (!data) load()
  }

  const visible = data ? applyFilters(data.transfers, { query, ...filters }) : []

  return (
    <>
      <button type="button" className="assistant-tr-open" onClick={show}>
        <span className="assistant-tr-icon">
          <TableProperties size={22} aria-hidden="true" />
        </span>
        <span className="assistant-tr-open-text">
          <strong>Traslados pendientes por aceptar</strong>
          <small>{buttonSummary(info)}</small>
        </span>
        <span className="assistant-tr-open-go">Abrir</span>
      </button>
      <CModal
        visible={open}
        onClose={() => setOpen(false)}
        size="xl"
        alignment="center"
        scrollable
        className="font-inter"
      >
        <CModalHeader className="modal-header-soft">
          <CModalTitle className="modal-title-soft font-montserrat">
            Traslados pendientes por aceptar
            {data && (
              <small className="assistant-tr-sub">
                {plural(data.count, 'traslado', 'traslados')} ·{' '}
                {plural(groupByReference(data.transfers).length, 'referencia', 'referencias')} ·{' '}
                {data.units} unidades
              </small>
            )}
          </CModalTitle>
        </CModalHeader>
        <CModalBody>
          {loading && (
            <div
              className="assistant-preview-loading assistant-tt-loading is-working"
              role="status"
            >
              <AssistantAvatar size={150} state="think" idleWave={false} decorative />
              <span className="assistant-working-text">Blessi está armando la tabla…</span>
            </div>
          )}
          {data && (
            <div className="assistant-tt-tools">
              <div className="list-header-search">
                <Search size={15} className="list-header-search-icon" />
                <CFormInput
                  className="font-inter"
                  value={query}
                  placeholder="Buscar por referencia, colección, marca, proceso, destino o fecha…"
                  aria-label="Buscar traslados"
                  onChange={(event) => setQuery(event.target.value)}
                />
              </div>
              <div className="assistant-tt-filters">
                <FilterSelect
                  label="Colección"
                  value={filters.collection}
                  options={optionsOf(data.transfers, (transfer) => [transfer.collection])}
                  onChange={setFilter('collection')}
                />
                <FilterSelect
                  label="Marca"
                  value={filters.trademark}
                  options={optionsOf(data.transfers, (transfer) => [transfer.trademark])}
                  onChange={setFilter('trademark')}
                />
                <FilterSelect
                  label="Proceso"
                  value={filters.process}
                  options={optionsOf(data.transfers, processesOf)}
                  onChange={setFilter('process')}
                />
              </div>
            </div>
          )}
          <Status loading={false} error={error} onRetry={load} />
          {data && filtering && (
            <div className="assistant-tr-found">
              {plural(visible.length, 'traslado', 'traslados')} de {data.count} · {unitsOf(visible)}{' '}
              unidades
            </div>
          )}
          {data && data.transfers.length === 0 && (
            <div className="assistant-tr-status">Ya no hay traslados pendientes.</div>
          )}
          {data && data.transfers.length > 0 && visible.length === 0 && (
            <div className="assistant-tr-status">
              No hay traslados que coincidan con la búsqueda y los filtros.
            </div>
          )}
          {visible.length > 0 && <TransfersTable transfers={visible} />}
        </CModalBody>
      </CModal>
    </>
  )
}

const AssistantTransfers = ({ messageId, info }) =>
  showsInline(info) ? (
    <Inline messageId={messageId} />
  ) : (
    <Window messageId={messageId} info={info} />
  )

export default AssistantTransfers
