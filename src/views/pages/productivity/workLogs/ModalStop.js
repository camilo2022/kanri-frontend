import { CButton, CModal, CModalBody, CModalFooter, CModalHeader, CModalTitle } from '@coreui/react'
import { PauseCircle } from 'lucide-react'

/**
 * Registrar una parada no programada (paro mecánico, falta de insumos…) en el trabajo en curso.
 * Se toca la parada y queda registrada desde este momento; se termina con «Terminar parada».
 * Las programadas (almuerzo, desayuno…) no aparecen: vienen del turno y se descuentan solas.
 *
 * @param {Object} props
 * @param {boolean} props.visible - Si el modal está abierto
 * @param {Function} props.onClose - Cierra el modal
 * @param {Array} props.stops - Paradas no programadas del catálogo: [{ id, name }]
 * @param {boolean} props.busy - Mientras se registra
 * @param {Function} props.onSelect - Recibe el id de la parada elegida
 */
const ModalStop = ({ visible, onClose, stops, busy, onSelect }) => (
  <CModal visible={visible} onClose={onClose} alignment="center" className="font-montserrat">
    <CModalHeader className="modal-header-soft">
      <CModalTitle className="modal-title-soft">Registrar parada</CModalTitle>
    </CModalHeader>
    <CModalBody className="p-3 p-md-4 font-inter">
      <p className="fs-sm text-kanri-muted mb-3">
        ¿Qué detuvo el trabajo? La parada empieza ahora; cuando se resuelva, toca «Terminar parada».
      </p>
      {stops.length ? (
        <div className="ws-stop-options">
          {stops.map((stop) => (
            <button
              key={stop.id}
              type="button"
              className="ws-stop-option"
              disabled={busy}
              onClick={() => onSelect(stop.id)}
            >
              <PauseCircle size={20} className="flex-shrink-0" />
              <span>{stop.name}</span>
            </button>
          ))}
        </div>
      ) : (
        <span className="fs-sm text-kanri-muted">
          No hay paradas no programadas en el catálogo de Paros.
        </span>
      )}
    </CModalBody>
    <CModalFooter className="modal-footer-soft">
      <CButton color="secondary" size="sm" className="font-inter fw-medium" onClick={onClose}>
        Cancelar
      </CButton>
    </CModalFooter>
  </CModal>
)

export default ModalStop
