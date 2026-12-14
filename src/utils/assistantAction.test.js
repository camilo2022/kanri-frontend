import assert from 'node:assert/strict'
import { test } from 'node:test'
import { acceptedOf, canConfirm, confirmBody, fieldErrors, sizeInvalid } from './assistantAction.js'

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
