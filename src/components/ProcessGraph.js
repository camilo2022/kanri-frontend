import { Minus, Plus } from 'lucide-react'

const LEAF = {
  root: { w: 0, h: 0 },
  process: { w: 200, h: 44 },
  subprocess: { w: 200, h: 62 },
  operation: { w: 170, h: 38 },
}
const LEVEL = {
  root: { gapX: 90, gapY: 40, header: 0, pad: 24, minWidth: 0, alignTop: true },
  process: { gapX: 60, gapY: 16, header: 38, pad: 16, minWidth: 240 },
  subprocess: { gapX: 34, gapY: 8, header: 52, pad: 10, minWidth: 220 },
}
const LANE = 14
const LABEL_SPACE = 80
const CORNER = 12
const UNDER_SPACE = 24

const backEdges = (nodes, edges) => {
  const state = {}
  const back = new Set(edges.filter((edge) => edge.back))
  const ordered = [...edges]
    .filter((edge) => !edge.back)
    .sort((a, b) => Number(!!a.secondary) - Number(!!b.secondary))
  const visit = (key) => {
    state[key] = 'open'
    ordered
      .filter((edge) => edge.from === key)
      .forEach((edge) => {
        if (state[edge.to] === 'open') back.add(edge)
        else if (!state[edge.to]) visit(edge.to)
      })
    state[key] = 'done'
  }
  const targets = new Set(edges.map((edge) => edge.to))
  ;[...nodes.filter((node) => !targets.has(node.key)), ...nodes].forEach(
    (node) => !state[node.key] && visit(node.key),
  )
  return back
}

const layers = (nodes, edges) => {
  const level = Object.fromEntries(nodes.map((node) => [node.key, 0]))
  const incoming = Object.fromEntries(nodes.map((node) => [node.key, 0]))
  edges.forEach((edge) => (incoming[edge.to] += 1))
  const queue = nodes.filter((node) => !incoming[node.key]).map((node) => node.key)
  while (queue.length) {
    const key = queue.shift()
    edges
      .filter((edge) => edge.from === key)
      .forEach((edge) => {
        level[edge.to] = Math.max(level[edge.to], level[key] + 1)
        incoming[edge.to] -= 1
        if (incoming[edge.to] === 0) queue.push(edge.to)
      })
  }
  return level
}

const columnsOf = (nodes, edges, forward, looseFirst) => {
  if (!edges.length) return [nodes]
  const linked = new Set(forward.flatMap((edge) => [edge.from, edge.to]))
  const chained = nodes.filter((node) => linked.has(node.key))
  const level = layers(chained, forward)
  const columns = []
  chained.forEach((node) => {
    columns[level[node.key]] ??= []
    columns[level[node.key]].push(node)
  })
  const compact = columns.filter(Boolean)
  const position = {}
  compact.forEach((column, index) => {
    if (index > 0) {
      const weight = (node) => {
        const parents = forward
          .filter((edge) => edge.to === node.key && position[edge.from] !== undefined)
          .map((edge) => position[edge.from])
        return parents.length
          ? parents.reduce((total, value) => total + value, 0) / parents.length
          : Infinity
      }
      column.sort((a, b) => weight(a) - weight(b))
    }
    column.forEach((node, place) => (position[node.key] = (place + 1) / (column.length + 1)))
  })
  const loose = nodes.filter((node) => !linked.has(node.key))
  if (!compact.length) return [loose]
  if (loose.length) compact[looseFirst ? 0 : compact.length - 1].push(...loose)
  return compact
}

