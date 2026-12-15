export const INLINE_MAX = 2

const normalize = (text) =>
  String(text ?? '')
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()

export const matchesTransfer = (transfer, query) => {
  const words = normalize(query).split(/\s+/).filter(Boolean)
  const text = normalize(
    [
      transfer.reference,
      transfer.collection,
      transfer.trademark,
      transfer.from,
      transfer.to,
      transfer.bodega,
      transfer.date,
    ].join(' '),
  )
  return words.every((word) => text.includes(word))
}

export const filterTransfers = (transfers, query) =>
  String(query ?? '').trim() === ''
    ? transfers
    : transfers.filter((transfer) => matchesTransfer(transfer, query))

export const optionsOf = (transfers, read) =>
  [...new Set(transfers.flatMap((transfer) => read(transfer)).filter(Boolean))].sort((a, b) =>
    a.localeCompare(b, 'es'),
  )

export const processesOf = (transfer) => [transfer.from, transfer.to]

export const applyFilters = (
  transfers,
  { query = '', collection = '', trademark = '', process = '' },
) =>
  filterTransfers(transfers, query).filter(
    (transfer) =>
      (!collection || transfer.collection === collection) &&
      (!trademark || transfer.trademark === trademark) &&
      (!process || processesOf(transfer).includes(process)),
  )

export const sizeColumns = (transfers) => {
  const columns = new Map()
  transfers.forEach((transfer) =>
    transfer.sizes.forEach((size) => columns.set(size.id ?? size.name, size.name)),
  )
  return [...columns.entries()]
    .sort(([a], [b]) => (typeof a === 'number' && typeof b === 'number' ? a - b : 0))
    .map(([id, name]) => ({ id, name }))
}

export const unitsOfSize = (transfer, column) =>
  transfer.sizes.find((size) => (size.id ?? size.name) === column.id)?.units ?? 0

export const groupByReference = (transfers) => {
  const groups = new Map()

  transfers.forEach((transfer) => {
    const group = groups.get(transfer.reference) ?? { reference: transfer.reference, transfers: [] }
    group.transfers.push(transfer)
    groups.set(transfer.reference, group)
  })

  return [...groups.values()].map((group) => ({
    ...group,
    units: group.transfers.reduce((sum, transfer) => sum + transfer.total, 0),
  }))
}

export const unitsOf = (transfers) => transfers.reduce((sum, transfer) => sum + transfer.total, 0)

export const plural = (count, one, many) => `${count} ${count === 1 ? one : many}`

export const groupSummary = (group) =>
  `${plural(group.transfers.length, 'traslado', 'traslados')} · ${group.units} unidades`

export const buttonSummary = (info) =>
  `${plural(info.count, 'traslado', 'traslados')} · ${plural(info.references, 'referencia', 'referencias')} · ${info.units} unidades`

export const showsInline = (info) => info.count <= INLINE_MAX
