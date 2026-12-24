const SUPPLY = 'App\\Models\\Supply'
const PRODUCT = 'App\\Models\\Product'
const PROCESS = 'App\\Models\\Process'

const number = (value) => Number(value ?? 0) || 0

const text = (value) => String(value ?? '').trim()

const canonical = (value) => {
  if (Array.isArray(value)) return value.map(canonical)

  if (value && typeof value === 'object') {
    return Object.fromEntries(
      Object.keys(value)
        .sort()
        .map((key) => [key, canonical(value[key])]),
    )
  }

  return value ?? null
}

const sameJson = (a, b) => JSON.stringify(canonical(a)) === JSON.stringify(canonical(b))

const savedSizes = (detail) =>
  Object.fromEntries(
    (detail?.production_order_detail_quantities ?? []).map((row) => [
      number(row.size_id),
      number(row.quantity),
    ]),
  )

// Datos de la cabecera que cambiaron respecto al lote guardado
const headerChanges = (draft, original) => {
  const changes = {}

  for (const field of ['status', 'priority', 'production_place']) {
    if (draft[field] !== undefined && text(draft[field]) !== text(original[field])) {
      changes[field] = draft[field]
    }
  }

  if (
    draft.supplier_id !== undefined &&
    number(draft.supplier_id) !== number(original.supplier_id)
  ) {
    changes.supplier_id = draft.supplier_id || null
  }

  const color_id = draft.color_id ?? draft.color?.[0]?.id ?? null
  const saved_color_id = original.color?.[0]?.id ?? null

  if (color_id !== null && number(color_id) !== number(saved_color_id)) {
    changes.color_id = color_id
  }

  const priority_checks = draft.settings?.priority_checks

  if (
    priority_checks !== undefined &&
    !sameJson(priority_checks, original.settings?.priority_checks)
  ) {
    changes.settings = { priority_checks }
  }

  return changes
}

// La tela: solo si cambió el insumo del detalle (se identifica por el id del detalle guardado)
const supplyChanges = (draft, original) => {
  const sent = (draft.production_order_details ?? []).find((detail) => detail.model_type === SUPPLY)

  if (!sent) return []

  const saved = (original.production_order_details ?? []).find(
    (detail) => detail.model_type === SUPPLY && sent.id && number(detail.id) === number(sent.id),
  )

  if (saved && number(saved.model_id) === number(sent.model_id)) return []

  return [
    {
      id: sent.id ?? null,
      destination: null,
      model_id: sent.model_id,
      model_type: SUPPLY,
    },
  ]
}

// La curva: por destino, solo las tallas que cambiaron. Un destino que ya existe se manda con el id de su detalle guardado
const curveChanges = (draft, original) => {
  if (!Array.isArray(draft.curve)) return []

  const saved_details = (original.production_order_details ?? []).filter(
    (detail) => detail.model_type === PRODUCT,
  )

  return draft.curve
    .filter((item) => item.reference_id !== null && item.reference_id !== undefined)
    .flatMap((item) => {
      const saved = saved_details.find(
        (detail) =>
          (item.id && number(detail.id) === number(item.id)) ||
          text(detail.destination) === text(item.destination),
      )
      const quantities = (item.quantities ?? []).filter((size) => size.size_id !== null)

      if (!saved) {
        const sizes = quantities.filter((size) => number(size.quantity) > 0)

        return sizes.length === 0
          ? []
          : [
              {
                id: null,
                destination: item.destination,
                model_id: item.reference_id,
                model_type: PRODUCT,
                sizes: sizes.map((size) => ({
                  id: size.id ?? null,
                  size_id: size.size_id,
                  quantity: number(size.quantity),
                })),
              },
            ]
      }

      const by_size = savedSizes(saved)
      const changed = quantities.filter(
        (size) => number(size.quantity) !== number(by_size[number(size.size_id)]),
      )
      const product_changed = number(saved.model_id) !== number(item.reference_id)

      if (changed.length === 0 && !product_changed) return []

      return [
        {
          id: saved.id,
          destination: saved.destination,
          model_id: item.reference_id,
          model_type: PRODUCT,
          sizes: changed.map((size) => ({
            id: size.id ?? null,
            size_id: size.size_id,
            quantity: number(size.quantity),
          })),
        },
      ]
    })
}

// Las fechas de proceso: las cambiadas o quitadas respecto a la guardada
const programationChanges = (draft, original) => {
  if (
    !draft.programation ||
    typeof draft.programation !== 'object' ||
    Array.isArray(draft.programation)
  ) {
    return []
  }

  const saved_details = (original.production_order_details ?? []).filter(
    (detail) => detail.model_type === PROCESS,
  )

  return Object.values(draft.programation)
    .filter((item) => item)
    .filter((item) => {
      const saved = saved_details.find(
        (detail) => number(detail.model_id) === number(item.model_id),
      )

      return (item.date || null) !== (saved?.settings?.date || null)
    })
    .map((item) => ({
      id: item.id ?? null,
      destination: null,
      model_id: item.model_id,
      model_type: PROCESS,
      settings: { date: item.date || null },
    }))
}

/**
 * Lo que hay que enviar para editar un lote ya guardado: solo los campos de cabecera que cambiaron, la tela si cambió, las tallas
 * modificadas por destino y las fechas de proceso cambiadas o quitadas. Devuelve null si no cambió nada.
 *
 * @param {object} draft Lote con los cambios hechos en pantalla.
 * @param {object} original Copia del lote como se cargó (o como quedó tras guardarlo).
 * @param {object} options curve: false deja la curva fuera (el lote que entrega curva en una reasignación).
 */
export const buildOrderPayload = (draft, original, { curve = true } = {}) => {
  const details = [
    ...supplyChanges(draft, original),
    ...(curve ? curveChanges(draft, original) : []),
    ...programationChanges(draft, original),
  ]
  const payload = {
    ...headerChanges(draft, original),
    ...(details.length > 0 ? { production_order_details: details } : {}),
  }

  return Object.keys(payload).length > 0 ? payload : null
}