const measure = (node) => {
  if (!node.children?.length) {
    const size = LEAF[node.kind]
    return { ...node, w: size.w, h: size.h }
  }
  const config = LEVEL[node.kind]
  const children = node.children.map(measure)
  const edges = node.edges ?? []
  const back = backEdges(children, edges)
  const forward = edges.filter((edge) => !back.has(edge))
  const columns = columnsOf(children, edges, forward, node.kind === 'root')
  const columnIndex = {}
  columns.forEach((column, index) => column.forEach((child) => (columnIndex[child.key] = index)))
  const lanes = edges.filter(
    (edge) => back.has(edge) || columnIndex[edge.to] - columnIndex[edge.from] !== 1,
  )
  const labeled = new Set(
    edges.filter((edge) => edge.label && !lanes.includes(edge)).map((edge) => columnIndex[edge.to]),
  )
  const over = node.kind === 'root' ? lanes.filter((edge) => back.has(edge)) : lanes
  const top = config.header + config.pad + (over.length ? over.length * LANE + 8 : 0)
  const heightOf = (column) =>
    column.reduce((total, child) => total + child.h, 0) + (column.length - 1) * config.gapY
  const contentHeight = Math.max(...columns.map(heightOf))
  let x = config.pad + lanes.length * 4
  const placed = columns.flatMap((column, index) => {
    if (index > 0) x += config.gapX + (labeled.has(index) ? LABEL_SPACE : 0)
    const width = Math.max(...column.map((child) => child.w))
    let y = top + (config.alignTop ? 0 : (contentHeight - heightOf(column)) / 2)
    const items = column.map((child) => {
      const item = {
        ...child,
        x: x + (width - child.w) / 2,
        y,
        column: index,
        columnX: x,
        columnEnd: x + width,
      }
      y += child.h + config.gapY
      return item
    })
    x += width
    return items
  })
  const hasIn = (key) => forward.some((edge) => edge.to === key)
  const hasOut = (key) => edges.some((edge) => edge.from === key && !edge.secondary && !edge.start)
  const linked = new Set(forward.flatMap((edge) => [edge.from, edge.to]))
  const own = placed.filter((child) => !child.detached)
  const starts = own.filter(
    (child) => !hasIn(child.key) && (!forward.length || linked.has(child.key)),
  )
  const ends = own.filter((child) => !hasOut(child.key))
  const fallback = own.length ? own : placed
  return {
    ...node,
    children: placed,
    edges,
    lanes,
    starts: (starts.length ? starts : fallback).map((child) => child.key),
    ends: (ends.length ? ends : fallback).map((child) => child.key),
    w: Math.max(config.minWidth, x + config.pad + (lanes.length ? 24 + lanes.length * 4 : 0)),
    h: top + contentHeight + config.pad + (lanes.length > over.length ? UNDER_SPACE : 0),
  }
}

const toAbsolute = (node, x = 0, y = 0) => ({
  ...node,
  x,
  y,
  children: node.children?.map((child) =>
    toAbsolute(
      { ...child, columnX: x + child.columnX, columnEnd: x + child.columnEnd },
      x + child.x,
      y + child.y,
    ),
  ),
})

const terminals = (node, list) =>
  node.children?.length
    ? node.children
        .filter((child) => node[list].includes(child.key))
        .flatMap((child) => terminals(child, list))
    : [node]

const findNode = (node, key) =>
  node.key === key
    ? node
    : (node.children ?? []).reduce((found, child) => found ?? findNode(child, key), null)

const middle = (item) => item.y + item.h / 2

const smooth = (points) => {
  const list = points.filter(
    (point, index) =>
      index === 0 || point.x !== points[index - 1].x || point.y !== points[index - 1].y,
  )
  const distance = (a, b) => Math.abs(a.x - b.x) + Math.abs(a.y - b.y)
  const toward = (from, to, amount) => {
    const length = distance(from, to) || 1
    return {
      x: from.x + ((to.x - from.x) / length) * amount,
      y: from.y + ((to.y - from.y) / length) * amount,
    }
  }
  const corners = list.slice(1, -1).map((point, index) => {
    const before = list[index]
    const after = list[index + 2]
    const radius = Math.min(CORNER, distance(before, point) / 2, distance(point, after) / 2)
    const a = toward(point, before, radius)
    const b = toward(point, after, radius)
    return `L ${a.x} ${a.y} Q ${point.x} ${point.y} ${b.x} ${b.y}`
  })
  const last = list[list.length - 1]
  return `M ${list[0].x} ${list[0].y} ${corners.join(' ')} L ${last.x} ${last.y}`
}

