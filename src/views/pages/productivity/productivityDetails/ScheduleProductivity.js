import { useState } from 'react'
import { CButton, CCard } from '@coreui/react'
import { IoMdArrowDropright } from 'react-icons/io'
import { ArrowLeftCircle } from 'lucide-react'
import ProductivityDetailSchedule from './Schedule'
import ChainSchedule from './ChainSchedule'
import { programsChain } from '@/utils/processWorkstations'
import { confirmLeave } from '@/components/ConfirmDialog'
import useUnsavedChangesGuard from '@/hooks/useUnsavedChangesGuard'

const formatTime = (time) => {
  if (!time) return ''
  const [hours, minutes] = time.split(':')
  return `${hours % 12 || 12}:${minutes} ${hours >= 12 ? 'PM' : 'AM'}`
}

const ScheduleProductivity = ({
  shift,
  productivityDetails,
  productivityDetailOptions,
  fetchProductivityDetails,
  fetchProductivityDetailOptions,
  storeProductivityDetail,
  updateProductivityDetail,
  removeProductivityDetail,
  scheduleProductivityDetails,
  references,
  fetchReferences,
  can,
  onBack,
}) => {
  const [unsaved, setUnsaved] = useState(false)
  useUnsavedChangesGuard(unsaved, 'Programación del turno')

  return (
    <CCard className="mb-4 p-4 shadow-sm border-0 animate-fade-in">
      <div className="d-flex flex-wrap align-items-center justify-content-between gap-2 mb-4">
        <div className="d-flex">
          <IoMdArrowDropright style={{ color: '#C21111' }} size={32} />
          <div className="d-flex flex-column">
            <span
              className="fw-bold font-montserrat"
              style={{ fontSize: '1.2rem', color: '#0F172A', lineHeight: '1.1' }}
            >
              Programación del turno
            </span>
            <span
              className="font-inter"
              style={{ color: '#64748B', fontSize: '.80rem', fontWeight: 400, marginTop: '2px' }}
            >
              {shift.model?.name} · Turno del {shift.date} de {formatTime(shift.start_time)} a{' '}
              {formatTime(shift.end_time)}
            </span>
          </div>
        </div>
        <CButton
          className="d-flex align-items-center gap-2 font-poppins btn-primary-revolve"
          onClick={() => confirmLeave(unsaved, onBack)}
        >
          <ArrowLeftCircle size={16} /> Volver
        </CButton>
      </div>
      {programsChain(shift.model) ? (
        <ChainSchedule
          key={shift.id}
          shift={shift}
          productivityDetails={productivityDetails}
          productivityDetailOptions={productivityDetailOptions}
          fetchProductivityDetails={fetchProductivityDetails}
          fetchProductivityDetailOptions={fetchProductivityDetailOptions}
          scheduleProductivityDetails={scheduleProductivityDetails}
          references={references}
          fetchReferences={fetchReferences}
          can={can}
          onUnsaved={setUnsaved}
        />
      ) : (
        <ProductivityDetailSchedule
          key={shift.id}
          shift={shift}
          productivityDetails={productivityDetails}
          productivityDetailOptions={productivityDetailOptions}
          fetchProductivityDetails={fetchProductivityDetails}
          fetchProductivityDetailOptions={fetchProductivityDetailOptions}
          storeProductivityDetail={storeProductivityDetail}
          updateProductivityDetail={updateProductivityDetail}
          removeProductivityDetail={removeProductivityDetail}
          references={references}
          fetchReferences={fetchReferences}
          can={can}
          onUnsaved={setUnsaved}
        />
      )}
    </CCard>
  )
}

export default ScheduleProductivity
