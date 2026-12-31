import { CButton, CCard } from '@coreui/react'
import { AlertTriangle, ArrowLeftCircle, Factory } from 'lucide-react'
import { IoMdArrowDropright } from 'react-icons/io'

const MyWorkstations = ({ workstations, onChoose, onBack }) => (
  <CCard className="mb-4 p-3 p-md-4 shadow-sm border-0">
    <div className="d-flex align-items-center justify-content-between gap-2 mb-3 mb-md-4">
      <div className="d-flex align-items-center">
        <IoMdArrowDropright className="text-kanri-red" size={32} />
        <span className="fw-bold fs-5 font-montserrat">Registrar Trabajo</span>
      </div>
      {onBack && (
        <CButton
          className="d-flex align-items-center gap-2 font-poppins btn-primary-revolve"
          onClick={onBack}
        >
          <ArrowLeftCircle size={16} /> Volver
        </CButton>
      )}
    </div>
    {workstations.length ? (
      <div className="d-flex flex-column gap-2">
        <span className="fw-bold font-montserrat text-kanri-strong">
          ¿En qué puesto vas a trabajar?
        </span>
        {workstations.map((workstation) => (
          <button
            key={workstation.token}
            type="button"
            onClick={() => onChoose(workstation.token)}
            className="bg-kanri-navy text-white border-0 rounded-3 p-3 text-start w-100 d-flex align-items-center gap-3 font-inter"
          >
            <Factory size={24} className="flex-shrink-0" />
            <span className="d-flex flex-column">
              <span className="fw-bold font-montserrat">{workstation.name}</span>
              {workstation.path && <span className="fs-sm">{workstation.path}</span>}
              {workstation.start && <span className="fs-sm">Desde las {workstation.start}</span>}
            </span>
          </button>
        ))}
      </div>
    ) : (
      <div className="ws-empty">
        <div className="ws-empty-icon">
          <AlertTriangle size={30} />
        </div>
        <span className="fw-bold font-montserrat text-kanri-strong">
          No tienes un puesto de trabajo asignado
        </span>
        <p className="font-inter fs-sm text-kanri-muted mb-3">
          Pide al líder que te programe o que asocie tu empleado a un puesto de trabajo.
        </p>
      </div>
    )}
  </CCard>
)

export default MyWorkstations
