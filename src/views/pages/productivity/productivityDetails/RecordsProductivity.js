import { useEffect, useState } from 'react'
import { CButton, CCard } from '@coreui/react'
import { IoMdArrowDropright } from 'react-icons/io'
import { ArrowLeftCircle, CalendarClock, ClipboardList, Workflow } from 'lucide-react'
import { Toast } from '@/components/Toast'
import ModalReprocess from '@/components/ModalReprocess'
import TableSkeleton from '@/components/TableSkeleton'
import useModalPresence from '@/hooks/useModalPresence'
import ProductivityDetailList from './List'
import ProductivityDetailSchedule from './Schedule'

const formatTime = (time) => {
  if (!time) return ''
  const [hours, minutes] = time.split(':')
  return `${hours % 12 || 12}:${minutes} ${hours >= 12 ? 'PM' : 'AM'}`
}

const RecordsProductivity = ({
  shift,
  process,
  productivityDetails,
  productivityDetailOptions,
  fetchProductivityDetails,
  fetchProductivityDetailOptions,
  storeProductivityDetail,
  updateProductivityDetail,
  removeProductivityDetail,
  fetchProductivityDetailReprocesses,
  storeProductivityDetailReprocess,
  removeProductivityDetailReprocess,
  can,
  onBack,
}) => {
  const [view, setView] = useState('records')
  const [version, setVersion] = useState(0)
  const [reprocess, setReprocess] = useState(null)
  const reprocessModal = useModalPresence(reprocess)

  useEffect(() => {
    let active = true
    fetchProductivityDetails(shift.id).catch((error) => {
      if (!active) return
      Toast.fire({
        icon: 'error',
        title:
          Object.values(error?.errors ?? {})?.[0]?.[0] ||
          error?.message ||
          'No se pudo consultar el trabajo del turno',
      })
      onBack()
    })
    return () => {
      active = false
    }
  }, [shift.id, version])

  return (
    <CCard className="mb-4 p-3 p-md-4 shadow-sm border-0 animate-fade-in">
      <div className="list-header mb-3">
        <div className="d-flex align-items-center">
          <IoMdArrowDropright className="text-kanri-red" size={35} />
          <div className="font-montserrat d-flex flex-column lh-1">
            <span className="fw-bold fs-5 font-montserrat">Registros de trabajo</span>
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
      {!productivityDetails ? (
        <TableSkeleton title={false} columns={14} columnWidth={125} />
      ) : (
        <>
          {process?.settings?.productivity_measurement === 'units' && (
            <div className="d-flex flex-wrap gap-2 mb-3">
              <CButton
                size="sm"
                color="secondary"
                variant={view === 'scheduled' ? undefined : 'outline'}
                className="font-inter fw-semibold d-flex align-items-center gap-2"
                onClick={() => setView('scheduled')}
              >
                <CalendarClock size={15} /> Programado
              </CButton>
              <CButton
                size="sm"
                color="secondary"
                variant={view === 'records' ? undefined : 'outline'}
                className="font-inter fw-semibold d-flex align-items-center gap-2"
                onClick={() => setView('records')}
              >
                <ClipboardList size={15} /> Registros de trabajo
              </CButton>
            </div>
          )}
          {view === 'scheduled' ? (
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
          ) : (
            <ProductivityDetailList
              loading={false}
              data={productivityDetails}
              shift={shift}
              onReprocess={process?.settings?.reprocesses ? setReprocess : null}
              canReprocess={can('productivity.reprocess')}
            />
          )}
        </>
      )}
      {reprocessModal && (
        <ModalReprocess
          visible={!!reprocess}
          detail={reprocessModal}
          fetchProductivityDetailReprocesses={fetchProductivityDetailReprocesses}
          storeProductivityDetailReprocess={storeProductivityDetailReprocess}
          removeProductivityDetailReprocess={removeProductivityDetailReprocess}
          onClose={() => setReprocess(null)}
          onChanged={() => setVersion((value) => value + 1)}
        />
      )}
    </CCard>
  )
}

export default RecordsProductivity
