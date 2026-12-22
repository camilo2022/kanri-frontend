import { plural } from '@/utils/plural'

export const deactivationNotice = ({ subprocesses = [], operations = [], previous = [] }) => {
  const parts = []
  const active = (items) => (items ?? []).filter((item) => !item.deleted_at)
  const children = [
    [active(subprocesses), 'subproceso activo', 'subprocesos activos'],
    [active(operations), 'operación activa', 'operaciones activas'],
  ].filter(([items]) => items.length > 0)

  if (children.length > 0) {
    const text = children
      .map(
        ([items, singular, plural_form]) =>
          `${items.length} ${plural(items.length, singular, plural_form)}`,
      )
      .join(' y ')
    parts.push(`<div class="mt-2">Se desactivarán también sus ${text}.</div>`)
  }

  const before = active(previous)
  if (before.length > 0) {
    const names = before.map((item) => `<strong>${item.name}</strong>`).join(', ')
    parts.push(`<div class="mt-2">Está definido como siguiente de ${names}.</div>`)
  }

  return parts.join('')
}
