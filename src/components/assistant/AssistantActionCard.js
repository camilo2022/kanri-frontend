import { CButton, CFormInput, CFormTextarea } from '@coreui/react'
import { Ban, CheckCircle2, Clock, ShieldCheck, TriangleAlert, XCircle } from 'lucide-react'
import { useState } from 'react'
import CellError from '@/components/CellError'
import { thStyleGroup } from '@/components/StyleManagementCollection'
import {
  acceptedOf,
  canConfirm,
  canEditQuantities,
  confirmBody,
  doneDetail,
  doneTitle,
  doneTone,
  fieldErrors,
  showsCurve,
  sizeInvalid,
  sizeTotals,
  summaryOf,
} from '@/utils/assistantAction'

const STATES = {
  confirmed: { icon: CheckCircle2, label: 'Hecho' },
  cancelled: { icon: Ban, label: 'Cancelado' },
  expired: { icon: Clock, label: 'Venció' },
  error: { icon: XCircle, label: 'No se pudo' },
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

    if (action.status === 'confirmed') {
      return (
        <div className={`assistant-act is-done is-${doneTone(action)}`}>
          <Icon size={18} aria-hidden="true" />
          <span className="assistant-act-done-text">
            <strong>{doneTitle(action)}</strong>
            <small>{doneDetail(action)}</small>
          </span>
        </div>
      )
    }

    return (
      <div className={`assistant-act is-done is-${doneTone(action)}`}>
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
  const totals = curve ? sizeTotals(action, accepted) : null

  return (
    <div className="assistant-act is-pending">
      <div className="assistant-act-head">
        <ShieldCheck size={18} aria-hidden="true" />
        <div>
          <strong>{action.title}</strong>
          <small>
            {action.reference} · {action.from} → {action.to}
          </small>
        </div>
      </div>

      {!curve && summary.length > 0 && (
        <ul className="assistant-act-summary" aria-label="Resumen">
          {summary.map((line) => (
            <li key={line}>{line}</li>
          ))}
        </ul>
      )}

      {curve && (
        <div className="bg-white border rounded-3 overflow-hidden border-kanri assistant-act-table">
          <div className="table-responsive">
            <table
              className="table align-middle mb-0 text-center font-inter"
              aria-label="Unidades por talla"
            >
              <thead>
                <tr className="font-poppins">
                  <th style={thStyleGroup} aria-label="Fila" />
                  {action.sizes.map((size) => (
                    <th key={size.size_id} className="text-center" style={thStyleGroup}>
                      {size.name}
                    </th>
                  ))}
                  <th className="text-center" style={thStyleGroup}>
                    Total
                  </th>
                </tr>
              </thead>
              <tbody>
                <tr>
                  <th scope="row" className="table-cell fs-sm text-start">
                    Enviado
                  </th>
                  {action.sizes.map((size) => (
                    <td key={size.size_id} className="table-cell py-2 px-2 fs-sm">
                      {size.sent}
                    </td>
                  ))}
                  <td className="table-cell py-2 px-2 fs-sm fw-bold">{totals.sent}</td>
                </tr>
                {approves && (
                  <tr>
                    <th scope="row" className="table-cell fs-sm text-start">
                      Aceptado
                    </th>
                    {action.sizes.map((size) => (
                      <td key={size.size_id} className="table-cell py-1 px-1">
                        <CFormInput
                          type="number"
                          size="sm"
                          min={0}
                          max={size.sent}
                          value={accepted[size.size_id]}
                          invalid={sizeInvalid(size, accepted)}
                          disabled={!!busy || !action.editable.includes('quantities')}
                          aria-label={`Aceptado talla ${size.name}`}
                          onChange={(event) =>
                            setAccepted((current) => ({
                              ...current,
                              [size.size_id]: event.target.value,
                            }))
                          }
                        />
                      </td>
                    ))}
                    <td className="table-cell py-2 px-2 fs-sm fw-bold">{totals.accepted}</td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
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
        <CButton color="primary" size="sm" disabled={!confirmable} onClick={() => run('confirm')}>
          {busy === 'confirm' ? 'Guardando…' : action.confirm_label}
        </CButton>
      </div>
    </div>
  )
}

export default AssistantActionCard
