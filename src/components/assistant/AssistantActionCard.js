import { CButton, CFormInput, CFormTextarea } from '@coreui/react'
import { Ban, CheckCircle2, Clock, ShieldCheck, TriangleAlert, XCircle } from 'lucide-react'
import { useState } from 'react'
import CellError from '@/components/CellError'
import {
  acceptedOf,
  canConfirm,
  canEditQuantities,
  confirmBody,
  fieldErrors,
  showsCurve,
  sizeInvalid,
  summaryOf,
} from '@/utils/assistantAction'

const STATES = {
  confirmed: { icon: CheckCircle2, tone: 'ok', label: 'Hecho' },
  cancelled: { icon: Ban, tone: 'off', label: 'Cancelado' },
  expired: { icon: Clock, tone: 'warn', label: 'Venció' },
  error: { icon: XCircle, tone: 'error', label: 'No se pudo' },
}

const AssistantActionCard = ({ action, onResolve }) => {
  const pending = action.status === 'pending'
  const approves = action.kind === 'approve'
  const [accepted, setAccepted] = useState(() => acceptedOf(action))
  const [observation, setObservation] = useState(action.observation ?? '')
  const [busy, setBusy] = useState(null)
  const [errors, setErrors] = useState({ observation: [], quantities: [], general: [] })

  if (!pending) {
    const state = STATES[action.status] ?? STATES.error
    const Icon = state.icon

    return (
      <div className={`assistant-act is-done is-${state.tone}`}>
        <Icon size={16} aria-hidden="true" />
        <span>
          <strong>{action.title}</strong>
          {action.reference ? ` · ${action.reference}` : ''}
          {' — '}
          {action.result ?? state.label}
        </span>
      </div>
    )
  }

  const run = async (mode) => {
    setBusy(mode)
    setErrors({ observation: [], quantities: [], general: [] })
    const result = await onResolve(mode, {
      ticket: action.ticket,
      ...(mode === 'confirm' ? confirmBody(action, accepted, observation) : {}),
    })
    setBusy(null)
    if (result.errors) setErrors(fieldErrors(result.errors))
  }

  const confirmable = canConfirm(action, accepted, observation) && !busy
  const curve = showsCurve(action)
  const summary = canEditQuantities(action) ? summaryOf(action, accepted) : (action.summary ?? [])
  const general = curve ? errors.general : [...errors.general, ...errors.quantities]

  return (
    <div className={`assistant-act is-${action.kind}`}>
      <div className="assistant-act-head">
        <ShieldCheck size={18} aria-hidden="true" />
        <div>
          <strong>{action.title}</strong>
          <small>
            {action.reference} · {action.from} → {action.to}
          </small>
        </div>
      </div>

      {summary.length > 0 && (
        <ul className="assistant-act-summary" aria-label="Resumen">
          {summary.map((line) => (
            <li key={line}>{line}</li>
          ))}
        </ul>
      )}

      {curve && (
        <div className="assistant-act-sizes" role="table" aria-label="Cantidades por talla">
          <div className="assistant-act-row is-head" role="row">
            <span role="columnheader">Talla</span>
            <span role="columnheader">Enviado</span>
            {approves && <span role="columnheader">Aceptado</span>}
          </div>
          {action.sizes.map((size) => (
            <div className="assistant-act-row" role="row" key={size.size_id}>
              <span>{size.name}</span>
              <span>{size.sent}</span>
              {approves && (
                <span>
                  <CFormInput
                    type="number"
                    size="sm"
                    min={0}
                    max={size.sent}
                    value={accepted[size.size_id]}
                    invalid={sizeInvalid(size, accepted)}
                    disabled={!!busy || !action.editable.includes('quantities')}
                    onChange={(event) =>
                      setAccepted((current) => ({ ...current, [size.size_id]: event.target.value }))
                    }
                  />
                </span>
              )}
            </div>
          ))}
          {errors.quantities.length > 0 && <CellError messages={errors.quantities} inline />}
        </div>
      )}

      {action.editable.includes('observation') && (
        <label className="assistant-act-note">
          <span>
            {approves ? 'Observación (opcional)' : 'Motivo del rechazo (obligatorio)'}
            {errors.observation.length > 0 && <CellError messages={errors.observation} inline />}
          </span>
          <CFormTextarea
            rows={2}
            maxLength={255}
            value={observation}
            invalid={errors.observation.length > 0}
            disabled={!!busy}
            onChange={(event) => setObservation(event.target.value)}
          />
        </label>
      )}

      {general.length > 0 && (
        <div className="assistant-act-error">
          <TriangleAlert size={14} aria-hidden="true" />
          <CellError messages={general} inline />
        </div>
      )}

      <div className="assistant-act-buttons">
        <CButton
          color="secondary"
          variant="outline"
          size="sm"
          disabled={!!busy}
          onClick={() => run('cancel')}
        >
          Cancelar
        </CButton>
        <CButton
          color={approves ? 'success' : 'danger'}
          size="sm"
          disabled={!confirmable}
          onClick={() => run('confirm')}
        >
          {busy === 'confirm' ? 'Guardando…' : action.confirm_label}
        </CButton>
      </div>
    </div>
  )
}

export default AssistantActionCard
