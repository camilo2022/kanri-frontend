import { useState } from 'react'
import { CTooltip } from '@coreui/react'

/**
 * Tooltip de Kanri. Se usa igual que `CTooltip`: `<AppTooltip content="Editar" placement="top">…</AppTooltip>`.
 *
 * Corrige los tooltips que quedaban "pegados" en las listas con `CTooltip`:
 * - el tooltip solo existe mientras el mouse está encima; al salir se desmonta, así que no puede quedar abierto;
 * - no se abre con el foco, por eso no reaparece cuando una ventana de confirmación (Swal) devuelve el foco al botón;
 * - funciona con botones deshabilitados: el contenedor recibe los eventos del mouse (ver `.app-tooltip` en style.scss).
 *
 * @param {Object} props
 * @param {React.ReactNode} props.content - Texto del tooltip
 * @param {string} [props.placement='top'] - Posición: top, right, bottom o left
 * @param {React.ReactElement} props.children - Elemento que muestra el tooltip (un solo elemento)
 */
const AppTooltip = ({ children, content, placement = 'top', ...rest }) => {
  const [hovered, setHovered] = useState(false)

  return (
    <span
      className="app-tooltip"
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
    >
      {hovered ? (
        <CTooltip content={content} placement={placement} trigger={[]} visible {...rest}>
          {children}
        </CTooltip>
      ) : (
        children
      )}
    </span>
  )
}

export default AppTooltip
