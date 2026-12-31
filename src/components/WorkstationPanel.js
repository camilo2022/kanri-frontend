import { useState } from 'react'
import {
  CButton,
  CCloseButton,
  CFormCheck,
  CFormInput,
  COffcanvas,
  COffcanvasBody,
  COffcanvasHeader,
  COffcanvasTitle,
  CSpinner,
} from '@coreui/react'
import { LayoutGrid, Search } from 'lucide-react'
import { customFilterOption } from '@/utils/filterOption'

const WorkstationPanel = ({
  visible,
  groups,
  selected = [],
  isLocked = () => false,
  onToggle,
  onClose,
}) => {
  const [search, setSearch] = useState('')

  const shown = (groups ?? [])
    .map((group) => ({
      ...group,
      options: group.options.filter((option) => customFilterOption(option, search)),
    }))
    .filter((group) => group.options.length)

  return (
    <COffcanvas placement="end" visible={visible} onHide={onClose} className="filter-panel" portal>
      <COffcanvasHeader className="modal-header-soft">
        <COffcanvasTitle className="modal-title-soft font-montserrat d-flex align-items-center gap-2">
          <LayoutGrid size={18} className="text-kanri-navy" />
          Puestos de trabajo
        </COffcanvasTitle>
        <CCloseButton aria-label="Cerrar" onClick={onClose} />
      </COffcanvasHeader>
      <COffcanvasBody className="font-inter">
        {groups ? (
          <>
            <div className="list-header-search w-100 flex-shrink-0">
              <Search size={15} className="list-header-search-icon" />
              <CFormInput
                placeholder="Buscar..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>
            {shown.map((group) => (
              <div
                key={group.label ?? group.options[0].value}
                className={`workstation-panel-group ${group.label ? '' : 'workstation-panel-single'}`}
              >
                {group.label && <span className="workstation-panel-title">{group.label}</span>}
                {group.options.map((option) => (
                  <CFormCheck
                    key={option.value}
                    id={`workstation-${option.value}`}
                    label={option.label}
                    checked={selected.includes(option.value)}
                    disabled={isLocked(option.value)}
                    onChange={() => onToggle(option, !selected.includes(option.value))}
                  />
                ))}
              </div>
            ))}
            {shown.length === 0 && <span className="text-muted fs-sm py-2">Sin resultados</span>}
          </>
        ) : (
          <div className="d-flex justify-content-center py-3">
            <CSpinner size="sm" />
          </div>
        )}
      </COffcanvasBody>
      <div className="filter-panel-footer font-montserrat justify-content-end">
        <CButton color="secondary" size="sm" onClick={onClose}>
          Cerrar
        </CButton>
      </div>
    </COffcanvas>
  )
}

export default WorkstationPanel
