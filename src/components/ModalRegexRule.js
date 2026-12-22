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
import { ShieldCheck, Terminal, MessageSquare, BadgeAlert, Save } from 'lucide-react'

const ModalRegexRule = ({ visible, rule, errors, saving, onClose, onSubmit }) => {
  const [form, setForm] = useState({ regex: rule?.regex ?? '', message: rule?.message ?? '' })
  const [openedFor, setOpenedFor] = useState(null)

  const key = visible ? rule?.id || 'new' : null
  if (key !== openedFor) {
    setOpenedFor(key)
    if (visible) setForm({ regex: rule?.regex ?? '', message: rule?.message ?? '' })
  }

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
          <CCol xs={12}>
            <CFormLabel
              htmlFor="field-regex"
              className="d-flex gap-2 font-inter align-items-center"
            >
              <Terminal size={15} /> Expresión Regular (Regex)
            </CFormLabel>
            <CFormInput
              id="field-regex"
              className="font-montserrat custom-input"
              placeholder="Ej: /^[a-zA-Z]+$/"
              value={form.regex}
              invalid={fieldErrors('regex').length > 0}
              onChange={(e) => setForm((prev) => ({ ...prev, regex: e.target.value }))}
            />
            {feedback(fieldErrors('regex'))}
          </CCol>
          <CCol xs={12}>
            <CFormLabel
              htmlFor="field-message"
              className="d-flex gap-2 font-inter align-items-center"
            >
              <MessageSquare size={15} /> Mensaje de Error
            </CFormLabel>
            <CFormInput
              id="field-message"
              className="font-montserrat custom-input"
              placeholder="Ej: Debe tener entre 6 y 10 números"
              value={form.message}
              invalid={fieldErrors('message').length > 0}
              onChange={(e) => setForm((prev) => ({ ...prev, message: e.target.value }))}
            />
            {feedback(fieldErrors('message'))}
          </CCol>
        </CRow>
      </CModalBody>
      <CModalFooter>
        <CButton className="font-poppins btn-primary-revolve" onClick={onClose}>
          Cancelar
        </CButton>
        <CButton
          className="d-flex align-items-center gap-2 font-poppins btn-primary-add"
          onClick={() => onSubmit(form)}
          disabled={saving}
        >
          {saving ? <CSpinner size="sm" /> : <Save size={16} />} Guardar
        </CButton>
      </CModalFooter>
    </CModal>
  )
}

export default ModalRegexRule
