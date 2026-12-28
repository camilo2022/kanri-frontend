import assert from 'node:assert/strict'
import { test } from 'node:test'
import { productionOrderChanges } from './productionOrderChanges.js'

const PRODUCT = 'App\\Models\\Product'
const SUPPLY = 'App\\Models\\Supply'
const PIECE = 'App\\Models\\Piece'

const saved = () => ({
  cut: 'A',
  observation: 'CORTAR DOBLE',
  status: 'Pendiente',
  production_place: 'BLESS',
  supplier_id: null,
  efficiency: 85,
  width: '1.60',
  pocket_fabric: 0,
  settings: [
    { large: '4.66', quantity: '8' },
    { large: '3.41', quantity: '20' },
  ],
  fabric: { model: { id: 5 } },
  color: [{ id: 3 }],
  pieces: [
    { model_id: 7, settings: { quantity: 2 } },
    { model_id: 8, settings: { quantity: 1 } },
  ],
  rolls: [{ model_id: 9, settings: { quantity: 40 } }],
  production_order_details: [
    {
      model_type: SUPPLY,
      model_id: 5,
      destination: null,
      production_order_detail_quantities: [
        { size_id: 1, quantity: 10 },
        { size_id: 2, quantity: 20 },
      ],
    },
    {
      model_type: PRODUCT,
      model_id: 100,
      destination: 'NACIONAL',
      production_order_detail_quantities: [
        { size_id: 1, quantity: 12 },
        { size_id: 2, quantity: 8 },
      ],
    },
    {
      model_type: PRODUCT,
      model_id: 100,
      destination: 'STARA',
      production_order_detail_quantities: [{ size_id: 1, quantity: 3 }],
    },
  ],
})

const form = () => ({
  cut: 'A',
  observation: 'CORTAR DOBLE',
  status: 'Pendiente',
  production_place: 'BLESS',
  supplier_id: null,
  efficiency: '85',
  width: 1.6,
  pocket_fabric: false,
  fabric_id: 5,
  color_id: 3,
})

const state = () => ({
  rows: [
    {
      id: 1,
      sizes: {
        2: { id: 11, size_id: 2, quantity: '20' },
        1: { id: 10, size_id: 1, quantity: 10 },
      },
    },
  ],
  data: [
    {
      location: 'NACIONAL',
      product_id: 100,
      sizes: { 1: { id: 21, size_id: 1, quantity: '12' }, 2: { id: 22, size_id: 2, quantity: 8 } },
    },
    { location: 'MEDELLIN', product_id: null, sizes: { 1: { size_id: 1, quantity: 0 } } },
    {
      location: 'STARA',
      product_id: 100,
      sizes: { 1: { id: 23, size_id: 1, quantity: 3 }, 2: { id: null, size_id: 2, quantity: 0 } },
    },
  ],
  piecesAux: { 4: { piece: 7, quantity: '2' }, 5: { piece: 8, quantity: 1 } },
  rollsAux: { 9: { id: 9, utilized: 40 } },
})

const lines = () => [
  { large: 3.41, quantity: 20 },
  { large: '4.66', quantity: '8' },
]

const changes = ({ formData = {}, edit } = {}) => {
  const current = state()
  edit?.(current)

  return productionOrderChanges({
    formData: { ...form(), ...formData },
    production_order: saved(),
    settings: lines(),
    state: current,
    hasReassignment: false,
    hasStrokesFile: false,
  })
}

test('lo que muestra la pantalla es lo guardado aunque cambien el orden y el tipo de los números', () => {
  assert.equal(changes().isEmpty, true)
})

test('cambiar solo la observación no manda detalles ni líneas', () => {
  const result = changes({ formData: { observation: 'CORTAR TRIPLE' } })

  assert.deepEqual(result.changes, { observation: 'CORTAR TRIPLE' })
  assert.deepEqual(result.details, [])
  assert.deepEqual(result.removed, [])
  assert.equal(result.settingsChanged, false)
})

test('cambiar un destino manda solo ese destino', () => {
  const result = changes({ edit: (current) => (current.data[0].sizes[1].quantity = 15) })

  assert.equal(result.details.length, 1)
  assert.equal(result.details[0].destination, 'NACIONAL')
  assert.equal(result.details[0].model_type, PRODUCT)
  assert.deepEqual(
    result.details[0].sizes.map((size) => size.quantity),
    [15, 8],
  )
  assert.deepEqual(result.removed, [])
})

