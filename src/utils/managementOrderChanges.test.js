import assert from 'node:assert/strict'
import { test } from 'node:test'
import { buildOrderPayload } from './managementOrderChanges.js'

const SUPPLY = 'App\\Models\\Supply'
const PRODUCT = 'App\\Models\\Product'
const PROCESS = 'App\\Models\\Process'

const original = () => ({
  id: 10,
  status: 'Aprobado',
  priority: 3,
  production_place: 'BLESS',
  supplier_id: null,
  settings: {},
  color: [{ id: 5 }],
  production_order_details: [
    { id: 1, model_type: SUPPLY, model_id: 20, destination: null },
    {
      id: 2,
      model_type: PRODUCT,
      model_id: 30,
      destination: 'NACIONAL',
      production_order_detail_quantities: [
        { id: 100, size_id: 1, quantity: 12 },
        { id: 101, size_id: 2, quantity: 8 },
      ],
    },
    {
      id: 3,
      model_type: PROCESS,
      model_id: 40,
      destination: null,
      settings: { date: '2037-06-20' },
    },
  ],
})

const curveRow = (quantities, extra = {}) => ({
  id: 2,
  destination: 'NACIONAL',
  reference_id: 30,
  quantities,
  ...extra,
})

test('no manda nada si el lote no cambió', () => {
  assert.equal(buildOrderPayload(original(), original()), null)
})

test('sin la curva manda los demás cambios del lote que entrega en una reasignación', () => {
  const curve = [
    curveRow([
      { id: 100, size_id: 1, quantity: 2 },
      { id: 101, size_id: 2, quantity: 8 },
    ]),
  ]

  assert.equal(buildOrderPayload({ ...original(), curve }, original(), { curve: false }), null)
  assert.deepEqual(
    buildOrderPayload(
      {
        ...original(),
        curve,
        priority: 5,
        color_id: 6,
        programation: { 40: { id: 3, model_id: 40, date: '2037-06-25' } },
      },
      original(),
      { curve: false },
    ),
    {
      priority: 5,
      color_id: 6,
      production_order_details: [
        {
          id: 3,
          destination: null,
          model_id: 40,
          model_type: PROCESS,
          settings: { date: '2037-06-25' },
        },
      ],
    },
  )
})

test('manda solo el campo de cabecera que cambió', () => {
  assert.deepEqual(buildOrderPayload({ ...original(), priority: 5 }, original()), { priority: 5 })
  assert.deepEqual(buildOrderPayload({ ...original(), status: 'Cancelado' }, original()), {
    status: 'Cancelado',
  })
})

test('de settings manda solo la prioridad y solo si cambió, sin las líneas del trazo', () => {
  const lines = { 0: { large: '4.64', quantity: '8' }, 1: { large: '3.47', quantity: '21' } }
  const saved = { ...original(), settings: { ...lines, priority_checks: { sale: true } } }

  assert.equal(buildOrderPayload({ ...saved }, saved), null)
  assert.equal(buildOrderPayload({ ...saved, settings: { ...lines } }, saved), null)
  assert.deepEqual(
    buildOrderPayload(
      { ...saved, settings: { ...lines, priority_checks: { sale: false, urgent: true } } },
      saved,
    ),
    { settings: { priority_checks: { sale: false, urgent: true } } },
  )
  assert.deepEqual(
    buildOrderPayload({ ...original(), settings: { priority_checks: { sale: true } } }, original()),
    { settings: { priority_checks: { sale: true } } },
  )
})

test('el color sale de color_id o de la relación y solo si cambió', () => {
  assert.equal(buildOrderPayload({ ...original(), color_id: 5 }, original()), null)
  assert.deepEqual(buildOrderPayload({ ...original(), color_id: 6 }, original()), { color_id: 6 })
})

test('al pasar a BLESS manda el lugar y el proveedor vacío', () => {
  const saved = { ...original(), production_place: 'SATELITE', supplier_id: 9 }

  assert.deepEqual(
    buildOrderPayload({ ...saved, production_place: 'BLESS', supplier_id: null }, saved),
    { production_place: 'BLESS', supplier_id: null },
  )
})

