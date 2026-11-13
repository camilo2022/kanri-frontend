import { useState } from 'react'
import { CButton, CFormInput, CPopover } from '@coreui/react'
import { BadgeAlert, Plus, Timer, X } from 'lucide-react'
import { thStyle } from '@/components/StyleManagementCollection'

export const emptyCapacity = { people: 0, time: 0, time_unit: 'seg' }

export const capacitiesFromSettings = (settings) => {
  const capacities = settings?.capacities ?? (settings?.time ? [settings] : [])
  return capacities.length
    ? capacities.map((capacity) => ({
        people: capacity.people ?? 0,
        time: capacity.time ?? 0,
        time_unit: capacity.time_unit === 'min' ? 'min' : 'seg',
      }))
    : [emptyCapacity]
}

const FIELDS = ['people', 'time', 'time_unit']

const PATTERNS = { people: /^\d*$/, time: /^\d*\.?\d*$/ }

const ErrorBadge = ({ id, messages, openPopover, setOpenPopover }) =>
  messages.length > 0 && (
    <CPopover
      visible={openPopover === id}
      placement="top"
      onHide={() => setOpenPopover(null)}
      title={
        <div
          className="d-flex align-items-center gap-2 font-montserrat fw-bold fs-sm"
          style={{ color: 'var(--kanri-danger-dark)', padding: '2px 0' }}
        >
          <BadgeAlert size={15} className="text-danger" />
          <span>Errores de validación</span>
        </div>
      }
      content={
        <div className="font-inter custom-popover-error fs-sm" style={{ maxWidth: '260px' }}>
          {messages.map((err, i) => (
            <div key={i} className="d-flex align-items-start gap-2 p-1 rounded-2">
              <span className="ws-pre-line">{err}</span>
            </div>
          ))}
        </div>
      }
    >
      <span
        className="d-flex align-items-center cursor-pointer flex-shrink-0"
        style={{ color: '#ef4444' }}
        onClick={(e) => {
          e.stopPropagation()
          setOpenPopover((prev) => (prev === id ? null : id))
        }}
      >
        <BadgeAlert size={16} />
      </span>
    </CPopover>
  )

