import { useCallback, useEffect, useRef, useState } from 'react'
import { SILENCE_MS, SPEECH_LANG } from '../assistant.config'

const Recognition =
  typeof window !== 'undefined' ? window.SpeechRecognition || window.webkitSpeechRecognition : null

const denied = ['not-allowed', 'service-not-allowed']

const useSpeechToText = () => {
  const [listening, setListening] = useState(false)
  const [interim, setInterim] = useState('')
  const [final, setFinal] = useState('')
  const [error, setError] = useState(null)
  const recognition = useRef(null)
  const timer = useRef(null)
  const heard = useRef({ final: '', interim: '', error: null })

  const clearTimer = () => clearTimeout(timer.current)

  const stop = useCallback(() => {
    clearTimeout(timer.current)
    recognition.current?.stop()
  }, [])

  const cancel = useCallback(() => {
    clearTimeout(timer.current)
    const current = recognition.current
    recognition.current = null
    if (current) {
      current.onresult = null
      current.onerror = null
      current.onend = null
      current.abort()
    }
    setListening(false)
    setInterim('')
    setFinal('')
  }, [])

  const start = useCallback(
    (onFinish) => {
      if (!Recognition) return
      cancel()
      setError(null)
      heard.current = { final: '', interim: '', error: null }
      const instance = new Recognition()
      instance.lang = SPEECH_LANG
      instance.interimResults = true
      instance.continuous = true

      const armSilence = () => {
        clearTimeout(timer.current)
        timer.current = setTimeout(() => instance.stop(), SILENCE_MS)
      }

      instance.onresult = (event) => {
        let finalText = ''
        let interimText = ''
        for (let i = 0; i < event.results.length; i += 1) {
          const transcript = event.results[i][0].transcript
          if (event.results[i].isFinal) finalText += transcript
          else interimText += transcript
        }
        heard.current.final = finalText
        heard.current.interim = interimText
        setFinal(finalText)
        setInterim(interimText)
        armSilence()
      }

      instance.onerror = (event) => {
        if (event.error === 'no-speech' || event.error === 'aborted') return
        const message = denied.includes(event.error)
          ? 'No tengo permiso para usar el micrófono. Actívalo en la configuración del navegador.'
          : 'No pude escuchar. Intenta de nuevo.'
        heard.current.error = message
        setError(message)
      }

      instance.onend = () => {
        clearTimeout(timer.current)
        recognition.current = null
        setListening(false)
        onFinish?.(heard.current)
      }

      recognition.current = instance
      setFinal('')
      setInterim('')
      setListening(true)
      try {
        instance.start()
        armSilence()
      } catch {
        recognition.current = null
        setListening(false)
        setError('No pude iniciar el micrófono. Intenta de nuevo.')
      }
    },
    [cancel],
  )

  useEffect(
    () => () => {
      clearTimer()
      const current = recognition.current
      recognition.current = null
      if (current) {
        current.onresult = null
        current.onerror = null
        current.onend = null
        current.abort()
      }
    },
    [],
  )

  return { supported: !!Recognition, listening, interim, final, start, stop, cancel, error }
}

export default useSpeechToText
