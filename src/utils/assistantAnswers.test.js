import assert from 'node:assert/strict'
import { test } from 'node:test'
import { freeTextOf, hasAnswers, isHidden, pairAnswers, pickedOf } from './assistantAnswers.js'

const card = (id) => ({
  id,
  role: 'assistant',
  type: 'questions',
  clarification: true,
  state: 'active',
})
const reply = (id, answers) => ({
  id,
  role: 'user',
  type: 'text',
  text: 'Respondo tus preguntas:',
  clarificationAnswers: answers,
})

test('la tarjeta queda respondida con la opción elegida y la burbuja se oculta', () => {
  const list = pairAnswers([
    { id: 'u1', role: 'user', type: 'text', text: 'Lotes de un proceso' },
    card('c1'),
    reply('u2', [{ question: 0, options: [1], text: null }]),
  ])

  assert.equal(list[1].state, 'answered')
  assert.deepEqual(pickedOf(list[1].answers, 0), [1])
  assert.equal(isHidden(list[2]), true)
  assert.equal(isHidden(list[0]), false)
})

test('con texto libre ninguna opción va elegida y el texto se conserva', () => {
  const [, answered] = pairAnswers([
    { id: 'u1', role: 'user', type: 'text', text: 'Hola' },
    card('c1'),
    reply('u2', [{ question: 0, options: [], text: 'lo de ayer' }]),
  ])

  assert.deepEqual(pickedOf(answered.answers, 0), [])
  assert.equal(freeTextOf(answered.answers, 0), 'lo de ayer')
})

test('con varias preguntas cada una trae su propia respuesta', () => {
  const [answered] = pairAnswers([
    card('c1'),
    reply('u2', [
      { question: 0, options: [2], text: null },
      { question: 1, options: [0, 3], text: null },
      { question: 2, options: [], text: 'confección' },
    ]),
  ])

  assert.deepEqual(pickedOf(answered.answers, 0), [2])
  assert.deepEqual(pickedOf(answered.answers, 1), [0, 3])
  assert.equal(freeTextOf(answered.answers, 2), 'confección')
  assert.deepEqual(pickedOf(answered.answers, 9), [])
  assert.equal(freeTextOf(answered.answers, 0), null)
})

test('un mensaje viejo sin respuestas se ve como antes: burbuja visible y tarjeta sin tocar', () => {
  const list = pairAnswers([
    card('c1'),
    {
      id: 'u2',
      role: 'user',
      type: 'text',
      text: 'Respondo tus preguntas:\n- ¿Qué quieres ver? Programación',
    },
  ])

  assert.equal(isHidden(list[1]), false)
  assert.equal(list[0].state, 'active')
  assert.equal(list[0].answers, undefined)
})

test('una respuesta vacía o nula no oculta nada', () => {
  assert.equal(hasAnswers({ clarificationAnswers: null }), false)
  assert.equal(hasAnswers({ clarificationAnswers: [] }), false)
  assert.equal(hasAnswers({}), false)
  assert.equal(isHidden({ role: 'user', clarificationAnswers: [] }), false)
})

test('solo se oculta el mensaje con respuestas, no el siguiente mensaje normal', () => {
  const list = pairAnswers([
    card('c1'),
    reply('u2', [{ question: 0, options: [0], text: null }]),
    { id: 'a2', role: 'assistant', type: 'text', text: 'Listo' },
    { id: 'u3', role: 'user', type: 'text', text: 'Gracias' },
  ])

  assert.deepEqual(list.map(isHidden), [false, true, false, false])
})

test('una tarjeta que no es de aclaración no se marca con respuestas', () => {
  const flow = { id: 'q-1', role: 'assistant', type: 'questions', state: 'active' }
  const [result] = pairAnswers([flow, reply('u2', [{ question: 0, options: [0], text: null }])])

  assert.equal(result.state, 'active')
})
