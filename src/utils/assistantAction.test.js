import assert from 'node:assert/strict'
import { test } from 'node:test'
import {
  acceptedOf,
  canConfirm,
  confirmBody,
  fieldErrors,
  showsCurve,
  sizeInvalid,
  summaryOf,
} from './assistantAction.js'

const approve = () => ({
  status: 'pending',
  kind: 'approve',
  editable: ['quantities', 'observation'],
  sizes: [
    { size_id: 1, name: '30', sent: 10, accepted: 10 },
    { size_id: 2, name: '32', sent: 20, accepted: 15 },
  ],
})

const decline = () => ({
  status: 'pending',
  kind: 'decline',
  editable: ['observation'],
  sizes: [{ size_id: 1, name: '30', sent: 10, accepted: null }],
})

test('las cantidades aceptadas parten de lo propuesto o de lo enviado', () => {
  assert.deepEqual(acceptedOf(approve()), { 1: 10, 2: 15 })
  assert.deepEqual(acceptedOf(decline()), { 1: 10 })
})

test('una cantidad aceptada no puede superar lo enviado ni ser negativa o vacía', () => {
  const action = approve()
  assert.equal(sizeInvalid(action.sizes[0], { 1: 11 }), true)
  assert.equal(sizeInvalid(action.sizes[0], { 1: -1 }), true)
  assert.equal(sizeInvalid(action.sizes[0], { 1: '' }), true)
  assert.equal(sizeInvalid(action.sizes[0], { 1: '0' }), false)
  assert.equal(sizeInvalid(action.sizes[0], { 1: 10 }), false)
})

test('aprobar se puede confirmar con las cantidades válidas', () => {
  assert.equal(canConfirm(approve(), { 1: 10, 2: 15 }, ''), true)
  assert.equal(canConfirm(approve(), { 1: 12, 2: 15 }, ''), false)
})

test('rechazar no se puede confirmar sin el motivo', () => {
  assert.equal(canConfirm(decline(), { 1: 10 }, ''), false)
  assert.equal(canConfirm(decline(), { 1: 10 }, '   '), false)
  assert.equal(canConfirm(decline(), { 1: 10 }, 'NO COINCIDE'), true)
})

test('una tarjeta ya resuelta no se puede confirmar', () => {
  assert.equal(canConfirm({ ...approve(), status: 'confirmed' }, { 1: 10, 2: 15 }, ''), false)
})

test('el cuerpo de aprobar lleva todas las tallas y la observación; el de rechazar solo el motivo', () => {
  assert.deepEqual(confirmBody(approve(), { 1: '10', 2: 14 }, ' LLEGARON 14 '), {
    quantities: [
      { size_id: 1, quantity: 10 },
      { size_id: 2, quantity: 14 },
    ],
    observation: 'LLEGARON 14',
  })
  assert.deepEqual(confirmBody(decline(), { 1: 10 }, 'NO COINCIDE'), { observation: 'NO COINCIDE' })
})

test('los errores del servidor se separan por campo', () => {
  assert.deepEqual(fieldErrors({ observation: ['Escribe el motivo del rechazo.'] }), {
    observation: ['Escribe el motivo del rechazo.'],
    quantities: [],
    general: [],
  })
  assert.deepEqual(fieldErrors({ ticket: ['La tarjeta no existe o no es tuya.'] }).general, [
    'La tarjeta no existe o no es tuya.',
  ])
})

test('sin la curva editable se puede confirmar y el cuerpo no manda cantidades', () => {
  const compact = { ...approve(), show_curve: false, editable: ['observation'] }
  assert.equal(showsCurve(compact), false)
  assert.equal(canConfirm(compact, { 1: 999, 2: 999 }, ''), true)
  assert.deepEqual(confirmBody(compact, { 1: 1, 2: 1 }, 'LLEGO TODO'), {
    observation: 'LLEGO TODO',
  })
})

test('una tarjeta vieja sin show_curve se muestra con la curva como antes', () => {
  assert.equal(showsCurve(approve()), true)
})

test('el resumen dice el total aceptado, cada talla que cambia o que todas van completas', () => {
  assert.deepEqual(summaryOf(approve(), { 1: 10, 2: 20 }), ['Todas las tallas completas (30)'])
  assert.deepEqual(summaryOf(approve(), { 1: 10, 2: 15 }), [
    'Aceptas 25 de 30',
    'Talla 32: 15 de 20',
  ])
  assert.deepEqual(summaryOf(approve(), { 1: '4', 2: 15 }), [
    'Aceptas 19 de 30',
    'Talla 30: 4 de 10',
    'Talla 32: 15 de 20',
  ])
})
