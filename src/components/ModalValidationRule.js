import { useState } from 'react'
import {
  CModal,
  CModalHeader,
  CModalTitle,
  CModalBody,
  CModalFooter,
  CButton,
  CCloseButton,
  CFormInput,
  CFormLabel,
  CFormFeedback,
  CRow,
  CCol,
  CSpinner,
} from '@coreui/react'
import { ShieldCheck, Hash, Type, BadgeAlert, Save } from 'lucide-react'

const parseRule = (regex) => {
  const body = String(regex ?? '')
    .replace(/^\/\^?/, '')
    .replace(/\$?\/[a-z]*$/, '')
    .replace(/^\((.*)\)$/, '$1')
  const match =
    body.match(/^([A-Z0-9]+)\[0-9\]\{(\d+)\}$/) ?? body.match(/^\(([A-Z0-9]+)\)\[0-9\]\{(\d+)\}$/)
  return match ? { prefix: match[1], digits: match[2] } : null
}

const initialState = (rule) => {
  const parsed = rule?.regex ? parseRule(rule.regex) : null
  return { prefix: parsed?.prefix ?? '', digits: parsed?.digits ?? '6' }
}

const ModalValidationRule = ({ visible, rule, errors, saving, onClose, onSubmit }) => {
  const [form, setForm] = useState(() => initialState(rule))
  const [localErrors, setLocalErrors] = useState({})
  const [openedFor, setOpenedFor] = useState(null)

  const key = visible ? (rule?.id ?? 'new') : null
  if (key !== openedFor) {
    setOpenedFor(key)
    if (visible) {
      setForm(initialState(rule))
      setLocalErrors({})
    }
  }

  const regex = form.prefix ? `/^${form.prefix}[0-9]{${form.digits || 0}}$/` : ''
  const message = form.prefix
    ? `Debe iniciar con ${form.prefix} y tener ${form.digits || 0} números`
    : ''

  const fieldErrors = (field, serverField) => [
    ...(localErrors[field] ?? []),
    ...Object.entries(errors ?? {})
      .filter(([name]) => name.endsWith(`.${serverField}`))
      .flatMap(([, values]) => values),
  ]

  const handleSave = () => {
    const found = {}
    if (!form.prefix) found.prefix = ['Este campo es obligatorio.']
    if (!/^[1-9][0-9]?$/.test(String(form.digits))) found.digits = ['Entre 1 y 99.']
    setLocalErrors(found)
    if (Object.keys(found).length) return
    onSubmit({ regex, message })
  }

  const feedback = (messages) =>
    messages.length > 0 && (
      <CFormFeedback invalid className="d-block">
        {messages.map((error) => (
          <div key={error} className="d-flex align-items-center gap-1">
            <BadgeAlert size={13} className="flex-shrink-0" />
            <small className="font-inter">{error}</small>
          </div>
        ))}
      </CFormFeedback>
    )

  return (
    <CModal visible={visible} onClose={onClose} alignment="center" className="font-montserrat">
      <CModalHeader className="modal-header-soft" closeButton={false}>
        <CModalTitle className="modal-title-soft d-flex align-items-center gap-2">
          <ShieldCheck size={18} /> {rule?.id ? 'Editar validación' : 'Nueva validación'}
        </CModalTitle>
        <CCloseButton aria-label="Cerrar" onClick={onClose} />
      </CModalHeader>
      <CModalBody>
        <CRow className="g-3">
          <CCol xs={5}>
            <CFormLabel
              htmlFor="field-prefijo"
              className="d-flex gap-2 font-inter align-items-center"
            >
              <Type size={15} /> Prefijo
            </CFormLabel>
            <CFormInput
              id="field-prefijo"
              className="font-montserrat custom-input"
              placeholder="Ej: BO"
              value={form.prefix}
              invalid={fieldErrors('prefix', 'regex').length > 0}
              onChange={(e) =>
                setForm((prev) => ({
                  ...prev,
                  prefix: e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, ''),
                }))
              }
            />
            {feedback(fieldErrors('prefix', 'regex'))}
          </CCol>
          <CCol xs={7}>
            <CFormLabel
              htmlFor="field-cantidad-de-numeros"
              className="d-flex gap-2 font-inter align-items-center"
            >
              <Hash size={15} /> Cantidad de números
            </CFormLabel>
            <CFormInput
              id="field-cantidad-de-numeros"
              type="number"
              min={1}
              max={99}
              className="font-montserrat custom-input"
              value={form.digits}
              invalid={fieldErrors('digits', 'message').length > 0}
              onChange={(e) => setForm((prev) => ({ ...prev, digits: e.target.value }))}
            />
            {feedback(fieldErrors('digits', 'message'))}
          </CCol>
        </CRow>
        <div className="validation-summary font-inter mt-3">
          <div>
            <span className="text-muted">Regla</span>
            <code>{regex || '—'}</code>
          </div>
          <div>
            <span className="text-muted">Mensaje</span>
            <span>{message || '—'}</span>
          </div>
        </div>
      </CModalBody>
      <CModalFooter>
        <CButton className="font-poppins btn-primary-revolve" onClick={onClose}>
          Cancelar
        </CButton>
        <CButton
          className="d-flex align-items-center gap-2 font-poppins btn-primary-add"
          onClick={handleSave}
          disabled={saving}
        >
          {saving ? <CSpinner size="sm" /> : <Save size={16} />} Guardar
        </CButton>
      </CModalFooter>
    </CModal>
  )
}

export default ModalValidationRule
