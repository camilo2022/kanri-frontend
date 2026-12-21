import { CButton, CModal, CModalBody, CModalFooter, CModalTitle, CSpinner } from '@coreui/react'
import { Link, Printer, QrCode } from 'lucide-react'
import { Toast } from '@/components/Toast'
import ModalHeader from '@/components/ModalHeader'

/**
 * Modal con el QR del puesto de trabajo (proceso, subproceso u operación) listo para imprimir.
 *
 * @param {Object} props
 * @param {boolean} props.visible - Si el modal está abierto
 * @param {Function} props.onClose - Cierra el modal
 * @param {boolean} props.loading - Mientras se genera el QR
 * @param {Object|null} props.data - Respuesta de la API: { qr, url, workstation: { type, id, name, path } }
 */
const escapeHtml = (value) =>
  String(value ?? '').replace(
    /[&<>"']/g,
    (char) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[char],
  )

const ModalQrWorkstation = ({ visible, onClose, loading, data }) => {
  const workstation = data?.workstation

  const handlePrint = () => {
    if (!data?.qr?.startsWith('data:image/')) return
    const name = escapeHtml(workstation?.name)
    const path = escapeHtml(workstation?.path)
    const printWindow = window.open('', '_blank', 'width=480,height=640')
    if (!printWindow) return
    printWindow.document.write(`<!doctype html>
      <html lang="es">
        <head>
          <meta charset="utf-8" />
          <title>QR - ${name}</title>
          <style>
            body { margin: 0; font-family: Arial, sans-serif; display: flex; justify-content: center; }
            .label { text-align: center; padding: 24px; border: 1px dashed #94a3b8; margin: 24px; }
            .path { font-size: 13px; color: #475569; margin-bottom: 4px; }
            .name { font-size: 20px; font-weight: bold; color: #0f172a; margin-bottom: 12px; }
            img { width: 300px; height: 300px; }
            .hint { font-size: 12px; color: #64748b; margin-top: 8px; }
          </style>
        </head>
        <body>
          <div class="label">
            <div class="path">${path}</div>
            <div class="name">${name}</div>
            <img src="${data.qr}" alt="QR" />
            <div class="hint">Escanea este código para registrar trabajo en este puesto</div>
          </div>
          <script>
            window.onload = function () { window.print(); window.close(); };
          </script>
        </body>
      </html>`)
    printWindow.document.close()
  }

  return (
    <CModal visible={visible} onClose={onClose} alignment="center" className="font-montserrat">
      <ModalHeader className="modal-header-soft">
        <CModalTitle className="modal-title-soft">Código QR generado</CModalTitle>
      </ModalHeader>
      <CModalBody className="p-3 p-md-4">
        {loading ? (
          <div className="d-flex flex-column align-items-center justify-content-center py-5">
            <CSpinner size="sm" className="text-kanri-navy" />
            <span className="font-inter fs-sm fw-semibold mt-3 text-kanri-muted">
              Generando código QR...
            </span>
          </div>
        ) : data?.qr ? (
          <div className="d-flex flex-column align-items-center text-center font-inter">
            <span className="fs-sm text-kanri-muted">{workstation?.path}</span>
            <span className="fw-bold text-kanri-strong mb-3">{workstation?.name}</span>
            <div className="p-3 bg-white border rounded-3 shadow-sm">
              <img
                src={data.qr}
                alt={`QR de ${workstation?.name}`}
                className="qr-workstation-img"
              />
            </div>
            <span className="fs-xs text-kanri-muted mt-3">
              Imprime este código y pégalo en el puesto de trabajo.
            </span>
            {data.url && (
              <CButton
                size="sm"
                color="secondary"
                variant="ghost"
                className="mt-2 d-flex align-items-center gap-1 fs-xs"
                onClick={() =>
                  navigator.clipboard
                    ?.writeText(data.url)
                    .then(() => Toast.fire({ icon: 'success', title: 'Enlace copiado' }))
                    .catch(() =>
                      Toast.fire({ icon: 'error', title: 'No se pudo copiar el enlace' }),
                    )
                }
              >
                <Link size={13} />
                Copiar enlace
              </CButton>
            )}
          </div>
        ) : (
          <div className="d-flex flex-column align-items-center justify-content-center py-5 text-kanri-muted">
            <QrCode size={40} />
            <span className="font-inter fs-sm mt-2">No se pudo generar el código QR.</span>
          </div>
        )}
      </CModalBody>
      <CModalFooter className="modal-footer-soft">
        <CButton color="secondary" size="sm" className="font-inter fw-medium" onClick={onClose}>
          Cerrar
        </CButton>
        <CButton
          size="sm"
          className="font-inter fw-semibold px-3 text-white d-flex align-items-center gap-2 bg-kanri-navy border-0"
          disabled={loading || !data?.qr}
          onClick={handlePrint}
        >
          <Printer size={14} />
          Imprimir
        </CButton>
      </CModalFooter>
    </CModal>
  )
}

export default ModalQrWorkstation
