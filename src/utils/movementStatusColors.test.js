import assert from 'node:assert/strict'
import { test } from 'node:test'
import { MOVEMENT_STATUS_COLORS } from './movementStatusColors.js'

test('cada estado de un movimiento tiene su propio color, fondo y borde', () => {
  for (const field of ['color', 'background', 'border']) {
    const values = Object.values(MOVEMENT_STATUS_COLORS).map((status) => status[field])

    assert.equal(new Set(values).size, values.length, `dos estados comparten el ${field}`)
  }
})

test('Pendiente es amarillo y Cancelado es naranja en el fondo, el borde y el color', () => {
  assert.match(MOVEMENT_STATUS_COLORS.Pendiente.background, /amber/)
  assert.match(MOVEMENT_STATUS_COLORS.Pendiente.border, /amber/)
  assert.match(MOVEMENT_STATUS_COLORS.Cancelado.background, /orange/)
  assert.match(MOVEMENT_STATUS_COLORS.Cancelado.border, /orange/)
  assert.notEqual(MOVEMENT_STATUS_COLORS.Pendiente.color, MOVEMENT_STATUS_COLORS.Cancelado.color)
})

test('los tokens de fondo y borde de cada estado existen en style.scss, en claro y en oscuro', async () => {
  const { readFile } = await import('node:fs/promises')
  const css = await readFile(new URL('../scss/style.scss', import.meta.url), 'utf8')

  for (const status of Object.values(MOVEMENT_STATUS_COLORS)) {
    for (const value of [status.background, status.border]) {
      const token = value.match(/var\((--[\w-]+)\)/)[1]
      const declared = css.split(`${token}:`).length - 1

      assert.ok(declared >= 2, `${token} debe estar declarado en el tema claro y en el oscuro`)
    }
  }
})
