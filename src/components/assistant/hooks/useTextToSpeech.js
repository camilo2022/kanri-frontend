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

const speak = (id, text) => {
  if (!synth) return
  synth.cancel()
  const utterance = new SpeechSynthesisUtterance(text)
  utterance.lang = SPEECH_LANG
  utterance.rate = 1
  utterance.pitch = 1
  const voice = pickVoice()
  if (voice) {
    utterance.voice = voice
    utterance.lang = voice.lang
  }
  const finish = () => {
    if (speakingId === id) setSpeaking(null)
  }
  utterance.onend = finish
  utterance.onerror = finish
  setSpeaking(id)
  synth.speak(utterance)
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
