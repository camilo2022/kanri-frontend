import assert from 'node:assert/strict'
import { test } from 'node:test'
import {
  DEFAULT_PER_PAGE,
  PER_PAGE_OPTIONS,
  clampPage,
  curveCell,
  curveColumns,
  displayOf,
  mergeIndices,
  mergeSpans,
  pageRows,
  pageWindow,
  rangeLabel,
  shouldLoad,
  showsExpand,
  totalPages,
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

test('la tabla se pagina como las listas de Kanri: 10, 50 o 100 por página', () => {
  assert.deepEqual(PER_PAGE_OPTIONS, [10, 50, 100])
  assert.ok(PER_PAGE_OPTIONS.includes(DEFAULT_PER_PAGE))
  assert.equal(totalPages(383, 50), 8)
  assert.equal(totalPages(0, 50), 1)
  assert.equal(clampPage(20, 383, 50), 8)
  assert.equal(clampPage(0, 383, 50), 1)
})

test('cada página trae solo sus filas', () => {
  const rows = Array.from({ length: 23 }, (_, index) => [index])

  assert.equal(pageRows(rows, 1, 10).length, 10)
  assert.equal(pageRows(rows, 3, 10).length, 3)
  assert.deepEqual(pageRows(rows, 2, 10)[0], [10])
})

test('la ventana de páginas muestra hasta 5 números alrededor de la actual', () => {
  assert.deepEqual(pageWindow(1, 8).pages, [1, 2, 3, 4, 5])
  assert.deepEqual(pageWindow(5, 8).pages, [3, 4, 5, 6, 7])
  assert.deepEqual(pageWindow(8, 8).pages, [4, 5, 6, 7, 8])
  assert.deepEqual(pageWindow(1, 2).pages, [1, 2])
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

test('las columnas de un grupo «Curva» se reconocen para pintarlas en azul', () => {
  const columns = ['Referencia', 'T06', 'T08', 'Total']
  const groups = [{ title: 'Curva', columns: ['T06', 'T08'] }]

  assert.deepEqual([...curveColumns(columns, groups)], [1, 2])
  assert.deepEqual([...curveColumns(columns, [{ title: 'Proceso', columns: ['T06', 'T08'] }])], [])
  assert.deepEqual([...curveColumns(columns, [])], [])
})

test('en la curva una talla sin unidades es una línea y no un cero', () => {
  assert.equal(curveCell(0), '–')
  assert.equal(curveCell('0'), '–')
  assert.equal(curveCell(null), '–')
  assert.equal(curveCell(''), '–')
  assert.equal(curveCell(12), 12)
  assert.equal(curveCell('48'), '48')
})

test('el texto dice qué registros se ven y el total, como las listas de Kanri', () => {
  assert.equal(rangeLabel(1, 50, 383), 'Mostrando 1–50 de 383 registros')
  assert.equal(rangeLabel(8, 50, 383), 'Mostrando 351–383 de 383 registros')
  assert.equal(rangeLabel(1, 10, 3), 'Mostrando 1–3 de 3 registros')
  assert.equal(rangeLabel(1, 50, 0), 'Sin registros')
  assert.equal(
    rangeLabel(1, 50, 5000),
    'Mostrando 1–50 de ' + (5000).toLocaleString('es-CO') + ' registros',
  )
})
