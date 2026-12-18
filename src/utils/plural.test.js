import assert from 'node:assert/strict'
import { test } from 'node:test'
import { plural } from './plural.js'

test('plural usa el singular solo cuando el total es 1', () => {
  assert.equal(plural(1, 'usuario', 'usuarios'), 'usuario')
  assert.equal(plural('1', 'usuario', 'usuarios'), 'usuario')
  assert.equal(plural(0, 'usuario', 'usuarios'), 'usuarios')
  assert.equal(plural(2, 'usuario', 'usuarios'), 'usuarios')
})
