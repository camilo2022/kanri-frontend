// Colores de cada estado de un movimiento: ícono y borde izquierdo (color), fondo y borde de la tarjeta (tokens de style.scss).
// Cada estado tiene su propio color, su propio fondo y su propio borde: Pendiente es amarillo y Cancelado es naranja, no se comparten.
export const MOVEMENT_STATUS_COLORS = {
  Pendiente: {
    color: '#eab308',
    background: 'var(--kanri-amber-wash)',
    border: 'var(--kanri-amber-line)',
  },
  Aprobado: {
    color: 'var(--kanri-success)',
    background: 'var(--kanri-green-wash)',
    border: 'var(--kanri-green-line)',
  },
  Rechazado: {
    color: 'var(--kanri-danger)',
    background: 'var(--kanri-red-wash)',
    border: 'var(--kanri-red-line)',
  },
  Cancelado: {
    color: '#f97316',
    background: 'var(--kanri-orange-wash)',
    border: 'var(--kanri-orange-line)',
  },
}
