import { useState } from 'react'
import { CButton, CCard, CSpinner } from '@coreui/react'
import { IoMdArrowDropright } from 'react-icons/io'
import { ArrowLeftCircle, ChevronsDownUp, ChevronsUpDown } from 'lucide-react'
import AppTooltip from '@/components/AppTooltip'
import ProcessGraph, { ProcessLegend } from '@/components/ProcessGraph'
import { buildProcessLines } from '@/utils/processLines'

const Graph = ({ process, processes, tones, loading, onChangeView }) => {
  const [collapsed, setCollapsed] = useState([])
  const list = Array.isArray(processes) ? processes : []
  const withSubprocesses = list
    .filter((item) => (item.subprocesses ?? []).length > 0)
    .map((item) => item.id)
  const toggle = (id) =>
    setCollapsed((current) =>
      current.includes(id) ? current.filter((item) => item !== id) : [...current, id],
    )

  return (
    <CCard className="mb-4 p-3 p-md-4 shadow-sm border-0 animate-fade-in">
      <div className="d-flex flex-wrap align-items-center justify-content-between gap-2 mb-3">
        <div className="d-flex align-items-center">
          <IoMdArrowDropright className="text-kanri-red" size={35} />
          <div className="font-montserrat d-flex flex-column lh-1">
            <span className="fw-bold fs-5 font-montserrat">Líneas de proceso</span>
            <small className="badge bg-light text-dark border text-muted mt-1">
              {process?.id ? `Proceso: ${process.name}` : 'Todos los procesos'}
            </small>
          </div>
        </div>
        <div className="d-flex flex-wrap align-items-center gap-2">
          {!process?.id && (
            <AppTooltip
              content={collapsed.length ? 'Expandir todo' : 'Contraer todo'}
              placement="top"
            >
              <CButton
                color="secondary"
                variant="outline"
                className="d-flex align-items-center p-2"
                aria-label={collapsed.length ? 'Expandir todo' : 'Contraer todo'}
                onClick={() => setCollapsed(collapsed.length ? [] : withSubprocesses)}
              >
                {collapsed.length ? <ChevronsUpDown size={18} /> : <ChevronsDownUp size={18} />}
              </CButton>
            </AppTooltip>
          )}
          <CButton
            className="d-flex align-items-center gap-2 font-poppins btn-primary-revolve"
            onClick={() => onChangeView({ name: 'list', title: 'Listar Procesos' })}
          >
            <ArrowLeftCircle size={16} /> Volver
          </CButton>
        </div>
      </div>
      {loading ? (
        <div className="d-flex align-items-center justify-content-center gap-2 py-5 fs-sm text-kanri-muted font-inter">
          <CSpinner size="sm" className="text-kanri-navy" /> Armando la gráfica...
        </div>
      ) : (
        <div className="graph-frame">
          <ProcessGraph
            tree={buildProcessLines(list, tones, process?.id ?? null, collapsed)}
            onToggle={process?.id ? null : toggle}
          />
          <ProcessLegend />
        </div>
      )}
    </CCard>
  )
}

export default Graph
