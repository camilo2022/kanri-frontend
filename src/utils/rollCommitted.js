const lotIncomplete = (productionOrder) => {
  const marks = productionOrder?.lot_marks ?? []
  return (
    marks.some((mark) => mark.settings?.lot_complete === false) &&
    !marks.some((mark) => mark.settings?.lot_complete === true)
  )
}

const committedOf = (detail) => {
  const used = detail.settings?.used
  if (detail.production_order === null || detail.production_order?.status === 'Cancelado')
    return Number(used ?? 0)
  const assigned = Number(detail.settings?.quantity ?? 0)
  if (used == null) return assigned
  return lotIncomplete(detail.production_order) ? Math.max(assigned, Number(used)) : Number(used)
}

const rollCommitted = (details, exceptProductionOrderId = null) =>
  (details ?? [])
    .filter((detail) => detail.production_order_id !== exceptProductionOrderId)
    .reduce((total, detail) => total + committedOf(detail), 0)

export default rollCommitted