test('manda solo las tallas modificadas de un destino, con el id de su detalle', () => {
  const draft = {
    ...original(),
    curve: [
      curveRow([
        { id: 100, size_id: 1, quantity: 15 },
        { id: 101, size_id: 2, quantity: 8 },
      ]),
    ],
  }

  assert.deepEqual(buildOrderPayload(draft, original()), {
    production_order_details: [
      {
        id: 2,
        destination: 'NACIONAL',
        model_id: 30,
        model_type: PRODUCT,
        sizes: [{ id: 100, size_id: 1, quantity: 15 }],
      },
    ],
  })
})

test('una curva igual a la guardada no se manda, aunque la fila llegue sin id', () => {
  const draft = {
    ...original(),
    curve: [
      curveRow(
        [
          { id: null, size_id: 1, quantity: 12 },
          { id: null, size_id: 2, quantity: 8 },
        ],
        { id: null },
      ),
    ],
  }

  assert.equal(buildOrderPayload(draft, original()), null)
})

test('un destino guardado que llega sin id se manda con el id de su detalle', () => {
  const draft = {
    ...original(),
    curve: [curveRow([{ id: null, size_id: 1, quantity: 20 }], { id: null })],
  }

  assert.equal(buildOrderPayload(draft, original()).production_order_details[0].id, 2)
})

test('una talla que se deja en cero se manda con cero', () => {
  const draft = { ...original(), curve: [curveRow([{ id: 101, size_id: 2, quantity: 0 }])] }

  assert.deepEqual(buildOrderPayload(draft, original()).production_order_details[0].sizes, [
    { id: 101, size_id: 2, quantity: 0 },
  ])
})

test('un destino nuevo manda todas sus tallas con unidades', () => {
  const draft = {
    ...original(),
    curve: [
      {
        id: null,
        destination: 'MEDELLIN',
        reference_id: 30,
        quantities: [
          { id: null, size_id: 1, quantity: 4 },
          { id: null, size_id: 2, quantity: 0 },
        ],
      },
    ],
  }

  assert.deepEqual(buildOrderPayload(draft, original()).production_order_details, [
    {
      id: null,
      destination: 'MEDELLIN',
      model_id: 30,
      model_type: PRODUCT,
      sizes: [{ id: null, size_id: 1, quantity: 4 }],
    },
  ])
})

test('manda la tela solo si cambió su insumo', () => {
  const same = {
    ...original(),
    production_order_details: [{ id: 1, model_type: SUPPLY, model_id: 20, destination: null }],
  }
  const other = {
    ...original(),
    production_order_details: [{ id: 1, model_type: SUPPLY, model_id: 21, destination: null }],
  }

  assert.equal(buildOrderPayload(same, original()), null)
  assert.deepEqual(buildOrderPayload(other, original()).production_order_details, [
    { id: 1, destination: null, model_id: 21, model_type: SUPPLY },
  ])
})

test('manda las fechas de proceso cambiadas o quitadas y no las iguales', () => {
  const programation = (date) => ({ 40: { id: 3, model_id: 40, date } })

  assert.equal(
    buildOrderPayload({ ...original(), programation: programation('2037-06-20') }, original()),
    null,
  )

  assert.deepEqual(
    buildOrderPayload({ ...original(), programation: programation('2037-06-22') }, original())
      .production_order_details,
    [
      {
        id: 3,
        destination: null,
        model_id: 40,
        model_type: PROCESS,
        settings: { date: '2037-06-22' },
      },
    ],
  )

  assert.deepEqual(
    buildOrderPayload({ ...original(), programation: programation('') }, original())
      .production_order_details[0].settings,
    { date: null },
  )
})

test('junta lo que cambió en varios lugares en un solo envío', () => {
  const draft = {
    ...original(),
    priority: 4,
    curve: [curveRow([{ id: 100, size_id: 1, quantity: 1 }])],
    programation: { 40: { id: 3, model_id: 40, date: '2037-06-25' } },
  }
  const payload = buildOrderPayload(draft, original())

  assert.equal(payload.priority, 4)
  assert.equal(payload.production_order_details.length, 2)
})
