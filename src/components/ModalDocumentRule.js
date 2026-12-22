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
import { ShieldCheck, Hash, BadgeAlert, Save } from 'lucide-react'

const parseRule = (regex) => {
  const match = String(regex ?? '').match(/^\/\^(?:\[0-9\]|\\d)\{(\d+)(?:,(\d+))?\}\$\/$/)
  return match ? { min: match[1], max: match[2] ?? match[1] } : null
}

const initialState = (rule) => {
  const parsed = rule?.regex ? parseRule(rule.regex) : null
  return { min: parsed?.min ?? '', max: parsed?.max ?? '' }
}

const ModalDocumentRule = ({ visible, rule, errors, saving, onClose, onSubmit }) => {
  const [form, setForm] = useState(() => initialState(rule))
  const [openedFor, setOpenedFor] = useState(null)

  const key = visible ? rule?.id || 'new' : null
  if (key !== openedFor) {
    setOpenedFor(key)
    if (visible) setForm(initialState(rule))
  }

  const range = form.min === form.max ? form.min : `${form.min},${form.max}`
  const regex = form.min && form.max ? `/^[0-9]{${range}}$/` : ''
  const count = form.min === form.max ? form.min : `entre ${form.min} y ${form.max}`
  const message = regex ? `Debe tener ${count} dígitos.` : ''

  const fieldErrors = (serverField) =>
    Object.entries(errors ?? {})
      .filter(([name]) => name.endsWith(`.${serverField}`))
      .flatMap(([, values]) => values)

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

  const digits = (name, label, htmlFor) => (
    <CCol xs={12} sm={6}>
      <CFormLabel htmlFor={htmlFor} className="d-flex gap-2 font-inter align-items-center">
        <Hash size={15} /> {label}
      </CFormLabel>
      <CFormInput
        id={htmlFor}
        type="number"
        min={1}
        className="font-montserrat custom-input"
        value={form[name]}
        invalid={fieldErrors('regex').length > 0}
        onChange={(e) => setForm((prev) => ({ ...prev, [name]: e.target.value }))}
      />
    </CCol>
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
          {digits('min', 'Mínimo de números', 'field-minimo')}
          {digits('max', 'Máximo de números', 'field-maximo')}
        </CRow>
        {feedback(fieldErrors('regex'))}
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
        {feedback(fieldErrors('message'))}
      </CModalBody>
      <CModalFooter>
        <CButton className="font-poppins btn-primary-revolve" onClick={onClose}>
          Cancelar
        </CButton>
        <CButton
          className="d-flex align-items-center gap-2 font-poppins btn-primary-add"
          onClick={() => onSubmit({ regex, message })}
          disabled={saving}
        >
          {saving ? <CSpinner size="sm" /> : <Save size={16} />} Guardar
        </CButton>
      </CModalFooter>
    </CModal>
  )
}

export default ModalDocumentRule
