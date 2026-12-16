export const ROWS_STEP = 100
export const AUTO_FILTER_MIN = 2
export const AUTO_FILTER_MAX_VALUES = 10
export const AUTO_FILTER_MAX = 4

export const displayOf = (table) => (table?.display === 'inline' ? 'inline' : 'window')

export const showsExpand = (display) => display !== 'inline'

export const shouldLoad = ({ display, opened }) => display === 'inline' || opened === true

export const shownRows = (shown, total) => Math.min(Math.max(shown, ROWS_STEP), total)

export const nextShown = (shown, total) => Math.min(shown + ROWS_STEP, total)

export const hasMore = (shown, total) => shown < total

export const nearBottom = ({ scrollTop, clientHeight, scrollHeight }, margin = 80) =>
  scrollTop + clientHeight >= scrollHeight - margin

const cellText = (value) => (value === null || value === undefined ? '' : String(value))

/**
 * Rowspan de las columnas combinadas sobre las filas que se ven. Una columna combina mientras su valor se repite en filas
 * seguidas y, si hay otra combinada antes, solo dentro de la racha de esa: «Referencia» junta los destinos de un lote y
 * «Destino» no se junta con otro lote aunque el valor sea el mismo.
 *
 * @param {Array<Array>} rows filas visibles
 * @param {number[]} merge índices de las columnas combinadas, en orden
 * @returns {Object<number, number[]>} por columna: el rowspan en la fila donde empieza la racha y 0 en las filas cubiertas
 */
export const mergeSpans = (rows, merge) => {
  const spans = {}
  const starts = {}

  merge.forEach((column, position) => {
    const before = merge[position - 1]

    starts[column] = rows.map(
      (row, index) =>
        index === 0 ||
        cellText(row[column]) !== cellText(rows[index - 1][column]) ||
        (position > 0 && starts[before][index]),
    )

    const result = rows.map(() => 0)
    let head = 0
    starts[column].forEach((isStart, index) => {
      if (isStart) head = index
      result[head] += 1
    })
    spans[column] = result.map((value, index) => (starts[column][index] ? value : 0))
  })

  return spans
}

export const mergeIndices = (columns, merge = []) =>
  merge.map((name) => columns.indexOf(name)).filter((index) => index >= 0)

export const filterOptions = (rows, column) =>
  [...new Set(rows.map((row) => cellText(row[column])).filter((value) => value !== ''))].sort(
    (a, b) => a.localeCompare(b, 'es', { numeric: true, sensitivity: 'base' }),
  )

const isTextColumn = (rows, column) => {
  const values = rows.map((row) => row[column]).filter((value) => value !== null && value !== '')
  return values.length > 0 && values.every((value) => Number.isNaN(Number(value)))
}

/**
 * Columnas por las que filtrar: las que pidió Blessi (`filters`) o, si no pidió ninguna, de respaldo las de texto con pocos
 * valores distintos (de 2 a 10, máximo 4).
 */
export const filterColumns = (columns, rows, requested = []) => {
  const asked = requested.map((name) => columns.indexOf(name)).filter((index) => index >= 0)
  if (asked.length) return asked

  return columns
    .map((name, index) => index)
    .filter((index) => {
      const count = filterOptions(rows, index).length
      return (
        count >= AUTO_FILTER_MIN && count <= AUTO_FILTER_MAX_VALUES && isTextColumn(rows, index)
      )
    })
    .slice(0, AUTO_FILTER_MAX)
}

export const applyColumnFilters = (rows, selected) => {
  const active = Object.entries(selected).filter(([, value]) => value !== '')
  if (!active.length) return rows
  return rows.filter((row) => active.every(([column, value]) => cellText(row[column]) === value))
}

export const shownLabel = (shown, total) =>
  `Mostrando ${Number(shown).toLocaleString('es-CO')} de ${Number(total).toLocaleString('es-CO')}`
