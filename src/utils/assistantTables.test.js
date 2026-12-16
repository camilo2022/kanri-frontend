import assert from 'node:assert/strict'
import { test } from 'node:test'
import {
  ROWS_STEP,
  applyColumnFilters,
  displayOf,
  filterColumns,
  filterOptions,
  hasMore,
  mergeIndices,
  mergeSpans,
  nearBottom,
  nextShown,
  shouldLoad,
  shownLabel,
  shownRows,
  showsExpand,
} from './assistantTables.js'

test('una tabla inline va directo: sin botón de ampliar y con los datos pedidos desde el principio', () => {
  const display = displayOf({ display: 'inline', total: 7 })

  assert.equal(display, 'inline')
  assert.equal(showsExpand(display), false)
  assert.equal(shouldLoad({ display, opened: false }), true)
})

test('una tabla window muestra la tarjeta y solo pide los datos al abrir', () => {
  const display = displayOf({ display: 'window', total: 40 })

  assert.equal(display, 'window')
  assert.equal(showsExpand(display), true)
  assert.equal(shouldLoad({ display, opened: false }), false)
  assert.equal(shouldLoad({ display, opened: true }), true)
})

test('sin display se trata como ventana, para no cargar de más', () => {
  assert.equal(displayOf({ total: 5 }), 'window')
  assert.equal(displayOf(null), 'window')
  assert.equal(shouldLoad({ display: displayOf({ total: 5 }), opened: false }), false)
})

test('la tabla carga más filas al bajar el scroll y para en el total', () => {
  assert.equal(shownRows(0, 1000), ROWS_STEP)
  assert.equal(shownRows(0, 40), 40)
  assert.equal(nextShown(ROWS_STEP, 1000), ROWS_STEP * 2)
  assert.equal(nextShown(950, 1000), 1000)
  assert.equal(hasMore(ROWS_STEP, 1000), true)
  assert.equal(hasMore(1000, 1000), false)
})

test('se pide más filas cuando el scroll llega cerca del final', () => {
  assert.equal(nearBottom({ scrollTop: 0, clientHeight: 400, scrollHeight: 3000 }), false)
  assert.equal(nearBottom({ scrollTop: 2530, clientHeight: 400, scrollHeight: 3000 }), true)
})

test('el texto de arriba dice cuántas filas se ven del total', () => {
  assert.equal(shownLabel(100, 383), 'Mostrando 100 de 383')
  assert.equal(
    shownLabel(1200, 5000),
    `Mostrando ${(1200).toLocaleString('es-CO')} de ${(5000).toLocaleString('es-CO')}`,
  )
})

test('una columna combinada junta las filas seguidas con el mismo valor', () => {
  const rows = [
    ['BL1-A', 'NACIONAL'],
    ['BL1-A', 'STARA'],
    ['BL2-A', 'NACIONAL'],
    ['BL2-A', 'MEDELLIN'],
    ['BL2-A', 'STARA'],
  ]

  assert.deepEqual(mergeSpans(rows, [0])[0], [2, 0, 3, 0, 0])
})

test('una segunda columna combinada solo junta dentro de la racha de la primera', () => {
  const rows = [
    ['BL1-A', 'NACIONAL', 1],
    ['BL1-A', 'NACIONAL', 2],
    ['BL2-A', 'NACIONAL', 3],
  ]
  const spans = mergeSpans(rows, [0, 1])

  assert.deepEqual(spans[0], [2, 0, 1])
  assert.deepEqual(spans[1], [2, 0, 1])
})

test('al reordenar o filtrar las filas, los rowspan se recalculan sobre lo que se ve', () => {
  const rows = [
    ['A', 1],
    ['B', 2],
    ['A', 3],
  ]

  assert.deepEqual(mergeSpans(rows, [0])[0], [1, 1, 1])
  assert.deepEqual(mergeSpans([rows[0], rows[2]], [0])[0], [2, 0])
})

test('sin filas o sin columnas combinadas no hay nada que combinar', () => {
  assert.deepEqual(mergeSpans([], [0]), { 0: [] })
  assert.deepEqual(mergeSpans([['a']], []), {})
  assert.deepEqual(mergeIndices(['Referencia', 'Destino'], ['Destino', 'Nada']), [1])
})

test('los filtros pedidos por Blessi mandan sobre los automáticos', () => {
  const columns = ['Referencia', 'Destino', 'Marca']
  const rows = [
    ['BL1-A', 'NACIONAL', 'BLESS'],
    ['BL2-A', 'STARA', 'ZARETH'],
  ]

  assert.deepEqual(filterColumns(columns, rows, ['Marca']), [2])
})

test('de respaldo se filtra por las columnas de texto con 2 a 10 valores distintos, máximo 4', () => {
  const columns = ['Referencia', 'Destino', 'Unidades', 'Marca']
  const rows = Array.from({ length: 30 }, (_, index) => [
    `BL${index}-A`,
    ['NACIONAL', 'STARA', 'MEDELLIN'][index % 3],
    index,
    index % 2 ? 'BLESS' : 'ZARETH',
  ])

  assert.deepEqual(filterColumns(columns, rows), [1, 3])
  assert.deepEqual(filterColumns(['a', 'b'], [['x', 'y']]), [])
})

test('se filtra por el valor elegido y se pueden combinar varios filtros', () => {
  const rows = [
    ['BL1-A', 'NACIONAL', 'BLESS'],
    ['BL2-A', 'STARA', 'BLESS'],
    ['BL3-A', 'STARA', 'ZARETH'],
  ]

  assert.deepEqual(filterOptions(rows, 1), ['NACIONAL', 'STARA'])
  assert.equal(applyColumnFilters(rows, { 1: 'STARA' }).length, 2)
  assert.equal(applyColumnFilters(rows, { 1: 'STARA', 2: 'ZARETH' }).length, 1)
  assert.equal(applyColumnFilters(rows, { 1: '' }).length, 3)
})
