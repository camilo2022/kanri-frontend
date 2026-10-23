/**
 * Colores de Kanri para usar en JavaScript.
 *
 * Es el espejo de las variables CSS `--kanri-*` de `src/scss/style.scss`. Úsalo solo donde una librería
 * pide el color en JS (por ejemplo, sweetalert2 o chart.js). En los componentes, usa clases o `var(--kanri-*)`.
 * Si cambias un valor aquí, cámbialo también en style.scss.
 */
export const colors = {
  // Marca
  red: '#c21111',
  navy: '#24247f',
  blue: '#1857b6',
  blueDark: '#1b3761',
  blueAccent: '#0934a8',

  // Grises
  gray900: '#0f172a',
  gray800: '#1e293b',
  gray700: '#334155',
  gray600: '#475569',
  gray500: '#64748b',
  gray400: '#94a3b8',
  gray300: '#cbd5e1',
  gray200: '#e2e8f0',
  gray100: '#f1f5f9',
  gray50: '#f8fafc',
  white: '#ffffff',

  // Estados
  danger: '#dc2626',
  dangerDark: '#991b1b',
  dangerSoft: '#fef2f2',
  success: '#16a34a',
  successDark: '#166534',
  successSoft: '#f0fdf4',
  warning: '#f59e0b',
  warningIcon: '#f0dc2b',
  info: '#3085d6',
}

/** Colores de las ventanas de confirmación (sweetalert2). */
export const swalColors = {
  confirmButtonColor: colors.info,
  cancelButtonColor: colors.danger,
  iconColor: colors.warningIcon,
}

export default colors
