import assert from 'node:assert/strict'
import { test } from 'node:test'
import {
  PANEL_AFTER,
  actionsOf,
  bulkQuestion,
  bulkTitle,
  isLotAction,
  pendingActions,
  replaceAction,
  rowState,
  runSummary,
  usesPanel,
} from './assistantAction.js'

const card = (ticket, status = 'pending', kind = 'lot_schedule') => ({ ticket, status, kind })

test('las tarjetas de un mensaje salen de la lista o, si no hay, de la tarjeta única', () => {
  assert.deepEqual(actionsOf({ actions: [card('a'), card('b')], action: card('a') }).length, 2)
  assert.deepEqual(actionsOf({ actions: [], action: card('a') }), [card('a')])
  assert.deepEqual(actionsOf({ action: card('a') }), [card('a')])
  assert.deepEqual(actionsOf({}), [])
})

test('con más de 5 tarjetas se usa el panel y con 5 o menos, tarjetas normales', () => {
  const some = (n) => Array.from({ length: n }, (_, index) => card(String(index)))

  assert.equal(PANEL_AFTER, 5)
  assert.equal(usesPanel(some(1)), false)
  assert.equal(usesPanel(some(5)), false)
  assert.equal(usesPanel(some(6)), true)
  assert.equal(usesPanel(some(60)), true)
})

test('solo las acciones de lotes usan el panel', () => {
  assert.equal(isLotAction(card('a', 'pending', 'lot_approve')), true)
  assert.equal(isLotAction(card('a', 'pending', 'lot_unschedule')), true)
  assert.equal(isLotAction(card('a', 'pending', 'send')), false)
})

test('una tarjeta resuelta reemplaza a la suya por el ticket y las demás no cambian', () => {
  const actions = [card('a'), card('b'), card('c')]
  const next = replaceAction(actions, { ...card('b'), status: 'confirmed' })

  assert.deepEqual(
    next.map((item) => item.status),
    ['pending', 'confirmed', 'pending'],
  )
  assert.equal(next[0], actions[0])
  assert.equal(next[2], actions[2])
})

test('las pendientes son las que faltan por confirmar', () => {
  const actions = [card('a'), card('b', 'confirmed'), card('c', 'expired'), card('d', 'error')]

  assert.deepEqual(
    pendingActions(actions).map((item) => item.ticket),
    ['a'],
  )
})

test('cada estado de una fila dice lo suyo y una vencida pide volver a pedirla', () => {
  assert.equal(rowState(card('a', 'pending')), 'Pendiente')
  assert.equal(rowState(card('a', 'confirmed')), 'Confirmada')
  assert.equal(rowState(card('a', 'cancelled')), 'Cancelada')
  assert.equal(rowState(card('a', 'expired')), 'Vencida, pídela de nuevo')
  assert.equal(rowState(card('a', 'error')), 'Error')
})

test('la pregunta de confirmar todas nombra la acción y la cantidad', () => {
  assert.equal(bulkQuestion('lot_schedule', 12), '¿Programar 12 lotes?')
  assert.equal(bulkQuestion('lot_schedule', 1), '¿Programar 1 lote?')
  assert.equal(bulkQuestion('lot_unschedule', 3), '¿Quitar la fecha a 3 lotes?')
  assert.equal(bulkQuestion('lot_approve', 8), '¿Aprobar 8 lotes?')
  assert.equal(bulkTitle('lot_approve'), 'Lotes por aprobar')
  assert.equal(bulkTitle('lot_unschedule'), 'Fechas por quitar')
  assert.equal(bulkTitle('lot_schedule'), 'Lotes por programar')
})

test('el resumen cuenta lo hecho y da el motivo de cada fila que falló, sin frenar a las demás', () => {
  const rows = [
    { reference: 'A', status: 'confirmed' },
    { reference: 'B', status: 'error', result: 'La fecha ya pasó: programa para hoy o después.' },
    { reference: 'C', status: 'confirmed' },
    { reference: 'D', status: 'expired' },
  ]

  assert.deepEqual(runSummary(rows), {
    done: 2,
    failed: [
      { reference: 'B', reason: 'La fecha ya pasó: programa para hoy o después.' },
      { reference: 'D', reason: 'Vencida, pídela de nuevo' },
    ],
  })
})
