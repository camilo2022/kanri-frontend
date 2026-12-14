export const acceptedOf = (action) =>
  Object.fromEntries(action.sizes.map((size) => [size.size_id, size.accepted ?? size.sent]))

const number = (value) =>
  value === '' || value === null || value === undefined ? NaN : Number(value)

export const sizeInvalid = (size, accepted) => {
  const value = number(accepted[size.size_id])
  return !Number.isInteger(value) || value < 0 || value > size.sent
}

export const canConfirm = (action, accepted, observation) => {
  if (action.status !== 'pending') return false
  if (action.kind === 'decline') return String(observation ?? '').trim() !== ''
  return !action.sizes.some((size) => sizeInvalid(size, accepted))
}

export const confirmBody = (action, accepted, observation) => {
  const text = String(observation ?? '').trim()

  return {
    ...(action.kind === 'approve' && action.editable.includes('quantities')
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
