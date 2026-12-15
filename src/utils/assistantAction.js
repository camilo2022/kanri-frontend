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

export const canConfirm = (action, accepted, observation) => {
  if (action.status !== 'pending') return false
  if (action.kind === 'decline') return String(observation ?? '').trim() !== ''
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
