import { useEffect, useState } from 'react'
import {
  CButton,
  CCloseButton,
  CFormCheck,
  CFormInput,
  COffcanvas,
  COffcanvasBody,
  COffcanvasHeader,
  COffcanvasTitle,
  CSpinner,
} from '@coreui/react'
import { ChevronDown, ChevronUp, Funnel, Search } from 'lucide-react'
import CellError from '@/components/CellError'
import { customFilterOption } from '@/utils/filterOption'

const FilterPanel = ({
  visible,
  title,
  fields,
  toggles = [],
  options,
  applied,
  errors,
  fetchOptions,
  onApply,
  onClose,
}) => {
  const [draft, setDraft] = useState({})
  const [openKey, setOpenKey] = useState(null)
  const [search, setSearch] = useState('')

  useEffect(() => {
    if (!visible) return
    setDraft(applied)
    setOpenKey(null)
    setSearch('')
  }, [visible])

  const toggleField = (key) => {
    setSearch('')
    setOpenKey(openKey === key ? null : key)
    if (openKey !== key && !options[key]) fetchOptions(key)
  }

  const toggleSwitch = (key) => {
    const { [key]: active, ...rest } = draft
    setDraft(active ? rest : { ...rest, [key]: true })
  }

  const toggleValue = (key, value) => {
    const values = draft[key] ?? []
    const next = values.includes(value)
      ? values.filter((item) => item !== value)
      : [...values, value]
    const { [key]: removed, ...rest } = draft
    setDraft(next.length > 0 ? { ...rest, [key]: next } : rest)
  }

  return (
    <COffcanvas placement="end" visible={visible} onHide={onClose} className="filter-panel">
      <COffcanvasHeader className="modal-header-soft">
        <COffcanvasTitle className="modal-title-soft font-montserrat d-flex align-items-center gap-2">
          <Funnel size={18} className="text-kanri-navy" />
          {title}
        </COffcanvasTitle>
        <CCloseButton aria-label="Cerrar" onClick={onClose} />
      </COffcanvasHeader>
      <COffcanvasBody className="font-inter">
        {toggles.map((toggle) => (
          <button
            key={toggle.key}
            type="button"
            role="switch"
            aria-checked={!!draft[toggle.key]}
            className={`list-filter-toggle filter-toggle ${draft[toggle.key] ? 'active' : ''}`}
            onClick={() => toggleSwitch(toggle.key)}
          >
            {toggle.label}
            <span className="list-filter-toggle-track">
              <span className="list-filter-toggle-knob" />
            </span>
          </button>
        ))}
        {fields.map((field) => {
          const selected = draft[field.key] ?? []
          const open = openKey === field.key
          const list = options[field.key]
          const messages = Object.keys(errors ?? {})
            .filter(
              (key) => key === `filters.${field.key}` || key.startsWith(`filters.${field.key}.`),
            )
            .flatMap((key) => errors[key])
          const shown = (list ?? []).filter((option) => customFilterOption(option, search))

          return (
            <div
              key={field.key}
              className={`filter-field ${open ? 'filter-field-open' : ''} ${messages.length > 0 ? 'filter-field-error' : ''}`}
            >
              <button
                type="button"
                className="filter-field-head"
                aria-expanded={open}
                onClick={() => toggleField(field.key)}
              >
                <span className="d-flex flex-column text-start">
                  <span>{field.label}</span>
                  {!open && selected.length > 0 && (
                    <span className="filter-field-values">
                      {(list ?? [])
                        .filter((option) => selected.includes(option.value))
                        .map((option) => option.label)
                        .join(', ')}
                    </span>
                  )}
                </span>
                <span className="d-flex align-items-center gap-2 flex-shrink-0">
                  <CellError messages={messages} inline />
                  {selected.length > 0 && <span className="filter-count">{selected.length}</span>}
                  {open ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
                </span>
              </button>
              {open && (
                <div className="filter-field-body">
                  {list ? (
                    <>
                      <div className="list-header-search w-100">
                        <Search size={15} className="list-header-search-icon" />
                        <CFormInput
                          placeholder="Buscar..."
                          value={search}
                          onChange={(e) => setSearch(e.target.value)}
                        />
                      </div>
                      <div className="filter-field-options">
                        {shown.map((option) => (
                          <CFormCheck
                            key={option.value}
                            id={`filter-${field.key}-${option.value}`}
                            label={option.label}
                            checked={selected.includes(option.value)}
                            onChange={() => toggleValue(field.key, option.value)}
                          />
                        ))}
                        {shown.length === 0 && (
                          <span className="text-muted fs-sm py-2">Sin resultados</span>
                        )}
                      </div>
                    </>
                  ) : (
                    <div className="d-flex justify-content-center py-3">
                      <CSpinner size="sm" />
                    </div>
                  )}
                </div>
              )}
            </div>
          )
        })}
      </COffcanvasBody>
      <div className="filter-panel-footer font-montserrat">
        <div>
          {Object.keys(draft).length > 0 && (
            <button type="button" className="filter-clear" onClick={() => setDraft({})}>
              Quitar filtros
            </button>
          )}
        </div>
        <div className="d-flex gap-2">
          <CButton color="secondary" size="sm" onClick={onClose}>
            Cancelar
          </CButton>
          <CButton
            size="sm"
            className="text-white d-flex align-items-center gap-2 bg-kanri-navy border-0"
            onClick={() => onApply(draft)}
          >
            <Funnel size={16} />
            Filtrar
          </CButton>
        </div>
      </div>
    </COffcanvas>
  )
}

export default FilterPanel
