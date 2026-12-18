// Las tarjetas de un mensaje: la lista (varios lotes) o, en mensajes anteriores a las listas, la tarjeta única.
export const actionsOf = (message) =>
  message.actions?.length ? message.actions : message.action ? [message.action] : []

// Más de 5 tarjetas se muestran como un solo panel tipo tabla; con 5 o menos, tarjetas normales
export const PANEL_AFTER = 5

export const usesPanel = (actions) => actions.length > PANEL_AFTER

export const isLotAction = (action) =>
  ['lot_schedule', 'lot_unschedule', 'lot_approve'].includes(action.kind)

export const pendingActions = (actions) => actions.filter((action) => action.status === 'pending')

export const replaceAction = (actions, updated) =>
  actions.map((action) => (action.ticket === updated.ticket ? updated : action))

const ROW_STATES = {
  pending: 'Pendiente',
  confirmed: 'Confirmada',
  cancelled: 'Cancelada',
  expired: 'Vencida, pídela de nuevo',
  error: 'Error',
}

export const rowState = (action) => ROW_STATES[action.status] ?? ROW_STATES.error

/**
 * La pregunta antes de confirmar todas: «¿Programar 12 lotes?», «¿Quitar la fecha a 3 lotes?» o «¿Aprobar 8 lotes?».
 */
export const bulkQuestion = (kind, count) => {
  const lots = `${count} ${count === 1 ? 'lote' : 'lotes'}`
  if (kind === 'lot_unschedule') return `¿Quitar la fecha a ${lots}?`
  if (kind === 'lot_approve') return `¿Aprobar ${lots}?`
  return `¿Programar ${lots}?`
}

export const bulkTitle = (kind) => {
  if (kind === 'lot_unschedule') return 'Fechas por quitar'
  if (kind === 'lot_approve') return 'Lotes por aprobar'
  return 'Lotes por programar'
}

/**
 * El resumen de confirmar todas (o cancelar todas): cuántas se hicieron y, de las que fallaron, el lote y el motivo.
 */
export const runSummary = (rows) => ({
  done: rows.filter((row) => row.status === 'confirmed' || row.status === 'cancelled').length,
  failed: rows
    .filter((row) => row.status !== 'confirmed' && row.status !== 'cancelled')
    .map((row) => ({ reference: row.reference, reason: row.result ?? rowState(row) })),
})

export const acceptedOf = (action) =>
  Object.fromEntries(action.sizes.map((size) => [size.size_id, size.accepted ?? size.sent]))

const number = (value) =>
  value === '' || value === null || value === undefined ? NaN : Number(value)

export const sizeInvalid = (size, accepted) => {
  const value = number(accepted[size.size_id])
  return !Number.isInteger(value) || value < 0 || value > size.sent
}

export const showsCurve = (action) => action.show_curve ?? true

export const canEditQuantities = (action) =>
  action.kind === 'approve' && action.editable.includes('quantities')

export const summaryOf = (action, accepted) => {
  const sent = action.sizes.reduce((sum, size) => sum + size.sent, 0)
  const changes = action.sizes.filter((size) => Number(accepted[size.size_id]) < size.sent)

  if (changes.length === 0) return [`Todas las tallas completas (${sent})`]

  const total = action.sizes.reduce((sum, size) => sum + Number(accepted[size.size_id]), 0)

  return [
    `Aceptas ${total} de ${sent}`,
    ...changes.map(
      (size) => `Talla ${size.name}: ${Number(accepted[size.size_id])} de ${size.sent}`,
    ),
  ]
}

/**
 * Rechazar y cancelar un traslado exigen el motivo.
 */
export const needsReason = (action) => ['decline', 'cancel'].includes(action.kind)

export const reasonLabel = (action) => {
  if (action.kind === 'cancel') return 'Motivo de la cancelación (obligatorio)'
  if (action.kind === 'decline') return 'Motivo del rechazo (obligatorio)'
  return 'Observación (opcional)'
}

export const canConfirm = (action, accepted, observation) => {
  if (action.status !== 'pending') return false
  if (needsReason(action)) return String(observation ?? '').trim() !== ''
  if (!canEditQuantities(action)) return true
  return !action.sizes.some((size) => sizeInvalid(size, accepted))
}

export const confirmBody = (action, accepted, observation) => {
  const text = String(observation ?? '').trim()

  return {
    ...(canEditQuantities(action)
      ? {
          quantities: action.sizes.map((size) => ({
            size_id: size.size_id,
            quantity: Number(accepted[size.size_id]),
          })),
        }
      : {}),
    ...(action.editable.includes('observation') ? { observation: text === '' ? null : text } : {}),
  }
}

export const fieldErrors = (errors) => ({
  observation: errors?.observation ?? [],
  quantities: errors?.quantities ?? [],
  general: errors?.ticket ?? errors?.message ?? [],
})

/**
 * Totales de la tablita de tallas: lo enviado y lo que se acepta.
 */
export const sizeTotals = (action, accepted) => ({
  sent: action.sizes.reduce((sum, size) => sum + Number(size.sent), 0),
  accepted: action.sizes.reduce((sum, size) => sum + (Number(accepted[size.size_id]) || 0), 0),
})

/**
 * Color de una tarjeta ya resuelta: aprobado en verde, rechazado en rojo, cancelado en naranja.
 */
export const doneTone = (action) => {
  if (action.status === 'confirmed') {
    if (action.kind === 'approve' || action.kind === 'lot_approve') return 'ok'
    if (action.kind === 'send') return 'sent'
    if (action.kind === 'create') return 'created'
    if (action.kind === 'update' || action.kind === 'lot_schedule') return 'updated'
    if (action.kind === 'deactivate' || action.kind === 'lot_unschedule') return 'deactivated'
    return action.kind === 'cancel' ? 'cancelled' : 'rejected'
  }
  if (action.status === 'cancelled') return 'cancelled'
  if (action.status === 'expired') return 'off'
  return 'error'
}

const DONE_TITLES = {
  approve: 'Traslado aprobado',
  decline: 'Traslado rechazado',
  cancel: 'Traslado cancelado',
  send: 'Traslado realizado',
  create: 'Turno creado',
  update: 'Turno ajustado',
  deactivate: 'Turno desactivado',
  lot_approve: 'Lote aprobado',
  lot_schedule: 'Lote programado',
  lot_unschedule: 'Fecha quitada',
  schedule: 'Lotes programados',
}

/**
 * La tarjeta de una acción hecha dice qué pasó: «Traslado aprobado», no el nombre del botón («Aprobar traslado»).
 */
export const doneTitle = (action) => DONE_TITLES[action.kind] ?? action.title

/**
 * Debajo del título: la referencia, de qué proceso a qué proceso y cuántas unidades.
 */
export const doneDetail = (action) => {
  const units = Number(action.units)
  return [
    action.target ? action.reference + ' → ' + action.target : action.reference,
    action.detail ?? null,
    action.from && action.to ? `${action.from} → ${action.to}` : null,
    Number.isFinite(units) && action.units !== undefined && action.units !== null
      ? `${units.toLocaleString('es-CO')} ${units === 1 ? 'unidad' : 'unidades'}`
      : null,
  ]
    .filter(Boolean)
    .join(' · ')
}
