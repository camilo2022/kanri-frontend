import { referenceLabel } from '@/utils/shiftDashboard'

export const buildCompliance = (shift) => {
  const planned = shift.planned_orders ?? []
  const statusOf = (order) => order.plan_progress?.status ?? 'unworked'
  const count = (status) => planned.filter((order) => statusOf(order) === status).length
  const plannedIds = planned.map((order) => order.id)
  const unplanned = Object.values(
    Object.fromEntries(
      (shift.productivity_details ?? [])
        .filter(
          (detail) =>
            detail.settings?.scanned_at &&
            detail.production_order_id &&
            !plannedIds.includes(detail.production_order_id),
        )
        .map((detail) => [
          detail.production_order_id,
          {
            id: detail.production_order_id,
            reference: referenceLabel(
              detail.production_order ?? { id: detail.production_order_id },
            ),
          },
        ]),
    ),
  ).sort((a, b) => a.reference.localeCompare(b.reference))

  return {
    unplanned,
    total: planned.length,
    complete: count('complete'),
    partial: count('partial'),
    unworked: count('unworked'),
    references: planned
      .map((order) => ({ id: order.id, reference: referenceLabel(order), status: statusOf(order) }))
      .sort((a, b) => a.reference.localeCompare(b.reference)),
  }
}
