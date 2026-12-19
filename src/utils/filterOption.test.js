import assert from 'node:assert/strict'
import { test } from 'node:test'
import { customFilterOption, normalizeText } from './filterOption.js'

test('el filtro ignora tildes y mayúsculas en el texto y en las opciones', () => {
  assert.equal(normalizeText('CÚCUTA Ñandú'), 'cucuta nandu')
  assert.equal(customFilterOption({ label: 'CÚCUTA' }, 'cucut'), true)
  assert.equal(customFilterOption({ label: 'CÚCUTA' }, 'cúcuta'), true)
  assert.equal(customFilterOption({ label: 'SAN JOSÉ DE CÚCUTA' }, 'san jose'), true)
  assert.equal(customFilterOption({ label: 'SAN JOSÉ DE CÚCUTA' }, 'san cucuta'), true)
  assert.equal(customFilterOption({ label: 'CUCUTILLA' }, 'cúcuta'), false)
})
