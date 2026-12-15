import assert from 'node:assert/strict'
import { test } from 'node:test'
import {
  buttonSummary,
  filterTransfers,
  groupByReference,
  groupSummary,
  showsInline,
  unitsOf,
} from './assistantTransfers.js'

const transfer = (reference, from, to, total, bodega = 'NACIONAL') => ({
  reference,
  from,
  to,
  bodega,
  date: '2026-04-30',
  total,
  sizes: [{ name: 'T04', units: total }],
})

const list = () => [
  transfer('CK363002-A', 'TERMINACIÓN', 'BODEGA', 116),
  transfer('SH562047-A', 'TERMINACIÓN', 'BODEGA', 130),
  transfer('SH562047-A', 'CONFECCIÓN', 'TERMINACIÓN', 111, 'MEDELLIN'),
]

test('agrupa los traslados por referencia y suma sus unidades', () => {
  const groups = groupByReference(list())

  assert.deepEqual(
    groups.map((group) => [group.reference, group.transfers.length, group.units]),
    [
      ['CK363002-A', 1, 116],
      ['SH562047-A', 2, 241],
    ],
  )
})

test('el resumen de un grupo y del botón usa singular y plural', () => {
  const [one, two] = groupByReference(list())

  assert.equal(groupSummary(one), '1 traslado · 116 unidades')
  assert.equal(groupSummary(two), '2 traslados · 241 unidades')
  assert.equal(
    buttonSummary({ count: 5, references: 3, units: 676 }),
    '5 traslados · 3 referencias · 676 unidades',
  )
  assert.equal(
    buttonSummary({ count: 1, references: 1, units: 35 }),
    '1 traslado · 1 referencia · 35 unidades',
  )
})

test('el buscador ignora mayúsculas y tildes y mira referencia, procesos, bodega y fecha', () => {
  const transfers = list()

  assert.equal(filterTransfers(transfers, '').length, 3)
  assert.equal(filterTransfers(transfers, 'sh562').length, 2)
  assert.equal(filterTransfers(transfers, 'terminacion').length, 3)
  assert.equal(filterTransfers(transfers, 'confeccion terminacion').length, 1)
  assert.equal(filterTransfers(transfers, 'medellin').length, 1)
  assert.equal(filterTransfers(transfers, '2026-04').length, 3)
  assert.equal(filterTransfers(transfers, 'noexiste').length, 0)
})

test('se muestran directo en el chat hasta dos traslados y de tres en adelante en la ventana', () => {
  assert.equal(showsInline({ count: 1 }), true)
  assert.equal(showsInline({ count: 2 }), true)
  assert.equal(showsInline({ count: 3 }), false)
})

test('suma las unidades de una lista de traslados', () => {
  assert.equal(unitsOf(list()), 357)
  assert.equal(unitsOf([]), 0)
})

test('los filtros de colección, marca y proceso se combinan con el buscador', async () => {
  const { applyFilters, optionsOf, processesOf } = await import('./assistantTransfers.js')
  const rows = [
    { ...transfer('CK1-A', 'CORTE', 'TERMINACIÓN', 10), collection: 'VERANO', trademark: 'BOSS' },
    {
      ...transfer('CK2-A', 'TERMINACIÓN', 'BODEGA', 20),
      collection: 'INVIERNO',
      trademark: 'BOSS',
    },
    { ...transfer('SH3-A', 'CORTE', 'BODEGA', 30), collection: 'VERANO', trademark: 'LEV' },
  ]

  assert.deepEqual(
    optionsOf(rows, (row) => [row.collection]),
    ['INVIERNO', 'VERANO'],
  )
  assert.deepEqual(optionsOf(rows, processesOf), ['BODEGA', 'CORTE', 'TERMINACIÓN'])
  assert.equal(applyFilters(rows, { collection: 'VERANO' }).length, 2)
  assert.equal(applyFilters(rows, { collection: 'VERANO', trademark: 'LEV' }).length, 1)
  assert.equal(applyFilters(rows, { process: 'TERMINACIÓN' }).length, 2)
  assert.equal(applyFilters(rows, { query: 'invierno', trademark: 'BOSS' }).length, 1)
  assert.equal(applyFilters(rows, {}).length, 3)
})

test('las columnas de talla son la unión ordenada por id y las ausentes valen 0', async () => {
  const { sizeColumns, unitsOfSize } = await import('./assistantTransfers.js')
  const a = {
    sizes: [
      { id: 3, name: '08', units: 5 },
      { id: 1, name: '04', units: 2 },
    ],
  }
  const b = {
    sizes: [
      { id: 2, name: '06', units: 7 },
      { id: 3, name: '08', units: 1 },
    ],
  }
  const columns = sizeColumns([a, b])

  assert.deepEqual(
    columns.map((column) => column.name),
    ['04', '06', '08'],
  )
  assert.deepEqual(
    columns.map((column) => unitsOfSize(a, column)),
    [2, 0, 5],
  )
  assert.deepEqual(
    columns.map((column) => unitsOfSize(b, column)),
    [0, 7, 1],
  )
})
