import { CButton } from '@coreui/react'
import { Check, LoaderCircle, ShieldCheck, X } from 'lucide-react'
import { useState } from 'react'
import Swal from 'sweetalert2'
import CellError from '@/components/CellError'
import { thStyleGroup } from '@/components/StyleManagementCollection'
import {
  bulkQuestion,
  bulkTitle,
  pendingActions,
  rowState,
  runSummary,
} from '@/utils/assistantAction'

const STATE_CLASS = {
  pending: 'is-pending',
  confirmed: 'is-confirmed',
  cancelled: 'is-cancelled',
  expired: 'is-expired',
  error: 'is-error',
}

const reasonOf = (result) =>
  result?.errors ? Object.values(result.errors).flat().filter(Boolean)[0] : null

const cutOf = (action) => action.lot?.cut ?? '-'

const referenceOf = (action) => action.lot?.reference ?? action.reference

const processOf = (action) => action.lot?.process ?? '-'

const stepOf = (action) =>
  action.from && action.to ? `${action.from} → ${action.to}` : (action.to ?? '-')

// Muchos lotes a la vez: un solo panel tipo tabla, una fila por lote, con confirmar y cancelar por fila y para todas
const AssistantActionPanel = ({ actions, onResolve }) => {
  const [busy, setBusy] = useState(null)
  const [summary, setSummary] = useState(null)
  const pending = pendingActions(actions)
  const kind = actions[0].kind

  const runOne = async (action, mode) => {
    setBusy(action.ticket)
    await onResolve(mode, { ticket: action.ticket })
    setBusy(null)
  }

  // Recorre la confirmación de siempre, ticket por ticket y en orden; si una falla sigue con las demás
  const runAll = async (mode) => {
    const confirming = mode === 'confirm'
    const asked = await Swal.fire({
      title: confirming
        ? bulkQuestion(kind, pending.length)
        : `¿Cancelar ${pending.length} tarjetas?`,
      text: confirming
        ? 'Se confirman de una en una, en orden.'
        : 'No se hace ningún cambio en esos lotes.',
      icon: 'question',
      showCancelButton: true,
      confirmButtonText: confirming ? 'Sí, confirmar' : 'Sí, cancelar',
      cancelButtonText: 'Volver',
      confirmButtonColor: confirming ? '#3085d6' : '#d33',
    })

    if (!asked.isConfirmed) return

    setBusy('all')
    setSummary(null)
    const rows = []

    for (const action of pending) {
      const result = await onResolve(mode, { ticket: action.ticket })
      rows.push(
        result.action
          ? { ...result.action, reference: action.reference }
          : {
              ...action,
              status: 'error',
              result: reasonOf(result) ?? 'No se pudo completar la acción.',
            },
      )
    }

    setBusy(null)
    setSummary({ mode, ...runSummary(rows) })
  }

  return (
    <div className="assistant-act-wrap">
      <div className="assistant-act is-pending assistant-act-panel">
        <div className="assistant-act-head">
          <ShieldCheck size={18} aria-hidden="true" />
          <div>
            <strong>{bulkTitle(kind)}</strong>
            <small>
              {actions.length} {actions.length === 1 ? 'lote' : 'lotes'}
              {pending.length !== actions.length ? ` · ${pending.length} por confirmar` : ''}
            </small>
          </div>
        </div>

        <div className="bg-white border rounded-3 overflow-hidden border-kanri assistant-act-table">
          <div className="table-responsive assistant-act-panel-scroll">
            <table
              className="table table-hover align-middle mb-0 text-center font-inter"
              aria-label="Lotes por confirmar"
            >
              <thead className="table-sticky-head">
                <tr className="font-poppins">
                  {['Referencia', 'Corte', 'Proceso', 'Fecha', 'Estado', ''].map((name) => (
                    <th key={name || 'acciones'} className="text-center" style={thStyleGroup}>
                      {name}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {actions.map((action) => {
                  const working = busy === action.ticket || busy === 'all'

                  return (
                    <tr key={action.ticket}>
                      <td className="table-cell py-2 px-2 fs-sm">{referenceOf(action)}</td>
                      <td className="table-cell py-2 px-2 fs-sm">{cutOf(action)}</td>
                      <td className="table-cell py-2 px-2 fs-sm">{processOf(action)}</td>
                      <td className="table-cell py-2 px-2 fs-sm">{stepOf(action)}</td>
                      <td className="table-cell py-2 px-2 fs-sm">
                        <span className={`assistant-act-row-state ${STATE_CLASS[action.status]}`}>
                          {rowState(action)}
                        </span>
                        {action.status === 'error' && (
                          <CellError
                            inline
                            title="No se pudo"
                            messages={[action.result ?? 'No se pudo completar la acción.']}
                          />
                        )}
                      </td>
                      <td className="table-cell py-2 px-2">
                        {action.status === 'pending' && (
                          <span className="d-inline-flex gap-1">
                            <button
                              type="button"
                              className="assistant-act-row-btn is-confirm"
                              aria-label="Confirmar"
                              title="Confirmar"
                              disabled={working}
                              onClick={() => runOne(action, 'confirm')}
                            >
                              {working ? (
                                <LoaderCircle size={14} className="spinner-icon" />
                              ) : (
                                <Check size={14} />
                              )}
                            </button>
                            <button
                              type="button"
                              className="assistant-act-row-btn is-cancel"
                              aria-label="Cancelar"
                              title="Cancelar"
                              disabled={working}
                              onClick={() => runOne(action, 'cancel')}
                            >
                              <X size={14} />
                            </button>
                          </span>
                        )}
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        </div>

        {pending.length > 0 && (
          <div className="assistant-act-actions">
            <CButton
              size="sm"
              variant="outline"
              color="secondary"
              disabled={busy !== null}
              onClick={() => runAll('cancel')}
            >
              Cancelar todas
            </CButton>
            <CButton
              size="sm"
              className={`assistant-act-do is-${kind}`}
              disabled={busy !== null}
              onClick={() => runAll('confirm')}
            >
              {busy === 'all' ? <LoaderCircle size={14} className="spinner-icon" /> : null}{' '}
              Confirmar todas ({pending.length})
            </CButton>
          </div>
        )}

        {summary && (
          <div className="assistant-act-run-summary" role="status">
            <strong>
              {summary.mode === 'confirm' ? 'Confirmadas' : 'Canceladas'}: {summary.done}
              {summary.failed.length > 0 ? ` · Con error: ${summary.failed.length}` : ''}
            </strong>
            {summary.failed.length > 0 && (
              <ul>
                {summary.failed.map((item) => (
                  <li key={item.reference}>
                    {item.reference}
                    <CellError inline title="No se pudo" messages={[item.reason]} />
                  </li>
                ))}
              </ul>
            )}
          </div>
        )}
      </div>
    </div>
  )
}

export default AssistantActionPanel
