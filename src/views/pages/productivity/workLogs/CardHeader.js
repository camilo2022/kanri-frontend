/**
 * Encabezado de una tabla con título e ícono, como «Especificaciones de curva» de la orden de producción.
 * Va dentro de `<div className="bg-white border rounded-3 overflow-hidden border-kanri">`.
 *
 * @param {Object} props
 * @param {Function} props.icon - Ícono de lucide-react
 * @param {string} props.title - Título en mayúsculas
 * @param {React.ReactNode} [props.children] - Contenido a la derecha (totales, estado, botones)
 */
const CardHeader = ({ icon: Icon, title, children }) => (
  <div
    className="table-card-header px-3 py-2"
    style={{ borderBottom: '1px solid var(--kanri-gray-200)' }}
  >
    <div className="d-flex align-items-center text-center gap-2">
      <div className="bg-white p-2 rounded shadow-sm">
        <Icon className="text-kanri-red" size={18} />
      </div>
      <span
        className="fw-semibold font-montserrat text-kanri-strong"
        style={{ fontSize: '.88rem' }}
      >
        {title}
      </span>
    </div>
    {children && <div className="table-card-actions font-inter">{children}</div>}
  </div>
)

export default CardHeader
