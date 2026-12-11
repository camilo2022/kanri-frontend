import { useCallback, useSyncExternalStore } from 'react'
import { SPEECH_LANG } from '../assistant.config'

const synth = typeof window !== 'undefined' ? window.speechSynthesis : null

let speakingId = null
const listeners = new Set()

const setSpeaking = (id) => {
  speakingId = id
  listeners.forEach((listener) => listener())
}

const subscribe = (listener) => {
  listeners.add(listener)
  return () => listeners.delete(listener)
}

const getSnapshot = () => speakingId

const LANG_BONUS = { 'es-co': 24, 'es-mx': 20, 'es-us': 18, 'es-419': 16, 'es-ar': 12, 'es-es': 8 }

const scoreVoice = (voice) => {
  const lang = (voice.lang || '').toLowerCase().replace('_', '-')
  if (!lang.startsWith('es')) return -1
  let score = LANG_BONUS[lang] ?? 4
  if (/natural|neural/i.test(voice.name)) score += 100
  if (/google/i.test(voice.name)) score += 70
  if (/online/i.test(voice.name)) score += 40
  if (voice.localService) score -= 10
  return score
}

const pickVoice = () => {
  const ranked = synth
    .getVoices()
    .map((voice) => ({ voice, score: scoreVoice(voice) }))
    .filter((item) => item.score >= 0)
    .sort((a, b) => b.score - a.score)
  return ranked[0]?.voice
}

if (synth) synth.getVoices()

const stop = () => {
  if (!synth) return
  synth.cancel()
  setSpeaking(null)
}

const MAX_CHUNK = 180
const MIN_CHUNK = 40
const LETTER = 'A-Za-zÁÉÍÓÚÑáéíóúñ'

const prepare = (text) =>
  text
    .replace(/[*_`#>]/g, '')
    .replace(/\d{1,3}(\.\d{3})+(?!\d)/g, (match) => match.replace(/\./g, ''))
    .replace(new RegExp(`([${LETTER}])(\\d)`, 'g'), '$1 $2')
    .replace(new RegExp(`(\\d)([${LETTER}])`, 'g'), '$1 $2')
    .replace(/^\s*[-•]\s+/gm, '')
    .replace(/([.!?:;])\s*\n+\s*/g, '$1 ')
    .replace(/\s*\n+\s*/g, '. ')
    .replace(/\s+/g, ' ')
    .trim()

const toChunks = (text) => {
  const sentences = text.match(/[^.!?;:]+[.!?;:]*/g) ?? []
  const chunks = []

  sentences.forEach((sentence) => {
    const clean = sentence.trim()
    if (!clean) return
    const last = chunks[chunks.length - 1]

    if (
      last &&
      (last.length < MIN_CHUNK || clean.length < MIN_CHUNK) &&
      last.length + clean.length < MAX_CHUNK
    ) {
      chunks[chunks.length - 1] = `${last} ${clean}`
      return
    }

    let rest = clean
    while (rest.length > MAX_CHUNK) {
      const comma = rest.lastIndexOf(',', MAX_CHUNK)
      const at = comma > MIN_CHUNK ? comma + 1 : rest.lastIndexOf(' ', MAX_CHUNK)
      chunks.push(rest.slice(0, at).trim())
      rest = rest.slice(at).trim()
    }
    if (rest) chunks.push(rest)
  })

  return chunks
}

const speak = (id, text) => {
  if (!synth) return
  synth.cancel()
  const chunks = toChunks(prepare(text))
  if (!chunks.length) return
  const voice = pickVoice()
  const finish = () => {
    if (speakingId === id) setSpeaking(null)
  }
  setSpeaking(id)
  chunks.forEach((chunk, index) => {
    const utterance = new SpeechSynthesisUtterance(chunk)
    utterance.lang = voice?.lang ?? SPEECH_LANG
    utterance.rate = 1.03
    utterance.pitch = 1
    if (voice) utterance.voice = voice
    utterance.onerror = finish
    if (index === chunks.length - 1) utterance.onend = finish
    synth.speak(utterance)
  })
}

const useTextToSpeech = () => {
  const current = useSyncExternalStore(subscribe, getSnapshot)
  const toggle = useCallback((id, text) => {
    if (speakingId === id) stop()
    else speak(id, text)
  }, [])

  return { supported: !!synth, speakingId: current, toggle, stop }
}

export default useTextToSpeech
