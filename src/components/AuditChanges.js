import { useState } from 'react'
import { FunnelX, ArrowRight } from 'lucide-react'
import dayjs from 'dayjs'

const FIELD_LABELS = {
  id: 'ID',
  name: 'Nombre',
  names: 'Nombres',
  last_names: 'Apellidos',
  description: 'Descripción',
  code: 'Código',
  email: 'Correo',
  phone: 'Teléfono',
  address: 'Dirección',
  status: 'Estado',
  active: 'Activo',
  settings: 'Configuración',
  item_id: 'Ítem',
  reference: 'Referencia',
  observations: 'Observaciones',
  created_at: 'Creado',
  updated_at: 'Actualizado',
  deleted_at: 'Eliminado',
  garment_type_id: 'Tipo de prenda',
  wash_tone_id: 'Tono de lavado',
  color_id: 'Color',
  waistband_type_id: 'Tipo de pretina',
  boot_type_id: 'Tipo de bota',
  yoke_type_id: 'Tipo de cotilla',
  back_type_id: 'Tipo de trasero',
  subgroup_id: 'Subgrupo',
  group_id: 'Grupo',
  category_id: 'Categoría',
  subcategory_id: 'Subcategoría',
  supplier_id: 'Proveedor',
  blood_type_id: 'Tipo de sangre',
  document_type_id: 'Tipo de documento',
  gender_id: 'Género',
  permission_id: 'Permiso',
  trademark_id: 'Marca',
  collection_id: 'Colección',
  product_id: 'Producto',
  technical_sheet_id: 'Ficha técnica',
  production_order_id: 'Orden de producción',
  production_order_detail_id: 'Detalle de la orden',
  size_id: 'Talla',
  model_id: 'Modelo',
  position_id: 'Cargo',
  area_id: 'Área',
  user_id: 'Usuario',
  role_id: 'Rol',
  quantity: 'Cantidad',
  movement_id: 'Movimiento',
  movement_detail_id: 'Detalle de movimiento',
  model_type: 'Tipo de modelo',
  date: 'Fecha',
  type: 'Tipo',
  title: 'Título',
  consecutive: 'Consecutivo',
  workstation: 'Estación de trabajo',
}

export const fieldLabel = (key) =>
  FIELD_LABELS[key] ||
  key
    .replace(/_id$/, '')
    .replace(/_/g, ' ')
    .replace(/^./, (c) => c.toUpperCase())

/** Convierte el user agent en "Chrome 150 · Windows (Computador)". */
export const parseDevice = (ua) => {
  if (!ua) return null
  if (/symfony/i.test(ua)) return 'Sistema (comando o proceso interno)'
  if (/expo|okhttp|cfnetwork/i.test(ua) && !/mozilla/i.test(ua)) {
    return /android|okhttp/i.test(ua) ? 'App móvil · Android' : 'App móvil · iPhone'
  }
  let browser = null
  let m
  if ((m = /edg\/(\d+)/i.exec(ua))) browser = `Edge ${m[1]}`
  else if ((m = /opr\/(\d+)/i.exec(ua))) browser = `Opera ${m[1]}`
  else if ((m = /(?:chrome|crios)\/(\d+)/i.exec(ua))) browser = `Chrome ${m[1]}`
  else if ((m = /firefox\/(\d+)/i.exec(ua))) browser = `Firefox ${m[1]}`
  else if ((m = /version\/(\d+).*safari/i.exec(ua))) browser = `Safari ${m[1]}`

  let os = 'Dispositivo desconocido'
  let kind = ''
  if (/iphone/i.test(ua)) [os, kind] = ['iPhone', 'Celular']
  else if (/ipad/i.test(ua)) [os, kind] = ['iPad', 'Tableta']
  else if (/android/i.test(ua)) [os, kind] = ['Android', /mobile/i.test(ua) ? 'Celular' : 'Tableta']
  else if (/windows/i.test(ua)) [os, kind] = ['Windows', 'Computador']
  else if (/mac os x|macintosh/i.test(ua)) [os, kind] = ['macOS', 'Computador']
  else if (/linux/i.test(ua)) [os, kind] = ['Linux', 'Computador']
  return `${browser || 'Navegador desconocido'} · ${os}${kind ? ` (${kind})` : ''}`
}

