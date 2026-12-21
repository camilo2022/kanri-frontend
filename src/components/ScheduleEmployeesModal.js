import {
  CButton,
  CFormCheck,
  CModal,
  CModalBody,
  CModalFooter,
  CModalTitle,
  CSpinner,
} from '@coreui/react'
import { BadgeAlert, Plus, RotateCcw, Users, X } from 'lucide-react'
import Select from 'react-select'
import { getSelectStyles } from '@/components/StyleManagementCollection'
import ModalHeader from '@/components/ModalHeader'

const portal = (base) => ({ ...base, zIndex: 9999, fontFamily: 'Inter, sans-serif' })

const Legend = ({ icon, children }) => (
  <div className="position-absolute bg-white px-2 py-1 d-flex align-items-center gap-2 fw-bold font-montserrat section-legend-pos-lg fs-xs tracking-wide text-kanri-accent">
    {icon} {children}
  </div>
)

const ScheduleEmployeesModal = ({
  staffing,
  context,
  onToggle,
  onBorrow,
  onClose,
  onApply,
  picking = false,
  applying = false,
}) => {
  const selected = staffing?.employees ?? []
  const own = context?.own ?? []
  const borrowed = selected
    .map((id) => context?.others.find((employee) => employee.id === id))
    .filter(Boolean)
  const available = own.filter((employee) => !employee.busy)
  const allAvailable =
    available.length > 0 && available.every((employee) => selected.includes(employee.id))
  const toggleAvailable = () =>
    available
      .filter((employee) => selected.includes(employee.id) === allAvailable)
      .forEach((employee) => onToggle(employee.id))
  const borrowOptions = (context?.modules ?? [])
    .map((module) => ({
      label: module.name,
      options: module.employees
        .filter((employee) => !selected.includes(employee.id))
        .map((employee) => ({ ...employee, value: employee.id, label: employee.name })),
    }))
    .filter((group) => group.options.length)

  const chip = (employee, from = null) => {
    const active = selected.includes(employee.id)
    const origin = from ?? context?.module
    const blocked = !active && !!employee.busy
    const conflict = active ? staffing?.conflicts?.[employee.id] : null
    return (
      <span
        key={employee.id}
        className={`d-flex align-items-center gap-2 fs-sm rounded-2 px-2 py-1 ${conflict ? 'ws-conflict-chip' : blocked ? 'ws-busy-chip' : !active ? (picking ? 'ws-free-chip' : 'border text-kanri-muted') : from ? 'ws-borrowed-chip' : 'ws-own-chip'}`}
        title={blocked ? 'No se puede usar: está trabajando en otro puesto a esa hora' : undefined}
      >
        <span className="d-flex flex-column">
          <span>
            <span
              className={
                active
                  ? 'fw-semibold text-kanri-strong'
                  : blocked
                    ? 'text-kanri-muted'
                    : picking
                      ? 'text-kanri-body'
                      : 'text-decoration-line-through'
              }
            >
              {employee.name}
            </span>
            {employee.document && <span className="text-kanri-muted"> · {employee.document}</span>}
            {active && origin && (
              <span className={`fw-semibold ${from ? 'ws-borrowed-from' : 'ws-own-from'}`}>
                {' '}
                · {origin.toUpperCase()}
              </span>
            )}
          </span>
          {(conflict ?? (!active && employee.busy)) && (
            <span className="fs-xs fw-semibold text-danger">
              {(conflict ?? employee.busy).charAt(0).toUpperCase() +
                (conflict ?? employee.busy).slice(1)}
            </span>
          )}
        </span>
        {!blocked && (
          <button
            type="button"
            className="btn btn-sm p-0 border-0 text-kanri-muted d-flex"
            aria-label={
              active
                ? `Retirar a ${employee.name}`
                : `${picking ? 'Agregar' : 'Devolver'} a ${employee.name}`
            }
            title={active ? 'Retirar' : picking ? 'Agregar' : 'Devolver'}
            onClick={() => onToggle(employee.id)}
          >
            {active ? <X size={16} /> : picking ? <Plus size={15} /> : <RotateCcw size={14} />}
          </button>
        )}
      </span>
    )
  }

  return (
    <CModal
      visible={!!staffing}
      onClose={onClose}
      alignment="center"
      size="lg"
      className="font-montserrat"
    >
      <ModalHeader className="modal-header-soft">
        <CModalTitle className="modal-title-soft">Gestionar empleados</CModalTitle>
      </ModalHeader>
      <CModalBody className="p-3 p-md-4 d-flex flex-column gap-4 font-inter">
        <div className="d-flex flex-wrap gap-4 p-3 rounded-3 bg-kanri-gray-50">
          <div className="d-flex flex-column">
            <span className="ws-data-label">PUESTO DE TRABAJO</span>
            <span className="fw-semibold text-kanri-strong">{context?.module}</span>
          </div>
          <div className="d-flex flex-column">
            <span className="ws-data-label">REFERENCIA</span>
            <span className="fw-semibold text-kanri-strong">
              {context?.reference ?? 'Sin elegir'}
            </span>
          </div>
          {context?.range && (
            <div className="d-flex flex-column">
              <span className="ws-data-label">HORARIO</span>
              <span className="fw-semibold text-kanri-strong">{context.range}</span>
            </div>
          )}
          <div className="d-flex flex-column ms-auto text-end">
            <span className="ws-data-label">TRABAJAN</span>
            <span className="fw-bold fs-5 text-kanri-strong">{selected.length}</span>
          </div>
        </div>

        <div className="position-relative p-3 p-md-4 border rounded-3 border-kanri">
          <Legend icon={<Users size={14} />}>GRUPO DE TRABAJO</Legend>
          <div className="pt-2 d-flex flex-column gap-3">
            {staffing?.notice && (
              <div className="schedule-notice d-flex align-items-start gap-2 fs-sm" role="alert">
                <BadgeAlert size={18} className="flex-shrink-0 mt-1" />
                <div className="d-flex flex-column">
                  <span className="fw-semibold">{staffing.notice.title}</span>
                  {staffing.notice.text && <span>{staffing.notice.text}</span>}
                </div>
              </div>
            )}
            {picking && available.length > 0 && (
              <CFormCheck
                id="schedule-select-available"
                className="fs-sm fw-semibold"
                label={`Seleccionar todos los disponibles (${available.length})`}
                checked={allAvailable}
                disabled={applying}
                onChange={toggleAvailable}
              />
            )}
            {own.some((employee) => selected.includes(employee.id)) || borrowed.length ? (
              <div className="d-flex flex-wrap gap-2">
                {own
                  .filter((employee) => selected.includes(employee.id))
                  .map((employee) => chip(employee))}
                {borrowed.map((employee) => chip(employee, employee.module))}
              </div>
            ) : null}
            {own.some((employee) => !selected.includes(employee.id)) && (
              <div className="d-flex flex-wrap gap-2">
                {picking && <span className="ws-data-label w-100">DISPONIBLES DEL PUESTO</span>}
                {own
                  .filter((employee) => !selected.includes(employee.id))
                  .map((employee) => chip(employee))}
              </div>
            )}
            <Select
              options={borrowOptions}
              value={null}
              onChange={(option) => option && onBorrow(option.value)}
              closeMenuOnSelect={false}
              blurInputOnSelect={false}
              isOptionDisabled={(option) => !!option.busy}
              formatOptionLabel={(option) => (
                <div className="d-flex flex-column">
                  <span>
                    <span className="fw-semibold">{option.name}</span>
                    {option.document && (
                      <span className="text-kanri-muted"> · {option.document}</span>
                    )}
                  </span>
                  {option.busy && <span className="fs-2xs text-danger">{option.busy}</span>}
                </div>
              )}
              placeholder="Buscar persona de otro puesto para sumarla..."
              noOptionsMessage={() => 'No hay más personas en este proceso'}
              menuPortalTarget={document.body}
              menuPosition="fixed"
              isSearchable
              classNamePrefix="react-select"
              className="font-inter select-placeholder-sm"
              styles={{ ...getSelectStyles(), menuPortal: portal }}
            />
          </div>
        </div>
      </CModalBody>
      <CModalFooter className="modal-footer-soft">
        <CButton color="secondary" size="sm" disabled={applying} onClick={onClose}>
          Cancelar
        </CButton>
        <CButton
          color="success"
          size="sm"
          className="text-white d-flex align-items-center gap-2"
          disabled={applying}
          onClick={onApply}
        >
          {applying ? (
            <>
              <CSpinner size="sm" /> Revisando el cambio...
            </>
          ) : (
            <>
              <Users size={15} /> Aplicar
            </>
          )}
        </CButton>
      </CModalFooter>
    </CModal>
  )
}

export default ScheduleEmployeesModal