const RuleCapacitiesField = ({ capacities, onChange, errors, byLots }) => {
  const [focusedInput, setFocusedInput] = useState(null)
  const [openPopover, setOpenPopover] = useState(null)

  const errorsOf = (index, field) => errors?.[`settings.capacities.${index}.${field}`] ?? []

  const rowHasErrors = (index) => FIELDS.some((field) => errorsOf(index, field).length > 0)

  const cell = 'py-2 px-2 text-center border-end border-light align-middle'

  const fieldBadge = (index, field) => (
    <ErrorBadge
      id={`${index}.${field}`}
      messages={errorsOf(index, field)}
      openPopover={openPopover}
      setOpenPopover={setOpenPopover}
    />
  )

  const update = (index, field, value) =>
    onChange(
      capacities.map((capacity, i) => (i === index ? { ...capacity, [field]: value } : capacity)),
    )

  const cellInput = (index, field) => ({
    value:
      focusedInput?.row === index &&
      focusedInput?.field === field &&
      Number(capacities[index][field]) === 0
        ? ''
        : capacities[index][field],
    className: 'table-input border-0 shadow-none py-1 font-inter w-100 text-center bg-transparent',
    onFocus: () => setFocusedInput({ row: index, field }),
    onBlur: () => {
      if (capacities[index][field] === '') update(index, field, 0)
      setFocusedInput(null)
    },
    onKeyDown: (e) => {
      if (['e', 'E', '+', '-', ','].includes(e.key) || (field === 'people' && e.key === '.')) {
        e.preventDefault()
      }
    },
    onChange: (e) => {
      if (PATTERNS[field].test(e.target.value)) update(index, field, e.target.value)
    },
  })

  return (
    <div className="bg-white border rounded-3 overflow-hidden border-kanri">
      <div
        className="table-card-header px-3 py-2"
        style={{ borderBottom: '1px solid var(--kanri-gray-200)' }}
      >
        <div className="d-flex align-items-center gap-2">
          <div className="bg-white p-2 rounded shadow-sm">
            <Timer className="text-kanri-red" size={18} />
          </div>
          <span
            className="fw-semibold font-montserrat text-kanri-strong"
            style={{ fontSize: '.88rem' }}
          >
            CAPACIDADES
          </span>
          <ErrorBadge
            id="general"
            messages={errors?.['settings.capacities'] ?? []}
            openPopover={openPopover}
            setOpenPopover={setOpenPopover}
          />
        </div>
        {byLots && (
          <div className="table-card-actions font-inter">
            <CButton
              type="button"
              size="sm"
              className="font-inter fw-semibold px-3 text-white d-flex align-items-center gap-1 bg-kanri-navy border-0"
              onClick={() => onChange([...capacities, emptyCapacity])}
            >
              <Plus size={14} /> Agregar capacidad
            </CButton>
          </div>
        )}
      </div>
      <div className="table-responsive">
        <table
          className="table align-middle mb-0 w-100"
          style={{ borderCollapse: 'separate', borderSpacing: 0 }}
        >
          <thead className="bg-kanri-gray-50">
            <tr className="font-poppins">
              <th className="text-center" style={{ ...thStyle, minWidth: '120px' }}>
                N.º PERSONAS
              </th>
              <th className="text-center" style={{ ...thStyle, minWidth: '120px' }}>
                TIEMPO
              </th>
              <th className="text-center" style={{ ...thStyle, minWidth: '160px' }}>
                UNIDAD
              </th>
              <th className="text-center" style={{ ...thStyle, width: '110px' }}>
                ACCIONES
              </th>
            </tr>
          </thead>
          <tbody>
            {capacities.map((capacity, index) => (
              <tr
                key={index}
                className={`font-inter ${rowHasErrors(index) ? 'table-row-error' : ''}`}
              >
                <td className={cell}>
                  <div className="d-flex align-items-center gap-1">
                    {byLots ? (
                      <CFormInput
                        type="number"
                        min={1}
                        step={1}
                        aria-label={`Personas de la fila ${index + 1}`}
                        {...cellInput(index, 'people')}
                      />
                    ) : (
                      <CFormInput
                        type="number"
                        value={1}
                        disabled
                        aria-label={`Personas de la fila ${index + 1}`}
                        className="table-input border-0 shadow-none py-1 font-inter w-100 text-center bg-transparent"
                      />
                    )}
                    {fieldBadge(index, 'people')}
                  </div>
                </td>
                <td className={cell}>
                  <div className="d-flex align-items-center gap-1">
                    <CFormInput
                      type="number"
                      min={0}
                      step="any"
                      aria-label={`Tiempo de la fila ${index + 1}`}
                      {...cellInput(index, 'time')}
                    />
                    {fieldBadge(index, 'time')}
                  </div>
                </td>
                <td className={cell}>
                  <div className="d-flex align-items-center justify-content-center gap-1">
                    <div className="d-inline-flex bg-light rounded-2 p-1 border align-items-center">
                      {['seg', 'min'].map((unit) => (
                        <button
                          key={unit}
                          type="button"
                          style={{ minWidth: '60px' }}
                          className={`fs-2xs rounded-1 h-px-20 btn btn-sm px-3 py-0 font-inter fw-bold border-0 transition-all d-flex align-items-center justify-content-center ${
                            capacity.time_unit === unit
                              ? 'bg-primary text-white shadow-sm'
                              : 'text-muted bg-transparent'
                          }`}
                          onClick={() => update(index, 'time_unit', unit)}
                        >
                          {unit === 'seg' ? 'Seg' : 'Min'}
                        </button>
                      ))}
                    </div>
                    {fieldBadge(index, 'time_unit')}
                  </div>
                </td>
                <td className="py-2 px-2 text-center align-middle">
                  <div className="d-flex align-items-center justify-content-center gap-2">
                    {byLots && (
                      <button
                        type="button"
                        className="action-btn delete-btn"
                        aria-label={`Quitar la fila ${index + 1}`}
                        disabled={capacities.length === 1}
                        onClick={() => onChange(capacities.filter((_, i) => i !== index))}
                      >
                        <X size={16} />
                      </button>
                    )}
                    {!byLots && '—'}
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}

export default RuleCapacitiesField
