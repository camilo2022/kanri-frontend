const PROCESS = 'App\\Models\\Process'
const SUBPROCESS = 'App\\Models\\Subprocess'
const OPERATION = 'App\\Models\\Operation'
const SEQUENCE = 'sequence'

const measurement = (...levels) =>
  levels
    .map((level) => level?.settings?.productivity_measurement)
    .find((value) => ['lots', 'units'].includes(value)) ?? null

const isFirstProcess = (process) =>
  !!process.settings?.in_production_order && !(process.before_processes ?? []).length

const isLastChild = (hasNext, parent, flowKey, children) =>
  !hasNext && (parent.settings?.[flowKey] === SEQUENCE || children.length === 1)

const subprocessIsLast = (subprocess, process) =>
  isLastChild(
    (subprocess.after_subprocesses ?? []).length > 0,
    process,
    'subprocess_flow',
    process.subprocesses ?? [],
  )

const operationIsLast = (operation, subprocess, process) =>
  !(operation.after_subprocesses ?? []).length &&
  isLastChild(
    (operation.after_operations ?? []).length > 0,
    subprocess,
    'operation_flow',
    subprocess.operations ?? [],
  ) &&
  subprocessIsLast(subprocess, process)

const employeesOf = (workstation) =>
  (workstation.employees ?? [])
    .map((employee) => ({
      id: employee.id,
      name: [employee.person?.names, employee.person?.last_names].filter(Boolean).join(' ').trim(),
    }))
    .sort((a, b) => a.name.localeCompare(b.name))

const station = (modelType, workstation, step, byLot, group = null) => ({
  model_type: modelType,
  model_id: workstation.id,
  name: workstation.name,
  group,
  by_lot: byLot,
  step_id: step.id,
  automatic: !step.settings?.in_technical_sheet,
  employees: employeesOf(workstation),
})

export const programsChain = (process) =>
  !!process && measurement(process) === 'lots' && process.settings?.subprocess_flow === SEQUENCE

export const workstationsOf = (process) => {
  if (!process) return []
  const subprocesses = process.subprocesses ?? []
  const first = isFirstProcess(process)
  if (!subprocesses.length) {
    const measure = measurement(process)
    return measure ? [station(PROCESS, process, process, measure === 'lots' || first)] : []
  }
  return subprocesses.flatMap((subprocess) => {
    const operations = subprocess.operations ?? []
    if (!operations.length) {
      const measure = measurement(subprocess, process)
      return measure
        ? [
            station(
              SUBPROCESS,
              subprocess,
              subprocess,
              measure === 'lots' || (first && subprocessIsLast(subprocess, process)),
            ),
          ]
        : []
    }
    return operations
      .filter((operation) => measurement(operation, subprocess, process))
      .map((operation) =>
        station(
          OPERATION,
          operation,
          subprocess,
          measurement(operation, subprocess, process) === 'lots' ||
            (first && operationIsLast(operation, subprocess, process)),
          subprocess.name,
        ),
      )
  })
}

export const parallelGroupsOf = (process) => {
  if (!process) return []
  if (process.settings?.subprocess_flow !== SEQUENCE) return [workstationsOf(process)]
  return (process.subprocesses ?? [])
    .filter(
      (subprocess) =>
        subprocess.settings?.operation_flow !== SEQUENCE &&
        (subprocess.operations ?? []).length > 1,
    )
    .map((subprocess) =>
      subprocess.operations.map((operation) => ({ model_type: OPERATION, model_id: operation.id })),
    )
}
