import { CModal, CModalBody, CModalTitle } from '@coreui/react'
import { TriangleAlert } from 'lucide-react'
import { useState } from 'react'
import { thStyleGroup } from '@/components/StyleManagementCollection'
import ModalHeader from '@/components/ModalHeader'

// Hasta 10 filas la tabla va en el mensaje; con más se abre en una ventana (la misma regla de las tablas de Blessi)
export const INLINE_MAX = 10

const Rows = ({ rows }) => (
  <div className="bg-white border rounded-3 overflow-hidden border-kanri assistant-act-table">
    <div className="table-responsive assistant-act-panel-scroll">
      <table
        className="table table-hover align-middle mb-0 text-center font-inter"
        aria-label="Lotes que no se pudieron preparar"
      >
        <thead className="table-sticky-head">
          <tr className="font-poppins">
            {['Lote', 'Proceso', 'Motivo'].map((name) => (
              <th key={name} className="text-center" style={thStyleGroup}>
                {name}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row, index) => (
            <tr key={`${row.reference}-${row.process}-${index}`}>
              <td className="table-cell py-2 px-2 fs-sm">{row.reference}</td>
              <td className="table-cell py-2 px-2 fs-sm">{row.process || '-'}</td>
              <td className="table-cell py-2 px-2 fs-sm text-start">{row.reason}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  </div>
)

// Los lotes que Kanri no pudo convertir en tarjeta, con el motivo de cada uno
const AssistantFailureTable = ({ rows }) => {
  const [open, setOpen] = useState(false)
  const title =
    rows.length === 1
      ? '1 lote no se pudo preparar'
      : `${rows.length} lotes no se pudieron preparar`

  if (rows.length <= INLINE_MAX) {
    return (
      <div className="assistant-table-card is-inline">
        <div className="assistant-table-head">
          <strong>{title}</strong>
        </div>
        <Rows rows={rows} />
      </div>
    )
  }

  return (
    <>
      <button type="button" className="assistant-tr-open" onClick={() => setOpen(true)}>
        <span className="assistant-tr-icon">
          <TriangleAlert size={22} aria-hidden="true" />
        </span>
        <span className="assistant-tr-open-text">
          <strong>{title}</strong>
        </span>
        <span className="assistant-tr-open-go">Abrir</span>
      </button>
      <CModal
        visible={open}
        onClose={() => setOpen(false)}
        size="xl"
        alignment="center"
        className="font-montserrat"
      >
        <ModalHeader className="modal-header-soft">
          <CModalTitle className="modal-title-soft">{title}</CModalTitle>
        </ModalHeader>
        <CModalBody>
          <Rows rows={rows} />
        </CModalBody>
      </CModal>
    </>
  )
}

export default AssistantFailureTable
