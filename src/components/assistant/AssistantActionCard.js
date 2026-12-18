import { CButton, CFormInput, CFormTextarea } from '@coreui/react'
import {
  ArrowRightLeft,
  Ban,
  BadgeCheck,
  CalendarCheck,
  CalendarX,
  Check,
  CheckCircle2,
  Clock,
  Pencil,
  Plus,
  ShieldCheck,
  Trash2,
  TriangleAlert,
  Undo2,
  X,
  XCircle,
} from 'lucide-react'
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
  reasonLabel,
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

// El ícono de cada acción: aprobar, rechazar, cancelar, el movimiento de trasladar y, en turnos, crear, ajustar y desactivar (los de la pantalla)
const ACTION_ICONS = {
  approve: Check,
  decline: X,
  cancel: Ban,
  send: ArrowRightLeft,
  create: Plus,
  update: Pencil,
  deactivate: Trash2,
  lot_approve: BadgeCheck,
  lot_schedule: CalendarCheck,
  lot_unschedule: CalendarX,
}

// La palabra del botón es solo la acción (sin «traslado»), también en tarjetas guardadas con el texto anterior
const ACTION_LABELS = {
  approve: 'Aprobar',
  decline: 'Rechazar',
  cancel: 'Cancelar',
  send: 'Trasladar',
  create: 'Crear',
  update: 'Ajustar',
  deactivate: 'Desactivar',
}

const AssistantActionCard = ({ action, onResolve }) => {
  const pending = action.status === 'pending'
  const approves = action.kind === 'approve'
  const send = action.kind === 'send'
  const ActionIcon = ACTION_ICONS[action.kind]
  const actionLabel = ACTION_LABELS[action.kind] ?? action.confirm_label
  const [accepted, setAccepted] = useState(() => acceptedOf(action))
  const [observation, setObservation] = useState(action.observation ?? '')
  const [busy, setBusy] = useState(null)
  const [errors, setErrors] = useState({ observation: [], quantities: [], general: [] })

  if (!pending) {
    const state = STATES[action.status] ?? STATES.error
    const Icon = state.icon

    if (action.status === 'confirmed') {
      return (
        <div className={`assistant-act is-done is-summary is-${doneTone(action)}`}>
          <span className="assistant-act-done-title">
            <Icon size={18} aria-hidden="true" />
            <strong>{doneTitle(action)}</strong>
          </span>
          <small className="assistant-act-done-detail">{doneDetail(action)}</small>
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
    <div className="assistant-act-wrap">
      <div className="assistant-act is-pending">
        <div className="assistant-act-head">
          <ShieldCheck size={18} aria-hidden="true" />
          <div>
            <strong>{action.title}</strong>
            <small>
              {action.reference}
              {action.from && action.to ? ` · ${action.from} → ${action.to}` : ''}
            </small>
            {action.detail && <small>{action.detail}</small>}
            {action.target && <small>Pasa a la referencia {action.target}</small>}
          </div>
        </div>

        {!curve && !send && summary.length > 0 && (
          <ul className="assistant-act-summary" aria-label="Resumen">
            {summary.map((line) => (
              <li key={line}>{line}</li>
            ))}
          </ul>
        )}

        {send && (
          <div className="bg-white border rounded-3 overflow-hidden border-kanri assistant-act-table">
            <table
              className="table align-middle mb-0 text-center font-inter"
              aria-label="Unidades por talla"
            >
              <thead>
                <tr className="font-poppins">
                  <th className="text-center" style={thStyleGroup}>
                    Talla
                  </th>
                  <th className="text-center" style={thStyleGroup}>
                    Unidades
                  </th>
                </tr>
              </thead>
              <tbody>
                {action.sizes
                  .filter((size) => Number(size.accepted) > 0)
                  .map((size) => (
                    <tr key={size.size_id}>
                      <th scope="row" className="table-cell fs-sm">
                        {size.name}
                      </th>
                      <td className="table-cell py-2 px-2 fs-sm">{size.accepted}</td>
                    </tr>
                  ))}
                <tr>
                  <th scope="row" className="table-cell fs-sm">
                    Total
                  </th>
                  <td className="table-cell py-2 px-2 fs-sm fw-bold">
                    {action.sizes.reduce((sum, size) => sum + Number(size.accepted || 0), 0)}
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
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
                    <th className="text-center" style={thStyleGroup}>
                      Talla
                    </th>
                    <th className="text-center" style={thStyleGroup}>
                      Enviado
                    </th>
                    {approves && (
                      <th className="text-center" style={thStyleGroup}>
                        Aceptado
                      </th>
                    )}
                  </tr>
                </thead>
                <tbody>
                  {action.sizes.map((size) => (
                    <tr key={size.size_id}>
                      <th scope="row" className="table-cell fs-sm">
                        {size.name}
                      </th>
                      <td className="table-cell py-2 px-2 fs-sm">{size.sent}</td>
                      {approves && (
                        <td className="table-cell py-1 px-1">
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
                      )}
                    </tr>
                  ))}
                  <tr>
                    <th scope="row" className="table-cell fs-sm">
                      Total
                    </th>
                    <td className="table-cell py-2 px-2 fs-sm fw-bold">{totals.sent}</td>
                    {approves && (
                      <td className="table-cell py-2 px-2 fs-sm fw-bold">{totals.accepted}</td>
                    )}
                  </tr>
                </tbody>
              </table>
            </div>
            {errors.quantities.length > 0 && <CellError messages={errors.quantities} inline />}
          </div>
        )}

        {action.editable.includes('observation') && (
          <label className="assistant-act-note">
            <span>
              {reasonLabel(action)}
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
      </div>

      <div className="assistant-act-buttons">
        <CButton
          color="secondary"
          variant="outline"
          className="assistant-act-discard"
          title="Descartar"
          aria-label="Descartar"
          disabled={!!busy}
          onClick={() => run('cancel')}
        >
          <Undo2 size={16} className="assistant-act-ico" aria-hidden="true" />
          <span className="assistant-act-text">Descartar</span>
        </CButton>
        <CButton
          className={`assistant-act-do is-${action.kind}`}
          title={actionLabel}
          aria-label={actionLabel}
          disabled={!confirmable}
          onClick={() => run('confirm')}
        >
          {ActionIcon && <ActionIcon size={16} aria-hidden="true" />}
          <span className="assistant-act-text">
            {busy === 'confirm' ? 'Guardando…' : actionLabel}
          </span>
        </CButton>
      </div>
    </div>
  )
}

export default AssistantActionCard
