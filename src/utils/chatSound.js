let context = null

const note = (audio, start, frequency, duration, peak) => {
  const volume = audio.createGain()
  volume.gain.setValueAtTime(0.0001, start)
  volume.gain.exponentialRampToValueAtTime(peak, start + 0.012)
  volume.gain.exponentialRampToValueAtTime(0.0001, start + duration)
  volume.connect(audio.destination)

  const oscillator = audio.createOscillator()
  oscillator.type = 'sine'
  oscillator.frequency.setValueAtTime(frequency, start)
  oscillator.connect(volume)
  oscillator.start(start)
  oscillator.stop(start + duration + 0.05)
}

const play = (notes) => {
  try {
    const AudioContext = window.AudioContext ?? window.webkitAudioContext
    if (!AudioContext) return

    context ??= new AudioContext()
    if (context.state === 'suspended') context.resume()

    const now = context.currentTime
    notes.forEach(([offset, frequency, duration, peak]) =>
      note(context, now + offset, frequency, duration, peak),
    )
  } catch {
    return
  }
}

export const playSendSound = () =>
  play([
    [0, 620, 0.09, 0.16],
    [0.07, 930, 0.14, 0.16],
  ])

export const playReplySound = () =>
  play([
    [0, 880, 0.16, 0.2],
    [0.11, 1175, 0.32, 0.2],
  ])
