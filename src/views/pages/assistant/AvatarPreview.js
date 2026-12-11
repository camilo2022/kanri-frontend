import { useState } from 'react'
import AssistantAvatar from '@/components/assistant/AssistantAvatar'

const STATES = [
  { value: 'idle', label: 'Reposo' },
  { value: 'wave', label: 'Saludar' },
  { value: 'listen', label: 'Escuchando' },
  { value: 'think', label: 'Pensando' },
  { value: 'talk', label: 'Hablando' },
]

const SIZES = [56, 40, 28]

const AvatarPreview = () => {
  const [state, setState] = useState('idle')

  return (
    <div className="d-flex flex-column align-items-center gap-4 p-4">
      <div style={{ width: 640, maxWidth: '100%' }} className="d-flex justify-content-center py-4">
        <AssistantAvatar size={300} state={state} />
      </div>
      <div className="d-flex flex-wrap justify-content-center gap-2">
        {STATES.map((item) => (
          <button
            key={item.value}
            type="button"
            className={`btn ${state === item.value ? 'btn-primary' : 'btn-outline-primary'}`}
            onClick={() => setState(item.value)}
          >
            {item.label}
          </button>
        ))}
      </div>
      <div className="d-flex align-items-end justify-content-center gap-4">
        {SIZES.map((size) => (
          <div key={size} className="d-flex flex-column align-items-center gap-1">
            <AssistantAvatar size={size} state={state} />
            <small className="text-body-secondary">{size} px</small>
          </div>
        ))}
      </div>
    </div>
  )
}

export default AvatarPreview
