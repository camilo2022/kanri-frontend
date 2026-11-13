const badgeOf = (settings) =>
  settings?.only_after_previous
    ? { badge: 'Solo si hace el anterior', badgeTone: 'warning' }
    : settings?.in_technical_sheet
      ? { badge: 'Según la ficha', badgeTone: 'info' }
      : { badge: 'Siempre', badgeTone: 'success' }

const conditionOf = (subprocess, nextId, toneName) => {
  const condition = subprocess.settings?.next_conditions?.[nextId]
  const tones = (condition?.wash_tone_ids ?? []).map((id) => toneName[id] ?? id)
  const label = [
    condition?.returns && 'Regresa',
    tones.length > 0 && `${condition?.except ? 'Menos' : 'Solo'} ${tones.join(', ')}`,
  ]
    .filter(Boolean)
    .join(' · ')
  return {
    label: label || null,
    secondary: tones.length > 0 && !condition?.except,
    back: !!condition?.returns,
  }
}

const opensLine = (operation, subprocessIds) =>
  (operation.after_subprocesses ?? []).some((next) => subprocessIds.includes(next.id))

const subprocessNode = (subprocess, subprocessIds) => {
  const operations = subprocess.operations ?? []
  const own = operations.filter((operation) => !opensLine(operation, subprocessIds))
  const ownIds = own.map((operation) => operation.id)
  return {
    key: `subprocess-${subprocess.id}`,
    kind: 'subprocess',
    title: subprocess.name,
    color: subprocess.settings?.color,
    ...badgeOf(subprocess.settings),
    children: operations.map((operation) => ({
      key: `operation-${operation.id}`,
      kind: 'operation',
      title: operation.name,
      color: operation.settings?.color,
      detached: opensLine(operation, subprocessIds),
    })),
    edges: own.flatMap((operation) =>
      (operation.after_operations ?? [])
        .filter((next) => ownIds.includes(next.id))
        .map((next) => ({
          from: `operation-${operation.id}`,
          to: `operation-${next.id}`,
          label: null,
        })),
    ),
  }
}

const processNode = (process, toneName, collapsed) => {
  const subprocesses = process.subprocesses ?? []
  const subprocessIds = subprocesses.map((subprocess) => subprocess.id)
  const base = {
    key: `process-${process.id}`,
    id: process.id,
    kind: 'process',
    title: process.name,
    color: process.settings?.color,
    collapsible: subprocesses.length > 0,
    collapsed: collapsed.includes(process.id),
  }
  if (!subprocesses.length || base.collapsed) return { ...base, children: [], edges: [] }
  const inSequence = process.settings?.subprocess_flow === 'sequence'
  return {
    ...base,
    children: subprocesses.map((subprocess) => subprocessNode(subprocess, subprocessIds)),
    edges: inSequence
      ? subprocesses.flatMap((subprocess) => [
          ...(subprocess.operations ?? []).flatMap((operation) =>
            (operation.after_subprocesses ?? [])
              .filter((next) => subprocessIds.includes(next.id))
              .map((next) => ({
                from: `subprocess-${subprocess.id}`,
                fromLeaf: `operation-${operation.id}`,
                to: `subprocess-${next.id}`,
                label: 'Inicio de línea',
                back: true,
                start: true,
              })),
          ),
          ...(subprocess.after_subprocesses ?? [])
            .filter((next) => subprocessIds.includes(next.id))
            .map((next) => ({
              from: `subprocess-${subprocess.id}`,
              to: `subprocess-${next.id}`,
              ...conditionOf(subprocess, next.id, toneName),
            })),
        ])
      : [],
  }
}

export const buildProcessLines = (processes, tones, processId = null, collapsed = []) => {
  const toneName = Object.fromEntries(tones.map((tone) => [tone.id, tone.name]))
  const allIds = processes.map((process) => process.id)
  const nextOf = (process) =>
    (process.after_processes ?? []).filter((next) => allIds.includes(next.id))
  const connected = new Set(
    processes.flatMap((process) => {
      const next = nextOf(process).map((item) => item.id)
      return next.length ? [process.id, ...next] : []
    }),
  )
  const list = processId
    ? processes.filter((process) => process.id === processId)
    : processes.filter((process) => connected.has(process.id))
  const ids = list.map((process) => process.id)
  return {
    key: 'root',
    kind: 'root',
    children: list.map((process) => processNode(process, toneName, collapsed)),
    edges: list.flatMap((process) =>
      nextOf(process)
        .filter((next) => ids.includes(next.id))
        .map((next) => ({ from: `process-${process.id}`, to: `process-${next.id}`, label: null })),
    ),
  }
}
