import { useEffect, useState } from 'react'
import { CButton, CCard, CFormSelect, CPagination, CPaginationItem } from '@coreui/react'
import { IoMdArrowDropright } from 'react-icons/io'
import {
  ArrowLeftCircle,
  CalendarClock,
  ChevronLeft,
  ChevronRight,
  ChevronsLeft,
  ChevronsRight,
  Workflow,
} from 'lucide-react'
import { Toast } from '@/components/Toast'
import ModalReprocess from '@/components/ModalReprocess'
import TableSkeleton from '@/components/TableSkeleton'
import useModalPresence from '@/hooks/useModalPresence'
import ProductivityDetailList from './List'
import { plural } from '@/utils/plural'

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
  const [version, setVersion] = useState(0)
  const [reprocess, setReprocess] = useState(null)
  const reprocessModal = useModalPresence(reprocess)
  const [page, setPage] = useState(1)
  const [perPage, setPerPage] = useState(10)

  const records = productivityDetails?.productivity_details ?? []
  const pagination = productivityDetails?.meta?.pagination
  const total = Number(pagination?.total ?? records.length)
  const totalPages = Math.max(1, Number(pagination?.total_pages ?? 1))
  const currentPage = Math.min(page, totalPages)
  const from = (currentPage - 1) * perPage
  let start = Math.max(1, currentPage - 2)
  const end = Math.min(totalPages, start + 4)
  start = Math.max(1, end - 4)
  const pages = Array.from({ length: end - start + 1 }, (_, index) => start + index)

  useEffect(() => {
    let active = true
    fetchProductivityDetails(shift.id, { page: currentPage, per_page: perPage }).catch((error) => {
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
  }, [shift.id, version, currentPage, perPage])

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
          <div className="d-flex justify-content-end mb-2">
            <small className="text-muted font-inter">
              {total
                ? `Mostrando ${from + 1}–${Math.min(from + perPage, total)} de ${total} ${plural(total, 'registro', 'registros')}`
                : 'Sin registros'}
            </small>
          </div>
          <ProductivityDetailList
            loading={false}
            data={productivityDetails}
            shift={shift}
            onReprocess={process?.settings?.reprocesses ? setReprocess : null}
            canReprocess={can('productivity.reprocess')}
          />
          <div className="list-footer font-poppins">
            <div className="d-flex align-items-center gap-2 text-muted small">
              Ver
              <CFormSelect
                className="per-page-select"
                size="sm"
                value={perPage}
                onChange={(e) => {
                  setPerPage(Number(e.target.value))
                  setPage(1)
                }}
              >
                <option value="10">10</option>
                <option value="50">50</option>
                <option value="100">100</option>
              </CFormSelect>
              registros por página
            </div>
            <CPagination size="sm" aria-label="Navegación de páginas" className="mb-0">
              <CPaginationItem
                aria-label="Primera página"
                disabled={currentPage === 1}
                onClick={() => setPage(1)}
              >
                <ChevronsLeft size={14} />
              </CPaginationItem>
              <CPaginationItem
                aria-label="Página anterior"
                disabled={currentPage === 1}
                onClick={() => setPage(currentPage - 1)}
              >
                <ChevronLeft size={14} />
              </CPaginationItem>
              {start > 1 && <CPaginationItem disabled>...</CPaginationItem>}
              {pages.map((item) => (
                <CPaginationItem
                  className="cursor-pointer"
                  key={item}
                  aria-label={`Página ${item}`}
                  active={item === currentPage}
                  onClick={() => setPage(item)}
                >
                  {item}
                </CPaginationItem>
              ))}
              {end < totalPages && <CPaginationItem disabled>...</CPaginationItem>}
              <CPaginationItem
                aria-label="Página siguiente"
                disabled={currentPage === totalPages}
                onClick={() => setPage(currentPage + 1)}
              >
                <ChevronRight size={14} />
              </CPaginationItem>
              <CPaginationItem
                aria-label="Última página"
                disabled={currentPage === totalPages}
                onClick={() => setPage(totalPages)}
              >
                <ChevronsRight size={14} />
              </CPaginationItem>
            </CPagination>
          </div>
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