const isDateKey = (key) => /_at$|_date$|^date$/.test(key)

const HTML_TEXT = /<(p|br|div|span|ul|ol|li|strong|em|b|i|u|a|h[1-6])[\s>/]/i

const isHtml = (value) => typeof value === 'string' && HTML_TEXT.test(value)

const htmlToText = (html) => {
  const doc = new DOMParser().parseFromString(html, 'text/html')
  doc.querySelectorAll('.var-chip, [data-variable]').forEach((chip) => {
    chip.textContent = `{${chip.textContent}}`
  })
  doc.querySelectorAll('br').forEach((br) => br.replaceWith('\n'))
  doc.querySelectorAll('p, div, li').forEach((block) => block.append('\n'))
  return doc.body.textContent.replace(/\n{3,}/g, '\n\n').trim()
}

const formatScalar = (key, value, resolved) => {
  if (isHtml(value)) return htmlToText(value)
  const name = resolved?.[key]?.[value]
  if (name !== undefined && name !== null) return String(name)
  if (typeof value === 'boolean') return value ? 'Sí' : 'No'
  if (isDateKey(key) && dayjs(value).isValid()) return dayjs(value).format('DD/MM/YYYY hh:mm A')
  if (typeof value === 'object') return JSON.stringify(value)
  return String(value)
}

const isEmpty = (v) => v === null || v === undefined || v === ''
const isList = (v) => Array.isArray(v) && v.every((x) => typeof x !== 'object' || x === null)

// Diferencia entre dos números: "+15.000 (5,6%)"
const TEXT_FIELD =
  /c[oó]digo|documento|tel[eé]fono|celular|n[uú]mero|nit|cuenta|referencia|prefijo|placa/i

const diffOf = (field, before, after) => {
  if (isEmpty(before) || isEmpty(after) || typeof before === 'boolean') return null
  if (TEXT_FIELD.test(fieldLabel(field))) return null
  if (/^0d/.test(String(before)) || /^0d/.test(String(after))) return null
  const x = Number(before)
  const y = Number(after)
  if (Number.isNaN(x) || Number.isNaN(y) || x === y) return null
  const d = y - x
  const pct =
    x !== 0
      ? ` (${((Math.abs(d) / Math.abs(x)) * 100).toLocaleString('es-CO', { maximumFractionDigits: 1 })}%)`
      : ''
  return `${d > 0 ? '+' : '-'}${Math.abs(d).toLocaleString('es-CO')}${pct}`
}

const CHIP = {
  base: {
    display: 'inline-block',
    justifySelf: 'start',
    maxWidth: '100%',
    borderRadius: 6,
    padding: '3px 8px',
    fontSize: 14,
  },
  old: { background: '#fcebdd', color: '#7a3410', textDecoration: 'line-through' },
  new: { background: '#e1ecfb', color: '#0f3a75', fontWeight: 600 },
  keep: { background: '#f1f3f5', color: '#3d454e' },
}

const MAX_TEXT = 80

const Chip = ({ kind, children, full }) => {
  const text = typeof children === 'string' ? children : null
  const long = !full && text && text.length > MAX_TEXT
  return (
    <span
      className="text-break"
      style={{ ...CHIP.base, ...CHIP[kind], ...(full ? { whiteSpace: 'pre-line' } : {}) }}
      title={long ? text : undefined}
    >
      {long ? `${text.slice(0, MAX_TEXT)}…` : children}
    </span>
  )
}

const Muted = ({ children }) => (
  <span style={{ color: 'var(--kanri-gray-400)', fontSize: 14 }}>{children}</span>
)

