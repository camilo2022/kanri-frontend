import assert from 'node:assert/strict'
import { test } from 'node:test'
import {
  acceptedOf,
  canConfirm,
  canEditQuantities,
  confirmBody,
  fieldErrors,
  showsCurve,
  sizeInvalid,
  summaryOf,
  doneTone,
  needsReason,
  reasonLabel,
  sizeTotals,
  doneDetail,
  doneTitle,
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

test('los totales de la tablita suman lo enviado y lo aceptado', () => {
  const action = {
    sizes: [
      { size_id: 1, sent: 10 },
      { size_id: 2, sent: 20 },
      { size_id: 3, sent: 5 },
    ],
  }

  assert.deepEqual(sizeTotals(action, { 1: '10', 2: '20', 3: '5' }), { sent: 35, accepted: 35 })
  assert.deepEqual(sizeTotals(action, { 1: '7', 2: '', 3: '5' }), { sent: 35, accepted: 12 })
})

test('la tarjeta resuelta es verde si se aprobó, roja si se rechazó y naranja si se canceló', () => {
  assert.equal(doneTone({ status: 'confirmed', kind: 'approve' }), 'ok')
  assert.equal(doneTone({ status: 'confirmed', kind: 'decline' }), 'rejected')
  assert.equal(doneTone({ status: 'confirmed', kind: 'lot_approve' }), 'ok')
  assert.equal(doneTitle({ kind: 'lot_approve', title: 'Aprobar lote' }), 'Lote aprobado')
  assert.equal(doneTone({ status: 'confirmed', kind: 'lot_schedule' }), 'updated')
  assert.equal(doneTone({ status: 'confirmed', kind: 'lot_unschedule' }), 'deactivated')
  assert.equal(doneTitle({ kind: 'lot_schedule', title: 'Programar lote' }), 'Lote programado')
  assert.equal(doneTitle({ kind: 'lot_unschedule', title: 'Quitar fecha' }), 'Fecha quitada')
  assert.equal(doneTone({ status: 'cancelled', kind: 'approve' }), 'cancelled')
  assert.equal(doneTone({ status: 'confirmed', kind: 'cancel' }), 'cancelled')
  assert.equal(doneTone({ status: 'confirmed', kind: 'send' }), 'sent')
  assert.equal(doneTone({ status: 'confirmed', kind: 'create' }), 'created')
  assert.equal(doneTone({ status: 'confirmed', kind: 'update' }), 'updated')
  assert.equal(doneTone({ status: 'confirmed', kind: 'deactivate' }), 'deactivated')
  assert.equal(doneTone({ status: 'cancelled', kind: 'deactivate' }), 'cancelled')
  assert.equal(doneTone({ status: 'expired', kind: 'approve' }), 'off')
  assert.equal(doneTone({ status: 'error', kind: 'decline' }), 'error')
})

test('la tarjeta hecha dice «Traslado aprobado», no «Aprobar traslado»', () => {
  assert.equal(doneTitle({ kind: 'approve', title: 'Aprobar traslado' }), 'Traslado aprobado')
  assert.equal(doneTitle({ kind: 'decline', title: 'Rechazar traslado' }), 'Traslado rechazado')
  assert.equal(doneTitle({ kind: 'send', title: 'Enviar traslado' }), 'Traslado realizado')
  assert.equal(doneTitle({ kind: 'otra', title: 'Otra' }), 'Otra')
})

test('debajo del título va la referencia, de proceso a proceso y las unidades', () => {
  const action = { reference: 'BL764141-A', from: 'CORTE', to: 'ALISTAMIENTO', units: 35 }

  assert.equal(doneDetail(action), 'BL764141-A · CORTE → ALISTAMIENTO · 35 unidades')
  assert.equal(doneDetail({ ...action, units: 1 }), 'BL764141-A · CORTE → ALISTAMIENTO · 1 unidad')
  assert.equal(doneDetail({ reference: 'BL1-A', units: 8 }), 'BL1-A · 8 unidades')
  assert.equal(doneDetail({ reference: 'BL1-A' }), 'BL1-A')
  assert.equal(
    doneDetail({ ...action, target: 'ZA462047-A · NACIONAL' }),
    'BL764141-A → ZA462047-A · NACIONAL · CORTE → ALISTAMIENTO · 35 unidades',
  )
})

test('cancelar un traslado exige el motivo, igual que rechazarlo', () => {
  const card = { status: 'pending', kind: 'cancel', editable: ['observation'], sizes: [] }

  assert.equal(needsReason(card), true)
  assert.equal(needsReason({ kind: 'approve' }), false)
  assert.equal(canConfirm(card, {}, '  '), false)
  assert.equal(canConfirm(card, {}, 'ME EQUIVOQUE DE LOTE'), true)
  assert.equal(reasonLabel(card), 'Motivo de la cancelación (obligatorio)')
  assert.equal(reasonLabel({ kind: 'decline' }), 'Motivo del rechazo (obligatorio)')
  assert.equal(reasonLabel({ kind: 'approve' }), 'Observación (opcional)')
  assert.equal(doneTitle({ kind: 'cancel', title: 'Cancelar traslado' }), 'Traslado cancelado')
})

test('un turno hecho dice qué pasó, con el proceso, el día y el horario', () => {
  const shift = {
    kind: 'deactivate',
    reference: 'CORTE · jueves 18 de diciembre',
    detail: '08:00 a 17:00',
  }

  assert.equal(doneTitle({ ...shift, kind: 'create' }), 'Turno creado')
  assert.equal(doneTitle({ ...shift, kind: 'update' }), 'Turno ajustado')
  assert.equal(doneTitle(shift), 'Turno desactivado')
  assert.equal(doneDetail(shift), 'CORTE · jueves 18 de diciembre · 08:00 a 17:00')
  assert.equal(canConfirm({ ...shift, status: 'pending', editable: [] }, {}, ''), true)
})
