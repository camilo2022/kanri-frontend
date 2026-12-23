const innerOf = (id, processes) => {
  const list = Object.values(processes ?? {})
  const process = list.find((item) => Number(item.id) === Number(id))
  if (process) {
    return Object.values(process.subprocesses ?? {}).flatMap((subprocess) => [
      subprocess,
      ...Object.values(subprocess.operations ?? {}),
    ])
  }
  const subprocess = list
    .flatMap((item) => Object.values(item.subprocesses ?? {}))
    .find((item) => Number(item.id) === Number(id))
  return Object.values(subprocess?.operations ?? {})
}

const withStatus = (detail, status) => ({
  ...detail,
  status,
  ...(detail?.status === 'Aprobado' && status !== 'Aprobado' ? { reopened: true } : {}),
})

export const inheritStatus = (details, id, status, processes) =>
  innerOf(id, processes).reduce(
    (next, model) =>
      details[model.id] ? { ...next, [model.id]: withStatus(details[model.id], status) } : next,
    { ...details, [id]: withStatus(details[id], status) },
  )

export const isAutomatic = (subprocess) => !subprocess?.settings?.in_technical_sheet

export const subprocessDetail = (subprocess, status, technicalSheetId) => ({
  model_id: Number(subprocess.id),
  model_type: 'App\\Models\\Subprocess',
  technical_sheet_id: technicalSheetId,
  settings: {
    dinamic: { ...subprocess?.settings?.schema?.dinamic, insert_values: false, values: [] },
    static: { ...subprocess?.settings?.schema?.static, insert_values: false, values: {} },
  },
  status,
})

const sameId = (a, b) => Number(a) === Number(b)

const isMarked = (subprocess, details) =>
  !!details?.[subprocess.id] ||
  Object.values(subprocess.operations ?? {}).some(
    (operation) => !operation.deleted_at && details?.[operation.id],
  )

const passesTone = (previous, subprocess, washToneId) => {
  const condition = previous?.settings?.next_conditions?.[subprocess.id]
  const tones = condition?.wash_tone_ids ?? []

  if (!tones.length || !washToneId) return true

  const listed = tones.map(Number).includes(Number(washToneId))
  return condition?.except ? !listed : listed
}

export const subprocessApplies = (subprocess, process, details, washToneId, visited = []) => {
  if (!isAutomatic(subprocess) && !isMarked(subprocess, details)) return false
  if (!subprocess?.settings?.only_after_previous) return true
  if (visited.includes(subprocess.id)) return false

  const subprocesses = Object.values(process?.subprocesses ?? {})
  const opensLine = subprocesses.some((item) =>
    Object.values(item.operations ?? {}).some(
      (operation) =>
        !operation.deleted_at &&
        details?.[operation.id] &&
        (operation.after_subprocesses ?? []).some((next) => sameId(next.id, subprocess.id)),
    ),
  )

  return (
    opensLine ||
    subprocesses.some(
      (previous) =>
        !previous.deleted_at &&
        (previous.after_subprocesses ?? []).some((next) => sameId(next.id, subprocess.id)) &&
        !previous?.settings?.next_conditions?.[subprocess.id]?.returns &&
        passesTone(previous, subprocess, washToneId) &&
        subprocessApplies(previous, process, details, washToneId, [...visited, subprocess.id]),
    )
  )
}

export const automaticDetails = (process, status, technicalSheetId, details = {}, washToneId) =>
  Object.fromEntries(
    Object.values(process?.subprocesses ?? {})
      .filter(
        (subprocess) =>
          isAutomatic(subprocess) &&
          !subprocess.deleted_at &&
          subprocessApplies(subprocess, process, details, washToneId),
      )
      .map((subprocess) => [subprocess.id, subprocessDetail(subprocess, status, technicalSheetId)]),
  )

const startsChain = (subprocess, process) =>
  !isAutomatic(subprocess) &&
  !subprocess.deleted_at &&
  process?.settings?.subprocess_flow === 'sequence' &&
  (subprocess.after_subprocesses ?? []).length > 0 &&
  !Object.values(process?.subprocesses ?? {}).some(
    (previous) =>
      !previous.deleted_at &&
      (previous.after_subprocesses ?? []).some((next) => sameId(next.id, subprocess.id)) &&
      !previous?.settings?.next_conditions?.[subprocess.id]?.returns,
  )

export const defaultDetails = (process, status, technicalSheetId) =>
  Object.fromEntries(
    Object.values(process?.subprocesses ?? {})
      .filter((subprocess) => startsChain(subprocess, process))
      .map((subprocess) => [subprocess.id, subprocessDetail(subprocess, status, technicalSheetId)]),
  )

export const syncAutomaticDetails = (details, processes, technicalSheetId, washToneId) => {
  let next = details
  const removed = []

  Object.values(processes ?? {}).forEach((process) => {
    if (!details?.[process.id]) return

    Object.values(process?.subprocesses ?? {})
      .filter((subprocess) => isAutomatic(subprocess) && !subprocess.deleted_at)
      .forEach((subprocess) => {
        const applies = subprocessApplies(subprocess, process, details, washToneId)

        if (applies && !next[subprocess.id]) {
          next = {
            ...next,
            [subprocess.id]: subprocessDetail(
              subprocess,
              details[process.id].status ?? 'Pendiente',
              technicalSheetId,
            ),
          }
        }

        if (!applies && next[subprocess.id]) {
          next = Object.fromEntries(
            Object.entries(next).filter(([key]) => !sameId(key, subprocess.id)),
          )
          removed.push({
            model_type: 'App\\Models\\Subprocess',
            model_id: Number(subprocess.id),
            parent_id: Number(process.id),
          })
        }
      })
  })

  return { details: next, removed }
}

const NEXT_SHEET_STATUSES = {
  Pendiente: ['En revision', 'Cancelado'],
  'En revision': ['Aprobado', 'Cancelado'],
  Aprobado: ['En revision', 'Cancelado'],
  Cancelado: ['Pendiente'],
}

export const SHEET_STATUSES_WITH_LOTS = ['En revision', 'Aprobado']

export const nextSheetStatuses = (statuses, current) =>
  (statuses ?? []).filter(
    (status) => status === current || (NEXT_SHEET_STATUSES[current] ?? statuses).includes(status),
  )