const ValueCell = ({ field, value, other, side, emptyText, resolved }) => {
  if (isEmpty(value) || (Array.isArray(value) && value.length === 0)) {
    return <Muted>{emptyText}</Muted>
  }
  if (isList(value)) {
    const otherList = isList(other) ? other : []
    return (
      <span className="d-flex flex-wrap gap-1">
        {value.map((item, i) => (
          <Chip key={i} kind={otherList.includes(item) ? 'keep' : side}>
            {formatScalar(field, item, resolved)}
          </Chip>
        ))}
      </span>
    )
  }
  return (
    <Chip kind={side} full={isHtml(value)}>
      {formatScalar(field, value, resolved)}
    </Chip>
  )
}

const GRID = '200px minmax(0,1fr) 24px minmax(0,1fr)'

const LIST_DIFF_FIELDS = ['permissions', 'Permisos']

const ListDiffRow = ({ field, before, after, index, emptyOld, emptyNew, resolved }) => {
  const [open, setOpen] = useState(false)
  const oldList = isList(before) ? before : []
  const newList = isList(after) ? after : []
  const added = [...new Set(newList.filter((item) => !oldList.includes(item)))]
  const removed = [...new Set(oldList.filter((item) => !newList.includes(item)))]
  const group = (title, items, kind) =>
    items.length > 0 && (
      <div className="d-flex flex-column gap-1">
        <span style={{ fontSize: 13, fontWeight: 600, color: 'var(--kanri-gray-700)' }}>
          {title} ({items.length})
        </span>
        <span className="d-flex flex-wrap gap-1">
          {items.map((item, i) => (
            <Chip key={i} kind={kind}>
              {formatScalar(field, item, resolved)}
            </Chip>
          ))}
        </span>
      </div>
    )

  return (
    <div
      className="d-grid"
      style={{
        gridTemplateColumns: '200px minmax(0,1fr)',
        gap: 12,
        padding: '12px 20px',
        borderTop: index ? '1px solid var(--kanri-gray-200)' : 'none',
      }}
    >
      <span style={{ fontSize: 14, fontWeight: 500, color: 'var(--kanri-gray-800)' }}>
        {fieldLabel(field)}
      </span>
      <div className="d-flex flex-column gap-2">
        {added.length === 0 && removed.length === 0 && <Muted>Sin cambios en la lista</Muted>}
        {group('Agregados', added, 'new')}
        {group('Quitados', removed, 'old')}
        <button
          type="button"
          className="btn btn-link p-0 text-start"
          style={{ fontSize: 13 }}
          onClick={() => setOpen(!open)}
        >
          {open ? 'Ocultar' : 'Ver'} lista completa (Antes: {oldList.length} · Después:{' '}
          {newList.length})
        </button>
        {open && (
          <div
            className="d-grid"
            style={{ gridTemplateColumns: 'minmax(0,1fr) minmax(0,1fr)', gap: 12 }}
          >
            <ValueCell
              field={field}
              value={before}
              other={after}
              side="old"
              emptyText={emptyOld}
              resolved={resolved}
            />
            <ValueCell
              field={field}
              value={after}
              other={before}
              side="new"
              emptyText={emptyNew}
              resolved={resolved}
            />
          </div>
        )}
      </div>
    </div>
  )
}

