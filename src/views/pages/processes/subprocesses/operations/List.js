import { useState, useRef } from 'react'
import {
  CCard,
  CFormInput,
  CPagination,
  CPaginationItem,
  CFormSelect,
  CButton,
  CSpinner,
} from '@coreui/react'
import AppTooltip from '@/components/AppTooltip'
import ActionSlot from '@/components/ActionSlot'
import AuditTimelineButton from '@/components/AuditTimelineButton'
import ModalQrWorkstation from '@/components/ModalQrWorkstation'
import { IoMdArrowDropright } from 'react-icons/io'
import { useEffect } from 'react'
import {
  Pencil,
  Trash2,
  RotateCcw,
  CirclePlus,
  ChevronsLeft,
  ChevronsRight,
  ChevronLeft,
  ChevronRight,
  ArrowLeftCircle,
  FolderCog,
  QrCode,
  Search,
  FolderOpen,
} from 'lucide-react'
import no_data from '../../../../../assets/images/no-data.png'
import Swal from 'sweetalert2'
import { Toast } from '@/components/Toast'
import { useSelector } from 'react-redux'
import { thStyle } from '@/components/StyleManagementCollection'
import PageSkeleton from '@/components/PageSkeleton'
import DataLoader from '@/components/DataLoader'
import useScrollTopOnPageChange from '@/hooks/useScrollTopOnPageChange'
import SortArrows from '@/components/SortArrows'
import useSortLock from '@/hooks/useSortLock'
import { hasPermission } from '@/utils/permissions'
import { plural } from '@/utils/plural'
import { deactivationNotice } from '@/utils/deactivationNotice'

