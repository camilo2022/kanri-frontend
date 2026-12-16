export const PER_PAGE_OPTIONS = [10, 50, 100]
export const DEFAULT_PER_PAGE = 50

export const displayOf = (table) => (table?.display === 'inline' ? 'inline' : 'window')

export const showsExpand = (display) => display !== 'inline'

export const shouldLoad = ({ display, opened }) => display === 'inline' || opened === true

export const totalPages = (total, perPage) => Math.max(Math.ceil(total / perPage), 1)

export const clampPage = (page, total, perPage) =>
  Math.min(Math.max(page, 1), totalPages(total, perPage))

export const pageRows = (rows, page, perPage) => rows.slice((page - 1) * perPage, page * perPage)

export const pageWindow = (current, total, size = 5) => {
  let start = Math.max(1, current - Math.floor(size / 2))
  let end = start + size - 1

  if (end > total) {
    end = total
    start = Math.max(1, end - size + 1)
  }

  return { pages: Array.from({ length: end - start + 1 }, (_, index) => start + index), start, end }
}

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

/**
 * Índices de las columnas de la curva por tallas: las de un grupo cuyo título es «Curva». Siempre se dibujan en azul.
 */
export const curveColumns = (columns, groups = []) =>
  new Set(
    groups
      .filter((group) => /curva/i.test(group.title ?? ''))
      .flatMap((group) => group.columns.map((name) => columns.indexOf(name)))
      .filter((index) => index >= 0),
  )

/**
 * Una talla sin unidades se dibuja como una línea, no como un cero.
 */
export const curveCell = (value) => {
  if (value === null || value === undefined || value === '') return '–'
  return Number(value) === 0 ? '–' : value
}

/**
 * «Mostrando 51–100 de 383 registros»: el rango de la página y el total (con la búsqueda aplicada).
 */
export const rangeLabel = (page, perPage, total) => {
  if (!total) return 'Sin registros'
  const number = (value) => Number(value).toLocaleString('es-CO')
  const from = (page - 1) * perPage + 1
  const to = Math.min(page * perPage, total)
  return `Mostrando ${number(from)}–${number(to)} de ${number(total)} registros`
}