const routes = (node) => {
  if (!node.children?.length) return []
  const config = LEVEL[node.kind]
  const child = (key) => node.children.find((item) => item.key === key)
  const origins = {}
  const own = node.edges
    .filter((edge) => child(edge.from) && child(edge.to))
    .map((edge) => {
      const from = child(edge.from)
      const to = child(edge.to)
      const sources = edge.fromLeaf ? [findNode(from, edge.fromLeaf)] : terminals(from, 'ends')
      const targets = edge.start ? [to] : terminals(to, 'starts')
      const dots = sources.map((item) => ({ x: item.x + item.w + 4, y: middle(item) }))
      const lane = node.lanes.indexOf(edge)
      const through = (source, target) => {
        const begin = { x: source.x + source.w + 8, y: middle(source) }
        const finish = { x: target.x - 2, y: middle(target) }
        if (lane === -1) {
          return [begin, { x: bus, y: begin.y }, { x: bus, y: finish.y }, finish]
        }
        return [
          begin,
          { x: busOut, y: begin.y },
          { x: busOut, y: laneY },
          { x: busIn, y: laneY },
          { x: busIn, y: finish.y },
          finish,
        ]
      }
      let bus = 0
      const between = node.children.filter(
        (item) => item.column > from.column && item.column < to.column,
      )
      const laneY =
        node.kind === 'root' && !edge.back
          ? Math.max(
              ...sources.map(middle),
              ...between.map((item) => item.y + item.h + 16 + lane * 6),
            )
          : node.y + config.header + config.pad / 2 + lane * LANE
      const busOut = from.columnEnd + 12 + lane * 4
      const busIn = to.columnX - 12 - lane * 4
      if (lane === -1) {
        origins[to.column] ??= []
        if (!origins[to.column].includes(edge.from)) origins[to.column].push(edge.from)
        bus = to.columnX - 16 - origins[to.column].indexOf(edge.from) * 9
      }
      return {
        edge,
        dots,
        paths: sources.flatMap((source) =>
          targets.map((target) => smooth(through(source, target))),
        ),
        labelX: lane === -1 ? bus - LABEL_SPACE / 2 : (busOut + busIn) / 2,
        labelY: lane === -1 ? middle(sources[0]) : laneY,
      }
    })
  return [...own, ...node.children.flatMap(routes)]
}

const flatten = (node) => {
  const inner = (node.children ?? []).flatMap(flatten)
  return node.kind === 'root' ? inner : [node, ...inner]
}

const Toggle = ({ node, onToggle }) =>
  node.collapsible && onToggle ? (
    <button
      type="button"
      className="graph-toggle"
      title={node.collapsed ? 'Expandir' : 'Contraer'}
      onClick={() => onToggle(node.id)}
    >
      {node.collapsed ? <Plus size={14} /> : <Minus size={14} />}
    </button>
  ) : null

const groupStyle = (node) => ({
  left: node.x,
  top: node.y,
  width: node.w,
  '--graph-group-color': node.color || undefined,
})

const Group = ({ node }) => (
  <div
    className={`graph-group graph-group-${node.kind}`}
    style={{ ...groupStyle(node), height: node.h }}
  />
)

const GroupHeader = ({ node, onToggle }) => (
  <div
    className={`graph-group-header graph-group-header-${node.kind} font-montserrat`}
    style={groupStyle(node)}
  >
    <span className="graph-group-title" title={node.title}>
      {node.title}
    </span>
    {node.badge && (
      <span className={`graph-node-badge graph-badge-${node.badgeTone} font-inter`}>
        {node.badge}
      </span>
    )}
    {node.kind === 'process' && !node.edges.length && node.children.length > 1 && (
      <span className="graph-group-tag font-inter">En paralelo</span>
    )}
    <Toggle node={node} onToggle={onToggle} />
  </div>
)

const Leaf = ({ node, onToggle }) => (
  <div
    className={`graph-node graph-node-${node.kind} font-inter`}
    style={{
      left: node.x,
      top: node.y,
      width: node.w,
      height: node.h,
      borderLeftColor: node.color || undefined,
    }}
    title={node.title}
  >
    <div className="graph-node-title font-montserrat">
      <span>{node.title}</span>
      <Toggle node={node} onToggle={onToggle} />
    </div>
    {node.badge && (
      <span className={`graph-node-badge graph-badge-${node.badgeTone ?? 'info'}`}>
        {node.badge}
      </span>
    )}
  </div>
)

const edgeTone = (edge) =>
  edge.start ? 'start' : edge.back ? 'back' : edge.label ? 'conditional' : 'normal'

