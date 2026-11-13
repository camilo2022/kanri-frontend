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

export const inheritStatus = (details, id, status, processes) =>
  innerOf(id, processes).reduce(
    (next, model) =>
      details[model.id] ? { ...next, [model.id]: { ...details[model.id], status } } : next,
    { ...details, [id]: { ...details[id], status } },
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

export const automaticDetails = (process, status, technicalSheetId) =>
  Object.fromEntries(
    Object.values(process?.subprocesses ?? {})
      .filter(isAutomatic)
      .map((subprocess) => [subprocess.id, subprocessDetail(subprocess, status, technicalSheetId)]),
  )
