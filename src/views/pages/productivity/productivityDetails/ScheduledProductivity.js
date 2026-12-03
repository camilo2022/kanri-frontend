import { CButton, CCard } from '@coreui/react'
import { IoMdArrowDropright } from 'react-icons/io'
import { ArrowLeftCircle, CalendarClock, Workflow } from 'lucide-react'
import ProductivityDetailSchedule from './Schedule'

const formatTime = (time) => {
  if (!time) return ''
  const [hours, minutes] = time.split(':')
  return `${hours % 12 || 12}:${minutes} ${hours >= 12 ? 'PM' : 'AM'}`
}

const ScheduledProductivity = ({
  shift,
  process,
  productivityDetails,
  productivityDetailOptions,
  fetchProductivityDetails,
  fetchProductivityDetailOptions,
  storeProductivityDetail,
  updateProductivityDetail,
  removeProductivityDetail,
  can,
  onBack,
}) => (
  <CCard className="mb-4 p-3 p-md-4 shadow-sm border-0 animate-fade-in">
    <div className="list-header mb-3">
      <div className="d-flex align-items-center">
        <IoMdArrowDropright className="text-kanri-red" size={35} />
        <div className="font-montserrat d-flex flex-column lh-1">
          <span className="fw-bold fs-5 font-montserrat">Programación del turno</span>
          <div className="d-flex flex-wrap gap-2">
            <span className="list-parent-label">
              <Workflow size={13} />
              Proceso: <strong>{process?.name}</strong>
            </span>
            <span className="list-parent-label">
              <CalendarClock size={13} />
              Turno: <strong>{shift.date}</strong> de{' '}
              <strong>{formatTime(shift.start_time)}</strong> a{' '}
              <strong>{formatTime(shift.end_time)}</strong>
            </span>
          </div>
        </div>
      </div>
      <CButton
        className="d-flex align-items-center gap-2 font-poppins btn-primary-revolve"
        onClick={onBack}
      >
        <ArrowLeftCircle size={16} /> Volver
      </CButton>
    </div>
    <ProductivityDetailSchedule
      key={`view-${shift.id}`}
      shift={shift}
      productivityDetails={productivityDetails}
      productivityDetailOptions={productivityDetailOptions}
      fetchProductivityDetails={fetchProductivityDetails}
      fetchProductivityDetailOptions={fetchProductivityDetailOptions}
      storeProductivityDetail={storeProductivityDetail}
      updateProductivityDetail={updateProductivityDetail}
      removeProductivityDetail={removeProductivityDetail}
      can={can}
      readOnly
    />
  </CCard>
)

export default ScheduledProductivity
