export const ASSISTANT_NAME = 'Blessi'

export const ASSISTANT_COLOR = '#262680'
export const ASSISTANT_RING = '#C9C9EE'

// Respaldo si el servidor no entrega las sugerencias; lo normal es que lleguen de GET /assistant/chat/suggestions
export const SUGGESTION_CARDS = [
  {
    icon: 'calendar',
    title: 'Programación del día',
    description: 'Mira qué lotes hay programados para hoy.',
    question: '¿Qué lotes hay programados para hoy?',
  },
  {
    icon: 'lot',
    title: 'Estado de un lote',
    description: 'Consulta en qué va un lote y cuándo se programó.',
    question: 'Quiero saber el estado de un lote',
  },
  {
    icon: 'help',
    title: '¿Qué puedes hacer?',
    description: 'Conoce lo que Blessi puede consultar por ti.',
    question: '¿Qué puedes hacer por mí?',
  },
]

export const MODEL_OPTIONS = [
  {
    id: 'claude-sonnet-5-5',
    label: 'Sonnet',
    description: 'Más preciso, para preguntas complejas',
  },
  { id: 'claude-haiku-5-5', label: 'Haiku', description: 'Más rápido y económico' },
]
export const DEFAULT_MODEL = MODEL_OPTIONS[0].id
export const MODEL_KEY = 'kanri-assistant-model'
export const SILENCE_MS = 10000
export const SPEECH_LANG = 'es-CO'
export const SESSION_KEY = 'kanri-assistant'
export const FREE_ROUTE_FALLBACK = '/dashboard'
