export const notificationSamples = [
  {
    id: 1,
    type: 'Ficha técnica en revisión',
    tone: 'info',
    title: 'Ficha técnica en revisión',
    message: 'La ficha de la referencia BO001-A pasó a revisión y espera la decisión de gerencia.',
    path: '/technical_sheets',
    created_at: '2026-12-01T10:42:00',
    read_at: null,
  },
  {
    id: 2,
    type: 'Orden de producción lista',
    tone: 'success',
    title: 'Orden de producción lista para programar',
    message: 'La orden BO014-B de la colección C7 2026 ya puede programarse en Corte.',
    path: '/production_schedule',
    created_at: '2026-12-01T09:15:00',
    read_at: null,
  },
  {
    id: 3,
    type: 'Movimiento pendiente',
    tone: 'warning',
    title: 'Movimiento pendiente de aprobar',
    message: 'Hay un traslado de Confección a Lavandería por aprobar: 120 unidades.',
    path: '/movements',
    created_at: '2026-11-30T16:30:00',
    read_at: null,
  },
  {
    id: 4,
    type: 'Turno sin programar',
    tone: 'danger',
    title: 'Turno sin programar',
    message: 'El proceso Ensamble tiene un turno de hoy sin unidades programadas.',
    path: '/productivity',
    created_at: '2026-11-30T08:05:00',
    read_at: '2026-11-30T08:40:00',
  },
  {
    id: 5,
    type: 'Ficha técnica en revisión',
    tone: 'info',
    title: 'Ficha técnica aprobada',
    message: 'La ficha de la referencia BO007-C fue aprobada y quedó disponible para producción.',
    path: '/technical_sheets',
    created_at: '2026-11-29T14:20:00',
    read_at: '2026-11-29T15:00:00',
  },
  {
    id: 6,
    type: 'Movimiento pendiente',
    tone: 'warning',
    title: 'Movimiento aprobado',
    message: 'Tu traslado de Corte a Alistamiento fue aprobado por el líder del proceso.',
    path: '/movements',
    created_at: '2026-11-28T11:10:00',
    read_at: '2026-11-28T11:30:00',
  },
]

export const notificationTypeSamples = [
  {
    id: 1,
    name: 'Ficha técnica en revisión',
    description:
      'Aviso a gerencia cuando una ficha técnica pasa a revisión y necesita una decisión antes de programar.',
    channels: [{ id: 1, name: 'Sistema' }],
    settings: {
      channels: [
        {
          notification_channel_id: 1,
          title: 'Ficha técnica en revisión',
          message:
            'La ficha de la referencia <span class="var-chip" data-key=":reference_code">[Código]</span> de la colección <span class="var-chip" data-key=":collection_name">[Colección]</span> pasó a revisión.',
        },
      ],
    },
  },
  {
    id: 2,
    name: 'Orden de producción lista para programar',
    description: 'Aviso al líder del proceso cuando una orden ya puede programarse en su proceso.',
    channels: [{ id: 1, name: 'Sistema' }],
    settings: {
      channels: [
        {
          notification_channel_id: 1,
          title: 'Orden de producción lista para programar',
          message:
            'La orden <span class="var-chip" data-key=":reference_code">[Código]</span> ya puede programarse en <span class="var-chip" data-key=":process_name">[Proceso]</span>.',
        },
      ],
    },
  },
  {
    id: 3,
    name: 'Movimiento pendiente de aprobar',
    description: 'Aviso al líder del proceso destino cuando le llega un traslado por aprobar.',
    channels: [{ id: 1, name: 'Sistema' }],
    settings: { channels: [] },
  },
  {
    id: 4,
    name: 'Turno sin programar',
    description: 'Aviso cuando un turno del día no tiene unidades programadas.',
    channels: [],
    settings: { channels: [] },
  },
]

export const notificationVariableSamples = [
  {
    label: 'Referencia',
    groups: [
      {
        title: 'Identificación',
        fields: [
          { label: 'Código', key: ':reference_code' },
          { label: 'Lote', key: ':reference_cut' },
        ],
      },
      {
        title: 'Clasificación',
        fields: [
          { label: 'Colección', key: ':collection_name' },
          { label: 'Marca', key: ':trademark_name' },
          { label: 'Categoría', key: ':category_name' },
        ],
      },
    ],
  },
  {
    label: 'Proceso',
    groups: [
      {
        title: 'Flujo',
        fields: [
          { label: 'Proceso', key: ':process_name' },
          { label: 'Subproceso', key: ':subprocess_name' },
          { label: 'Operación', key: ':operation_name' },
        ],
      },
    ],
  },
  {
    label: 'Persona',
    groups: [
      {
        title: 'Quien realiza la acción',
        fields: [
          { label: 'Nombre', key: ':user_names' },
          { label: 'Apellidos', key: ':user_last_names' },
          { label: 'Cargo', key: ':user_position' },
        ],
      },
    ],
  },
]
