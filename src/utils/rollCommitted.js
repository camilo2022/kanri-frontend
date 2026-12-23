const committedOf = (detail) => {
  if (detail.settings?.used != null) return Number(detail.settings.used)
  if (detail.production_order === null || detail.production_order?.status === 'Cancelado') return 0
  return Number(detail.settings?.quantity ?? 0)
}

const rollCommitted = (details, exceptProductionOrderId = null) =>
  (details ?? [])
    .filter((detail) => detail.production_order_id !== exceptProductionOrderId)
    .reduce((total, detail) => total + committedOf(detail), 0)

export default rollCommitted