const LEGEND_LINES = [
  { tone: 'normal', text: 'Sigue al siguiente paso' },
  { tone: 'conditional', text: 'Solo con esos tonos («Solo» / «Menos»)' },
  { tone: 'back', text: 'Regresa: vuelve a pasar por ese paso' },
  { tone: 'start', text: 'Inicio de línea: la operación abre ahí' },
]

export const ProcessLegend = () => (
  <aside className="graph-legend font-inter">
    <div className="graph-legend-title font-montserrat">¿Qué significa cada cosa?</div>
    <div className="graph-legend-section font-montserrat">Líneas</div>
    {LEGEND_LINES.map((line) => (
      <div key={line.tone} className="graph-legend-row">
        <svg width="34" height="10" className="flex-shrink-0">
          <path d="M 1 5 H 33" className={`graph-edge graph-edge-${line.tone}`} />
        </svg>
        <span>{line.text}</span>
      </div>
    ))}
    <div className="graph-legend-section font-montserrat">Recuadros</div>
    <div className="graph-legend-row">
      <span className="graph-legend-box graph-group-process" />
      <span>Proceso</span>
    </div>
    <div className="graph-legend-row">
      <span className="graph-legend-box graph-group-subprocess" />
      <span>Subproceso con sus operaciones</span>
    </div>
    <div className="graph-legend-section font-montserrat">Etiquetas</div>
    <div className="graph-legend-item">
      <span className="graph-node-badge graph-badge-info">Según la ficha</span>
      <span>Solo si la ficha lo trae; si no, se salta</span>
    </div>
    <div className="graph-legend-item">
      <span className="graph-node-badge graph-badge-success">Siempre</span>
      <span>Todas las referencias pasan</span>
    </div>
    <div className="graph-legend-item">
      <span className="graph-node-badge graph-badge-warning">Solo si hace el anterior</span>
      <span>Depende del paso anterior</span>
    </div>
    <div className="graph-legend-item">
      <span className="graph-group-tag">En paralelo</span>
      <span>Sin orden entre ellos</span>
    </div>
  </aside>
)

const ProcessGraph = ({ tree, onToggle }) => {
  const root = toAbsolute(measure(tree))
  const nodes = flatten(root)
  const paths = routes(root)
  const groups = nodes.filter((node) => node.children?.length)
  return (
    <div className="graph-scroll border rounded-3 border-kanri">
      <div className="graph-canvas" style={{ width: root.w, height: root.h }}>
        {groups.map((node) => (
          <Group key={node.key} node={node} />
        ))}
        <svg className="graph-edges" width={root.w} height={root.h}>
          <defs>
            {['normal', 'conditional', 'back', 'start'].map((tone) => (
              <marker
                key={tone}
                id={`graph-arrow-${tone}`}
                viewBox="0 0 10 10"
                refX="9"
                refY="5"
                markerWidth="6"
                markerHeight="6"
                orient="auto"
              >
                <path d="M 1 1 L 9 5 L 1 9" className={`graph-arrow-head graph-arrow-${tone}`} />
              </marker>
            ))}
          </defs>
          {paths.flatMap((route, index) => [
            ...route.paths.map((d, line) => (
              <path
                key={`${index}-p${line}`}
                d={d}
                className={`graph-edge graph-edge-${edgeTone(route.edge)}`}
                markerEnd={`url(#graph-arrow-${edgeTone(route.edge)})`}
              />
            )),
            ...route.dots.map((dot, line) => (
              <circle
                key={`${index}-d${line}`}
                cx={dot.x}
                cy={dot.y}
                r="3.5"
                className={`graph-dot graph-dot-${edgeTone(route.edge)}`}
              />
            )),
          ])}
        </svg>
        {groups.map((node) => (
          <GroupHeader key={node.key} node={node} onToggle={onToggle} />
        ))}
        {nodes
          .filter((node) => !node.children?.length)
          .map((node) => (
            <Leaf key={node.key} node={node} onToggle={onToggle} />
          ))}
        {paths
          .filter((route) => route.edge.label)
          .map((route, index) => (
            <span
              key={`label-${index}`}
              className={`graph-edge-label font-inter ${route.edge.start ? 'graph-edge-label-start' : ''}`}
              style={{ left: route.labelX, top: route.labelY }}
            >
              {route.edge.label}
            </span>
          ))}
      </div>
    </div>
  )
}

export default ProcessGraph
