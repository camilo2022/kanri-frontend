import { changedFields } from './changedFields.js'
import traceLines from './traceLines.js'

const SUPPLY = 'App\\Models\\Supply'
const PRODUCT = 'App\\Models\\Product'
const PIECE = 'App\\Models\\Piece'

const number = (value) => Number(value ?? 0) || 0

const sorted = (list) => [...list].sort()

const sizeLine = (size) => `${size.size_id}:${number(size.quantity)}`

const withQuantity = (sizes) =>
  Object.values(sizes ?? {}).filter((size) => number(size.quantity) > 0)

const canonical = (sizes) => sorted(withQuantity(sizes).map(sizeLine)).join(',')

const currentProducts = (data) =>
  Object.fromEntries(
    (data ?? [])
      .filter((item) => item.product_id !== null && withQuantity(item.sizes).length > 0)
      .map((item) => [
        item.location,
        { model_id: Number(item.product_id), canon: canonical(item.sizes), sizes: item.sizes },
      ]),
  )

const savedProducts = (details) =>
  Object.fromEntries(
    details
      .filter((detail) => detail.model_type === PRODUCT)
      .filter((detail) => withQuantity(detail.production_order_detail_quantities).length > 0)
      .map((detail) => [
        detail.destination,
        {
          model_id: Number(detail.model_id),
          canon: canonical(detail.production_order_detail_quantities),
        },
      ]),
  )

const quantities = (items, key, quantity) =>
  Object.fromEntries(
    items
      .filter((item) => number(quantity(item)) > 0)
      .map((item) => [key(item), number(quantity(item))]),
  )

export const detailElements = ({
  rows,
  data,
  piecesAux,
  rollsAux,
  production_order,
  fabricId,
  fabricChanged,
}) => {
  const saved = production_order?.production_order_details ?? []
  const details = []
  const removed = []

  const current = currentProducts(data)
  const stored = savedProducts(saved)

  for (const destination of new Set([...Object.keys(current), ...Object.keys(stored)])) {
    const now = current[destination]
    const before = stored[destination]

    if (now && (!before || now.canon !== before.canon || now.model_id !== before.model_id)) {
      details.push({
        destination,
        model_id: now.model_id,
        model_type: PRODUCT,
        sizes: Object.values(now.sizes)
          .filter((size) => size.quantity !== 0)
          .map((size) => ({ id: size.id, size_id: size.size_id, quantity: size.quantity })),
      })
    } else if (!now && before) {
      removed.push({ model_type: PRODUCT, model_id: before.model_id, destination })
    }
  }

  const fabricNow = canonical((rows ?? []).flatMap((row) => Object.values(row.sizes ?? {})))
  const fabricBefore = canonical(
    saved
      .filter((detail) => detail.model_type === SUPPLY)
      .flatMap((detail) => detail.production_order_detail_quantities ?? []),
  )

  if (fabricNow !== fabricBefore || fabricChanged) {
    details.push({
      model_id: fabricId,
      model_type: SUPPLY,
      destination: null,
      rows: (rows ?? [])
        .filter((row) => Object.values(row.sizes).some((size) => size.quantity > 0))
        .map((row) => ({
          id: row.id,
          sizes: Object.values(row.sizes)
            .filter((size) => size.quantity > 0)
            .map((size) => ({ id: size.id, size_id: size.size_id, quantity: size.quantity })),
        })),
    })
  }

  const compare = (type, now, before) => {
    for (const id of new Set([...Object.keys(now), ...Object.keys(before)])) {
      if (now[id] === undefined) {
        removed.push({ model_type: type, model_id: Number(id) })
      } else if (now[id] !== before[id]) {
        details.push({
          model_id: Number(id),
          model_type: type,
          destination: null,
          settings: { quantity: now[id] },
        })
      }
    }
  }

  compare(
    PIECE,
    quantities(
      Object.values(piecesAux ?? {}),
      (item) => item.piece,
      (item) => item.quantity,
    ),
    quantities(
      production_order?.pieces ?? [],
      (item) => item.model_id,
      (item) => item.settings?.quantity,
    ),
  )
  compare(
    SUPPLY,
    quantities(
      Object.values(rollsAux ?? {}),
      (item) => item.id,
      (item) => item.utilized,
    ),
    quantities(
      production_order?.rolls ?? [],
      (item) => item.model_id,
      (item) => item.settings?.quantity,
    ),
  )

  return { details, removed }
}

const lines = (settings) =>
  sorted(traceLines(settings).map((item) => `${number(item.large)}|${number(item.quantity)}`))

const sameNumber = (a, b) => number(a) === number(b)

export const productionOrderChanges = ({
  formData,
  production_order,
  settings,
  state,
  hasReassignment,
  hasStrokesFile,
}) => {
  const saved = {
    cut: production_order.cut,
    observation: production_order.observation,
    status: production_order.status,
    production_place: production_order.production_place,
    supplier_id: production_order.supplier_id ?? null,
    fabric_id: production_order.fabric?.model?.id,
    color_id: production_order.color?.[0]?.id,
  }

  const changes = {
    ...changedFields(
      Object.fromEntries(Object.keys(saved).map((key) => [key, formData[key]])),
      saved,
    ),
    ...(sameNumber(formData.efficiency, production_order.efficiency)
      ? {}
      : { efficiency: formData.efficiency }),
    ...(sameNumber(formData.width, production_order.width) ? {} : { width: formData.width }),
    ...(Boolean(formData.pocket_fabric) === Boolean(production_order.pocket_fabric)
      ? {}
      : { pocket_fabric: formData.pocket_fabric }),
  }

  const settingsChanged =
    JSON.stringify(lines(settings)) !== JSON.stringify(lines(production_order.settings))

  const { details, removed } = detailElements({
    ...state,
    production_order,
    fabricId: formData.fabric_id,
    fabricChanged: 'fabric_id' in changes,
  })

  return {
    changes,
    settingsChanged,
    details,
    removed,
    isEmpty:
      Object.keys(changes).length === 0 &&
      !settingsChanged &&
      details.length === 0 &&
      removed.length === 0 &&
      !hasReassignment &&
      !hasStrokesFile,
  }
}
