import { useEffect, useId, useRef, useState } from 'react'
import { Html5Qrcode, Html5QrcodeSupportedFormats } from 'html5-qrcode'
import { Flashlight, FlashlightOff } from 'lucide-react'

// Consejos que se muestran mientras no se logra leer el código (segundos desde que se abrió la cámara)
const HINTS = [
  { after: 0, text: 'Apunta al QR de la ficha técnica' },
  { after: 3, text: 'Acerca el celular hasta que el QR llene el recuadro' },
  { after: 8, text: 'Mantén el celular quieto y evita reflejos' },
  { after: 12, text: '¿Poca luz? Enciende la linterna' },
]

/**
 * Lector de códigos QR con la cámara del dispositivo (cámara trasera en tablets y celulares).
 *
 * - Usa el lector nativo del navegador cuando existe (Chrome en Android), en alta resolución y con enfoque continuo.
 * - Muestra un recuadro con una línea animada, consejos si tarda en leer y un botón de linterna si la cámara la tiene.
 * - `accept(text)` decide si el código leído sirve: si devuelve un mensaje, se muestra y se sigue escaneando.
 *
 * La cámara solo funciona en un sitio seguro: https o http://localhost.
 *
 * @param {Object} props
 * @param {Function} props.onScan - Recibe el texto del QR aceptado (una sola vez; la cámara se apaga)
 * @param {Function} [props.accept] - (text) => null si el código sirve, o un mensaje si no
 * @param {Function} [props.onError] - Recibe un mensaje en español si no se pudo abrir la cámara
 */
const QrScanner = ({ onScan, accept, onError }) => {
  const elementId = `qr-scanner-${useId().replace(/:/g, '')}`
  const onScanRef = useRef(onScan)
  const acceptRef = useRef(accept)
  const onErrorRef = useRef(onError)
  const scannerRef = useRef(null)

  const [seconds, setSeconds] = useState(0)
  const [rejected, setRejected] = useState(null)
  const [torch, setTorch] = useState({ supported: false, on: false })

  // Siempre la última versión de los callbacks, sin reiniciar la cámara cuando cambian
  useEffect(() => {
    onScanRef.current = onScan
    acceptRef.current = accept
    onErrorRef.current = onError
  })

  useEffect(() => {
    const timer = setInterval(() => setSeconds((value) => value + 1), 1000)
    return () => clearInterval(timer)
  }, [])

  useEffect(() => {
    const scanner = new Html5Qrcode(elementId, {
      verbose: false,
      formatsToSupport: [Html5QrcodeSupportedFormats.QR_CODE],
      experimentalFeatures: { useBarCodeDetectorIfSupported: true },
    })
    scannerRef.current = scanner
    let active = true
    let read = false
    let lastRejected = null
    let rejectedTimer = null

    const started = scanner
      .start(
        { facingMode: 'environment' },
        {
          // Sin qrbox: se lee en toda la imagen (más fácil de acertar); el recuadro del overlay es solo una guía
          fps: 15,
          videoConstraints: {
            facingMode: 'environment',
            width: { ideal: 1920 },
            height: { ideal: 1080 },
            advanced: [{ focusMode: 'continuous' }],
          },
        },
        (text) => {
          if (read || !active) return
          const problem = acceptRef.current?.(text) ?? null
          if (problem) {
            // Código equivocado: se avisa y se sigue escaneando (sin repetir el aviso por el mismo código)
            if (text !== lastRejected) {
              lastRejected = text
              setRejected(problem)
              clearTimeout(rejectedTimer)
              rejectedTimer = setTimeout(() => {
                lastRejected = null
                setRejected(null)
              }, 3500)
            }
            return
          }
          read = true
          scanner
            .stop()
            .catch(() => {})
            .finally(() => onScanRef.current?.(text))
        },
        () => {},
      )
      .then(() => {
        if (!active) return
        try {
          const feature = scanner.getRunningTrackCameraCapabilities().torchFeature()
          setTorch({ supported: feature.isSupported(), on: false })
        } catch {
          // la cámara no informa sus capacidades: sin linterna
        }
      })
      .catch((error) => {
        if (!active) return
        const name = error?.name || String(error)
        const message = !window.isSecureContext
          ? 'La cámara solo funciona en un sitio seguro (https o localhost).'
          : /NotAllowed|Permission/i.test(name)
            ? 'No se dio permiso para usar la cámara. Actívalo en el navegador e intenta de nuevo.'
            : /NotFound|Requested device not found/i.test(name)
              ? 'No se encontró ninguna cámara en este dispositivo.'
              : 'No se pudo abrir la cámara.'
        onErrorRef.current?.(message)
      })

    return () => {
      active = false
      clearTimeout(rejectedTimer)
      started
        .then(() => (scanner.isScanning ? scanner.stop() : null))
        .catch(() => {})
        .finally(() => {
          try {
            scanner.clear()
          } catch {
            // ya estaba limpio
          }
        })
    }
  }, [elementId])

  const toggleTorch = async () => {
    try {
      const feature = scannerRef.current.getRunningTrackCameraCapabilities().torchFeature()
      await feature.apply(!torch.on)
      setTorch((value) => ({ ...value, on: !value.on }))
    } catch {
      setTorch({ supported: false, on: false })
    }
  }

  const hint = [...HINTS].reverse().find((item) => seconds >= item.after)?.text

  return (
    <div className="qr-scanner">
      <div id={elementId} className="qr-scanner-view" />
      <div className="qr-scanner-overlay" aria-hidden="true">
        <span className="qr-scanner-line" />
      </div>
      {torch.supported && (
        <button
          type="button"
          className={`qr-scanner-torch ${torch.on ? 'is-on' : ''}`}
          onClick={toggleTorch}
          aria-label={torch.on ? 'Apagar linterna' : 'Encender linterna'}
        >
          {torch.on ? <FlashlightOff size={18} /> : <Flashlight size={18} />}
        </button>
      )}
      <div className={`qr-scanner-hint ${rejected ? 'is-error' : ''}`} role="status">
        {rejected || hint}
      </div>
    </div>
  )
}

export default QrScanner