/** Tabla Campo | Antes | Después, igual al diseño del historial de cambios. */
export function ChangeTable({ audit }) {
  const oldV = audit.old_values || {}
  const newV = audit.new_values || {}
  const resolved = audit.resolved
  const keys = Array.from(new Set([...Object.keys(oldV), ...Object.keys(newV)]))
  const emptyOld = audit.event === 'created' ? '—' : 'sin valor'
  const emptyNew = audit.event === 'deleted' ? 'eliminado' : 'sin valor'

  return (
    <div style={{ overflowX: 'auto' }}>
      <div style={{ minWidth: 640 }}>
        <div
          className="d-grid align-items-center text-uppercase"
          style={{
            gridTemplateColumns: GRID,
            gap: 12,
            padding: '10px 20px',
            background: 'var(--kanri-gray-50)',
            color: 'var(--kanri-gray-600)',
            fontSize: 11,
            fontWeight: 600,
            letterSpacing: '0.05em',
            borderTop: '1px solid var(--kanri-gray-200)',
            borderBottom: '1px solid var(--kanri-gray-200)',
          }}
        >
          <span>Campo</span>
          <span>Antes</span>
          <span />
          <span>Después</span>
        </div>
        {keys.map((key, i) => {
          if (LIST_DIFF_FIELDS.includes(key)) {
            return (
              <ListDiffRow
                key={key}
                field={key}
                before={oldV[key]}
                after={newV[key]}
                index={i}
                emptyOld={emptyOld}
                emptyNew={emptyNew}
                resolved={resolved}
              />
            )
          }
          const diff = diffOf(key, oldV[key], newV[key])
          return (
            <div
              key={key}
              className="d-grid align-items-center"
              style={{
                gridTemplateColumns: GRID,
                gap: 12,
                padding: '12px 20px',
                borderTop: i ? '1px solid var(--kanri-gray-200)' : 'none',
              }}
            >
              <span style={{ fontSize: 14, fontWeight: 500, color: 'var(--kanri-gray-800)' }}>
                {fieldLabel(key)}
              </span>
              <ValueCell
                field={key}
                value={oldV[key]}
                other={newV[key]}
                side="old"
                emptyText={emptyOld}
                resolved={resolved}
              />
              <ArrowRight size={16} style={{ color: 'var(--kanri-gray-400)' }} />
              <span className="d-flex align-items-center flex-wrap gap-2">
                <ValueCell
                  field={key}
                  value={newV[key]}
                  other={oldV[key]}
                  side="new"
                  emptyText={emptyNew}
                  resolved={resolved}
                />
                {diff && <small style={{ color: 'var(--kanri-gray-600)' }}>{diff}</small>}
              </span>
            </div>
          )
        })}
      </div>
    </div>
  )
}

export const hasChanges = (audit) =>
  Object.keys(audit.old_values || {}).length + Object.keys(audit.new_values || {}).length > 0

/** Bloque del modal de detalle: la tabla de cambios con opción de ver el JSON. */
export default function AuditChanges({ audit }) {
  const [showJson, setShowJson] = useState(false)
  const oldV = audit.old_values || {}
  const newV = audit.new_values || {}
  const count = new Set([...Object.keys(oldV), ...Object.keys(newV)]).size

  if (!count) {
    return (
      <div className="border rounded-3 bg-white shadow-sm d-flex flex-column align-items-center py-5 text-muted opacity-50">
        <FunnelX size={32} strokeWidth={1} />
        <span className="small mt-2">Sin datos registrados</span>
      </div>
    )
  }

  return (
    <div className="border rounded-3 overflow-hidden shadow-sm bg-white">
      <div className="px-3 py-2 d-flex align-items-center justify-content-between">
        <span style={{ fontSize: 13, color: 'var(--kanri-gray-600)' }}>
          {count} {count === 1 ? 'campo cambió' : 'campos cambiaron'}
        </span>
        <button
          type="button"
          className="btn btn-sm btn-outline-secondary py-0"
          onClick={() => setShowJson((v) => !v)}
        >
          {showJson ? 'Ver tabla' : 'Ver JSON'}
        </button>
      </div>
      {showJson ? (
        <div
          className="p-3 d-grid gap-3"
          style={{ gridTemplateColumns: 'repeat(auto-fit,minmax(260px,1fr))' }}
        >
          {[
            ['Valores anteriores', oldV, '#ce9178'],
            ['Valores nuevos', newV, '#78ce84'],
          ].map(([title, values, color]) => (
            <div key={title}>
              <small className="fw-bold text-muted">{title}</small>
              <pre
                className="m-0 mt-1 p-3 rounded-3 fs-sm"
                style={{ maxHeight: 350, backgroundColor: '#1e1e1e', overflow: 'auto' }}
              >
                <code style={{ color }}>{JSON.stringify(values, null, 2)}</code>
              </pre>
            </div>
          ))}
        </div>
      ) : (
        <ChangeTable audit={audit} />
      )}
    </div>
  )
}