test('agregar un destino nuevo manda solo ese destino', () => {
  const result = changes({
    edit: (current) => {
      current.data[1].product_id = 100
      current.data[1].sizes[1].quantity = 4
    },
  })

  assert.deepEqual(
    result.details.map((detail) => detail.destination),
    ['MEDELLIN'],
  )
})

test('dejar un destino en cero lo manda en removed_details', () => {
  const result = changes({ edit: (current) => (current.data[2].sizes[1].quantity = 0) })

  assert.deepEqual(result.details, [])
  assert.deepEqual(result.removed, [{ model_type: PRODUCT, model_id: 100, destination: 'STARA' }])
})

test('cambiar la cantidad de una pieza manda solo esa pieza', () => {
  const result = changes({ edit: (current) => (current.piecesAux[4].quantity = 3) })

  assert.deepEqual(result.details, [
    { model_id: 7, model_type: PIECE, destination: null, settings: { quantity: 3 } },
  ])
  assert.deepEqual(result.removed, [])
})

test('quitar una pieza o un rollo los manda en removed_details', () => {
  const result = changes({
    edit: (current) => {
      delete current.piecesAux[5]
      delete current.rollsAux[9]
    },
  })

  assert.deepEqual(result.details, [])
  assert.deepEqual(result.removed, [
    { model_type: PIECE, model_id: 8 },
    { model_type: SUPPLY, model_id: 9 },
  ])
})

test('un rollo nuevo sin metros se manda en cero', () => {
  const result = changes({ edit: (current) => (current.rollsAux[12] = { id: 12, utilized: 0 }) })

  assert.deepEqual(result.details, [
    { model_id: 12, model_type: SUPPLY, destination: null, settings: { quantity: 0 } },
  ])
  assert.deepEqual(result.removed, [])
})

test('dejar en cero un rollo o una pieza guardados los manda en cero, no los quita', () => {
  const result = changes({
    edit: (current) => {
      current.piecesAux[5].quantity = ''
      current.rollsAux[9].utilized = 0
    },
  })

  assert.deepEqual(result.details, [
    { model_id: 8, model_type: PIECE, destination: null, settings: { quantity: 0 } },
    { model_id: 9, model_type: SUPPLY, destination: null, settings: { quantity: 0 } },
  ])
  assert.deepEqual(result.removed, [])
})

test('cambiar una cantidad de la tela manda la tela completa', () => {
  const result = changes({ edit: (current) => (current.rows[0].sizes[1].quantity = 11) })

  assert.equal(result.details.length, 1)
  assert.equal(result.details[0].model_type, SUPPLY)
  assert.equal(result.details[0].rows.length, 1)
  assert.equal(result.details[0].rows[0].sizes.length, 2)
})

test('cambiar la tela manda su detalle aunque las cantidades sean las mismas', () => {
  const result = changes({ formData: { fabric_id: 6 } })

  assert.deepEqual(result.changes, { fabric_id: 6 })
  assert.equal(result.details.length, 1)
  assert.equal(result.details[0].model_id, 6)
})

test('cambiar y devolver un valor deja la orden sin cambios', () => {
  const current = state()
  current.data[0].sizes[1].quantity = 99
  current.piecesAux[4].quantity = 9
  current.data[0].sizes[1].quantity = '12'
  current.piecesAux[4].quantity = 2

  assert.equal(changes({ edit: (copy) => Object.assign(copy, current) }).isEmpty, true)
  assert.equal(changes({ formData: { efficiency: 90 } }).isEmpty, false)
  assert.equal(changes({ formData: { efficiency: 85 } }).isEmpty, true)
})

test('una combinación manda un escalar, un cambio y un quitar', () => {
  const result = changes({
    formData: { efficiency: 90 },
    edit: (current) => {
      current.piecesAux[4].quantity = 5
      delete current.rollsAux[9]
    },
  })

  assert.deepEqual(result.changes, { efficiency: 90 })
  assert.equal(result.details.length, 1)
  assert.deepEqual(result.removed, [{ model_type: SUPPLY, model_id: 9 }])
})

test('las líneas del trazo se comparan sin importar el orden', () => {
  const result = productionOrderChanges({
    formData: form(),
    production_order: saved(),
    settings: [{ large: 4.66, quantity: 8 }],
    state: state(),
    hasReassignment: false,
    hasStrokesFile: false,
  })

  assert.equal(result.settingsChanged, true)
})