export const List = ({
  data,
  loading,
  fetchOperations,
  onChangeView,
  deleteOperation,
  restore,
  qr,
  errors,
  subprocess,
}) => {
  const user_active = useSelector((state) => state.user)
  const [qrModal, setQrModal] = useState({ visible: false, loading: false, data: null })

  const handleGenerateQr = async (id) => {
    setQrModal({ visible: true, loading: true, data: null })
    try {
      const response = await qr(id)
      setQrModal({ visible: true, loading: false, data: response.data })
    } catch (error) {
      setQrModal({ visible: false, loading: false, data: null })
      Toast.fire({
        icon: 'error',
        title: error?.errors?.id?.[0] || error?.message || 'No se pudo generar el código QR',
      })
    }
  }
  const [params, setParams] = useState({
    search: '',
    per_page: 10,
    page: 1,
    column: 'id',
    dir: 'asc',
    with_trashed: true,
  })
  useScrollTopOnPageChange(params.page, data?.meta?.pagination?.current_page)
  const [searchInput, setSearchInput] = useState('')
  const [searched, setSearched] = useState('')
  const searchRequest = useRef(0)
  const { sorting, startSort, endSort } = useSortLock(params)

  useEffect(() => {
    const handler = setTimeout(() => {
      const request = ++searchRequest.current
      const currentParams = { ...params, search: searchInput }
      subprocess &&
        Promise.resolve(fetchOperations(subprocess?.id, currentParams)).finally(() => {
          if (request !== searchRequest.current) return
          setSearched(currentParams.search)
          endSort(currentParams)
        })
    }, 500)
    return () => clearTimeout(handler)
  }, [params.page, subprocess.id, params.per_page, params.column, params.dir, params.search])

  useEffect(() => {
    if (Object.keys(errors).length !== 0) {
      Toast.fire({
        icon: 'error',
        title: errors.message,
      })
    }
  }, [errors])

  const handleConfirmDelete = (operation) => {
    Swal.fire({
      title: '<span class="font-montserrat fw-bold swal-title-text">Desactivar Operación</span>',
      html: `
        <div class="font-inter swal-body-text">
          Estás a punto de desactivar la operación <strong>${operation.name}</strong>.<br/>
          ${deactivationNotice({ previous: operation.before_operations })}
          <div class="mt-2 swal-emphasis">¿Deseas continuar?</div>
        </div>`,
      icon: 'warning',
      iconColor: '#f0dc2b',
      showCancelButton: true,
      buttonsStyling: false,
      customClass: {
        confirmButton: 'btn btn-danger px-4 py-2 mx-2 shadow-sm fw-bold font-poppins text-white',
        cancelButton: 'btn btn-light px-4 py-2 mx-2 shadow-sm fw-bold font-poppins',
        popup: 'rounded-4 border-0 shadow-lg',
      },
      confirmButtonText: 'Sí, desactivar',
      cancelButtonText: 'Cancelar',
      reverseButtons: true,
      backdrop: `rgba(0,0,10,0.4)`,
    }).then(async (result) => {
      if (result.isConfirmed) {
        try {
          await deleteOperation(operation.id)
          fetchOperations(subprocess?.id, params)
          Toast.fire({
            icon: 'success',
            title: 'Operación desactivada con éxito',
          })
        } catch (error) {
          console.error(error)
        }
      } else {
        Toast.fire({
          icon: 'info',
          title: 'Acción cancelada',
        })
      }
    })
  }

  const handleConfirmRestore = (operation) => {
    Swal.fire({
      title: '<span class="font-montserrat fw-bold swal-title-text">Activar Operación</span>',
      html: `
        <div class="font-inter swal-body-text">
          Estás a punto de activar la operación <strong>${operation.name}</strong>.<br/>
          <div class="mt-2 swal-emphasis">¿Deseas continuar?</div>
        </div>`,
      icon: 'warning',
      iconColor: '#f0dc2b',
      showCancelButton: true,
      buttonsStyling: false,
      customClass: {
        confirmButton: 'btn btn-success px-4 py-2 mx-2 shadow-sm fw-bold font-poppins text-white',
        cancelButton: 'btn btn-light px-4 py-2 mx-2 shadow-sm fw-bold font-poppins',
        popup: 'rounded-4 border-0 shadow-lg',
      },
      confirmButtonText: 'Sí, activar',
      cancelButtonText: 'Cancelar',
      reverseButtons: true,
      backdrop: `rgba(0,0,10,0.4)`,
    }).then(async (result) => {
      if (result.isConfirmed) {
        try {
          await restore(operation.id)
          fetchOperations(subprocess?.id, params)
          Toast.fire({
            icon: 'success',
            title: 'Operación activada con éxito',
          })
        } catch (error) {
          console.error(error)
        }
      } else {
        Toast.fire({
          icon: 'info',
          title: 'Acción cancelada',
        })
      }
    })
  }

  const names = (items) => (items ?? []).map((item) => item.name).join(', ')

  const formattedData = data?.operations?.map((operation) => {
    return {
      ...operation,
      description: operation.description || '-',
      next: names(operation.after_operations) || '-',
      back: names(operation.before_operations) || '-',
      acciones: (
        <div className="d-flex gap-2 justify-content-center">
          <AuditTimelineButton
            permission="workflow.processes.subprocesses.operations.audit"
            disabled={!operation.has_audits}
            onClick={() =>
              onChangeView({
                name: 'timeline',
                title: 'Historial de cambios',
                operation: operation,
              })
            }
          />
          <ActionSlot show={!operation.deleted_at}>
            <AppTooltip content="Editar" placement="top">
              <button
                className="action-btn edit-btn"
                disabled={
                  !hasPermission(
                    user_active,
                    'workflow.processes.subprocesses.operations.update',
                  ) ||
                  !hasPermission(user_active, 'workflow.processes.subprocesses.operations.find')
                }
                onClick={() =>
                  onChangeView({
                    name: 'edit',
                    title: 'Editar Operación',
                    operation: operation,
                  })
                }
              >
                <Pencil size={18} strokeWidth={1.5} />
              </button>
            </AppTooltip>
          </ActionSlot>
          <ActionSlot show={operation.deleted_at === null}>
            <AppTooltip content="Desactivar" placement="top">
              <button
                className="action-btn delete-btn"
                disabled={
                  !hasPermission(user_active, 'workflow.processes.subprocesses.operations.delete')
                }
                onClick={() => handleConfirmDelete(operation)}
              >
                <Trash2 size={18} strokeWidth={1.5} />
              </button>
            </AppTooltip>
          </ActionSlot>
          <ActionSlot show={operation.deleted_at !== null}>
            <AppTooltip content="Activar" placement="top">
              <button
                className="action-btn restore-btn"
                disabled={
                  !hasPermission(user_active, 'workflow.processes.subprocesses.operations.restore')
                }
                onClick={() => handleConfirmRestore(operation)}
              >
                <RotateCcw size={18} strokeWidth={1.5} />
              </button>
            </AppTooltip>
          </ActionSlot>
          <ActionSlot show={!operation.deleted_at}>
            <AppTooltip content="Configuraciones" placement="top">
              <button
                className="action-btn show-btn"
                disabled={
                  !hasPermission(user_active, 'workflow.processes.subprocesses.operations.settings')
                }
                onClick={() =>
                  onChangeView({
                    name: 'settings',
                    title: 'Configurar Operación',
                    operation: operation,
                  })
                }
              >
                <FolderCog size={18} strokeWidth={1.5} />
              </button>
            </AppTooltip>
          </ActionSlot>
          <ActionSlot show={!operation.deleted_at}>
            <AppTooltip content="Generar QR" placement="top">
              <button className="action-btn qr-btn" onClick={() => handleGenerateQr(operation.id)}>
                <QrCode size={18} strokeWidth={1.5} />
              </button>
            </AppTooltip>
          </ActionSlot>
        </div>
      ),
    }
  })

  const handleSort = (column) => {
    if (sorting) return
    startSort()
    setParams((prev) => ({
      ...prev,
      column: column,
      dir: prev.column === column && prev.dir === 'asc' ? 'desc' : 'asc',
    }))
  }

  const columns = [
    {
      key: 'id',
      label: (
        <div className="sortable-header sortable-header-arrows" onClick={() => handleSort('id')}>
          #<SortArrows active={params.column === 'id'} dir={params.dir} />
        </div>
      ),
    },
    {
      key: 'name',
      label: (
        <div className="sortable-header sortable-header-arrows" onClick={() => handleSort('name')}>
          Nombre
          <SortArrows active={params.column === 'name'} dir={params.dir} />
        </div>
      ),
    },
    {
      key: 'description',
      label: (
        <div
          className="sortable-header sortable-header-arrows"
          onClick={() => handleSort('description')}
        >
          Descripción
          <SortArrows active={params.column === 'description'} dir={params.dir} />
        </div>
      ),
    },
    ...(subprocess?.settings?.operation_flow === 'sequence'
      ? [
          {
            key: 'next',
            label: <div className="sortable-header text-center">Operación Siguiente</div>,
          },
          {
            key: 'back',
            label: <div className="sortable-header text-center">Operación Anterior</div>,
          },
        ]
      : []),
    {
      key: 'acciones',
      label: <div className="sortable-header text-center">Acciones </div>,
    },
  ]

  const totalPages = Math.max(
    1,
    Math.ceil((data?.meta?.pagination?.total || 0) / Number(params.per_page)),
  )
  const currentPage = params.page

  const getPages = () => {
    const pages = []
    const maxVisible = 5

    let start = Math.max(1, currentPage - Math.floor(maxVisible / 2))
    let end = start + maxVisible - 1

    if (end > totalPages) {
      end = totalPages
      start = Math.max(1, end - maxVisible + 1)
    }

    for (let i = start; i <= end; i++) {
      pages.push(i)
    }

    return { pages, start, end }
  }

  const { pages, start, end } = getPages()

  if (!subprocess?.id) {
    return <PageSkeleton />
  }

  return (
    <>
      <CCard className="mb-4 p-3 p-md-4 shadow-sm border-0">
        <div className="list-header mb-3">
          <div className="d-flex align-items-center">
            <IoMdArrowDropright className="text-kanri-red" size={35} />
            <div className="font-montserrat d-flex flex-column lh-1">
              <span className="fw-bold fs-5 font-montserrat">Operaciones</span>
              <span className="list-parent-label">
                <FolderOpen size={13} />
                Subproceso: <strong>{subprocess.name}</strong>
              </span>
            </div>
          </div>
          <div className="list-header-controls">
            <CButton
              className="d-flex align-items-center gap-2 font-poppins btn-primary-revolve list-header-action"
              onClick={() => {
                onChangeView({ name: 'back', title: 'Listar Subprocesos' })
              }}
            >
              <ArrowLeftCircle size={16} />
              <span>Volver</span>
            </CButton>
            <CButton
              variant="outline"
              className="font-poppins btn-primary-dark d-flex align-items-center gap-2 list-header-action"
              disabled={
                !hasPermission(user_active, 'workflow.processes.subprocesses.operations.store')
              }
              onClick={() => onChangeView({ name: 'create', title: 'Crear Operación' })}
            >
              <CirclePlus size={18} />
              <span>Agregar Operación</span>
            </CButton>
          </div>
        </div>
        <div className="list-summary">
          <div className="list-header-search">
            <Search size={15} className="list-header-search-icon" />
            <CFormInput
              className="font-inter"
              placeholder="Buscar operación..."
              value={searchInput}
              onChange={(e) => {
                const search = e.target.value.toUpperCase()
                setSearchInput(search)
                setParams((prev) => ({ ...prev, search, page: 1 }))
              }}
            />
            {searchInput !== searched && (
              <CSpinner size="sm" className="list-header-search-spinner" />
            )}
          </div>
          <small className="text-muted font-inter list-summary-legend">
            {sorting && <CSpinner size="sm" className="list-header-legend-spinner" />}
            {data?.meta?.pagination?.total
              ? `Mostrando ${(currentPage - 1) * Number(params.per_page) + 1}–${Math.min(
                  currentPage * Number(params.per_page),
                  data.meta.pagination.total,
                )} de ${data.meta.pagination.total} ${plural(data.meta.pagination.total, 'operación', 'operaciones')}`
              : 'Sin registros'}
          </small>
        </div>
        <div className="bg-white border rounded-3 overflow-hidden border-kanri mb-4">
          <div className="table-responsive">
            <table className="table table-hover align-middle mb-0 text-center font-inter grid-table-management">
              <thead>
                <tr className="font-poppins">
                  {columns.map((col) => (
                    <th
                      key={col.key}
                      className="text-center align-middle text-uppercase"
                      style={thStyle}
                    >
                      {col.label}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {loading ? (
                  <tr>
                    <td colSpan="5" className="py-5 border-0">
                      <DataLoader />
                    </td>
                  </tr>
                ) : formattedData?.length > 0 ? (
                  formattedData.map((item, index) => (
                    <tr
                      key={item.id}
                      className="list-row-fade"
                      style={{ animationDelay: `${Math.min(index, 15) * 25}ms` }}
                    >
                      {columns.map((col) => (
                        <td key={col.key} className="table-cell text-center">
                          {item[col.key]}
                        </td>
                      ))}
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan={columns.length} className="text-muted p-4">
                      <img src={no_data} className="img-fluid empty-state-img" />
                      <br />
                      No hay datos para mostrar
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>

        <div className="list-footer font-poppins">
          <div className="d-flex align-items-center gap-2 text-muted small">
            Ver
            <CFormSelect
              className="per-page-select"
              size="sm"
              value={params.per_page}
              onChange={(e) => setParams({ ...params, per_page: e.target.value, page: 1 })}
            >
              <option value="10">10</option>
              <option value="50">50</option>
              <option value="100">100</option>
            </CFormSelect>
            registros por página
          </div>
          <div className="d-flex align-items-center gap-2">
            {data?.meta?.pagination &&
              (Number(params.page) !== Number(data?.meta?.pagination.current_page) ||
                Number(params.per_page) !== Number(data?.meta?.pagination.per_page)) && (
                <CSpinner size="sm" className="list-footer-spinner" />
              )}
            <CPagination size="sm" aria-label="Navegación de páginas">
              <CPaginationItem
                aria-label="Primera página"
                disabled={currentPage === 1}
                onClick={() => setParams((prev) => ({ ...prev, page: 1 }))}
              >
                <ChevronsLeft size={14} />
              </CPaginationItem>
              <CPaginationItem
                aria-label="Página anterior"
                disabled={currentPage === 1}
                onClick={() => setParams((prev) => ({ ...prev, page: prev.page - 1 }))}
              >
                <ChevronLeft size={14} />
              </CPaginationItem>
              {start > 1 && <CPaginationItem disabled>...</CPaginationItem>}
              {pages.map((p) => (
                <CPaginationItem
                  className="cursor-pointer"
                  key={p}
                  aria-label={`Página ${p}`}
                  active={p === currentPage}
                  onClick={() => setParams((prev) => ({ ...prev, page: p }))}
                >
                  {p}
                </CPaginationItem>
              ))}
              {end < totalPages && <CPaginationItem disabled>...</CPaginationItem>}
              <CPaginationItem
                aria-label="Página siguiente"
                disabled={currentPage === totalPages}
                onClick={() => setParams((prev) => ({ ...prev, page: prev.page + 1 }))}
              >
                <ChevronRight size={14} />
              </CPaginationItem>
              <CPaginationItem
                aria-label="Última página"
                disabled={currentPage === totalPages}
                onClick={() => setParams((prev) => ({ ...prev, page: totalPages }))}
              >
                <ChevronsRight size={14} />
              </CPaginationItem>
            </CPagination>
          </div>
        </div>
      </CCard>
      <ModalQrWorkstation
        visible={qrModal.visible}
        loading={qrModal.loading}
        data={qrModal.data}
        onClose={() => setQrModal({ visible: false, loading: false, data: null })}
      />
    </>
  )
}

export default List
