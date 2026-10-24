import { useState } from 'react'
import {
  CCard,
  CTable,
  CFormInput,
  CPagination,
  CPaginationItem,
  CFormSelect,
  CRow,
  CCol,
  CButton,
} from '@coreui/react'
import AppTooltip from '@/components/AppTooltip'
import ModalQrWorkstation from '@/components/ModalQrWorkstation'
import { IoMdArrowDropright } from 'react-icons/io'
import { useEffect } from 'react'
import {
  Pencil,
  Trash2,
  RotateCcw,
  ChevronUp,
  ChevronDown,
  CirclePlus,
  ChevronsLeft,
  ChevronsRight,
  ChevronLeft,
  ChevronRight,
  FileText,
  ListTree,
  FolderCog,
  QrCode,
} from 'lucide-react'
import no_data from '../../../assets/images/no-data.png'
import Swal from 'sweetalert2'
import { Toast } from '@/components/Toast'
import { useSelector } from 'react-redux'

export const List = ({
  data,
  loading,
  fetchProcesses,
  onChangeView,
  deleteProcess,
  restore,
  qr,
  errors,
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
  const [searchInput, setSearchInput] = useState('')

  useEffect(() => {
    const handler = setTimeout(() => {
      const currentParams = { ...params, search: searchInput }
      fetchProcesses(currentParams)
    }, 500)
    return () => clearTimeout(handler)
  }, [params.page, params.per_page, params.column, params.dir, params.search])

  useEffect(() => {
    const handler = setTimeout(() => {
      setParams((prev) => ({
        ...prev,
        search: searchInput,
        page: 1,
      }))
    }, 500)

    return () => clearTimeout(handler)
  }, [searchInput])

  useEffect(() => {
    if (Object.keys(errors).length !== 0) {
      Toast.fire({
        icon: 'error',
        title: errors.message,
      })
    }
  }, [errors])

  const handleConfirmDelete = (process) => {
    Swal.fire({
      title: '<span class="font-montserrat fw-bold swal-title-text">Desactivar Proceso</span>',
      html: `
        <div class="font-inter swal-body-text">
          Estás a punto de desactivar el proceso <strong>${process.name}</strong>.<br/>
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
      cancelButtonText: 'No, cancelar',
      reverseButtons: true,
      backdrop: `rgba(0,0,10,0.4)`,
    }).then(async (result) => {
      if (result.isConfirmed) {
        try {
          await deleteProcess(process.id)
          fetchProcesses(params)
          Toast.fire({
            icon: 'success',
            title: 'Proceso desactivado con exito',
          })
        } catch (error) {
          console.error(error)
        }
      } else {
        Toast.fire({
          icon: 'error',
          title: 'Acción cancelada',
        })
      }
    })
  }

  const handleConfirmRestore = (process) => {
    Swal.fire({
      title: '<span class="font-montserrat fw-bold swal-title-text">Activar Proceso</span>',
      html: `
        <div class="font-inter swal-body-text">
          Estás a punto de activar el proceso <strong>${process.name}</strong>.<br/>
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
      cancelButtonText: 'No, cancelar',
      reverseButtons: true,
      backdrop: `rgba(0,0,10,0.4)`,
    }).then(async (result) => {
      if (result.isConfirmed) {
        try {
          await restore(process.id)
          fetchProcesses(params)
          Toast.fire({
            icon: 'success',
            title: 'Proceso activado con exito',
          })
        } catch (error) {
          console.error(error)
        }
      } else {
        Toast.fire({
          icon: 'error',
          title: 'Acción cancelada',
        })
      }
    })
  }

  const names = (data) => {
    return data.map((m) => m.name).join(', ')
  }

  const formattedData = data?.processes?.map((process) => {
    return {
      ...process,
      description: process.description || '-',
      next: names(process.after_processes) || '-',
      back: names(process.before_processes) || '-',
      in_technical_sheet: process.settings.in_technical_sheet ? 'Si' : 'No' || '-',
      acciones: (
        <div className="d-flex gap-2 justify-content-center">
          <AppTooltip content="Editar" placement="top">
            <button
              className="action-btn edit-btn"
              disabled={
                !!process.deleted_at ||
                !user_active?.permissions.some((p) => p.name === 'workflow.processes.update') ||
                !user_active?.permissions.some((p) => p.name === 'workflow.processes.find')
              }
              onClick={() =>
                onChangeView({ name: 'edit', title: 'Editar Proceso', process: process })
              }
            >
              <Pencil size={18} strokeWidth={1.5} />
            </button>
          </AppTooltip>
          <AppTooltip content="Gestionar Subprocesos" placement="top">
            <button
              className="action-btn permisos-btn"
              disabled={
                !process.settings['subprocesses'] ||
                !user_active?.permissions.some(
                  (p) => p.name === 'workflow.processes.subprocesses.all',
                )
              }
              onClick={() => onChangeView({ name: 'show', title: 'Subprocesos', process: process })}
            >
              <ListTree size={18} strokeWidth={1.5} />
            </button>
          </AppTooltip>
          {process.deleted_at === null ? (
            <AppTooltip content="Desactivar" placement="top">
              <button
                className="action-btn delete-btn"
                disabled={
                  !user_active?.permissions.some((p) => p.name === 'workflow.processes.delete')
                }
                onClick={() => handleConfirmDelete(process)}
              >
                <Trash2 size={18} strokeWidth={1.5} />
              </button>
            </AppTooltip>
          ) : (
            <AppTooltip content="Activar" placement="top">
              <button
                className="action-btn restore-btn"
                disabled={
                  !user_active?.permissions.some((p) => p.name === 'workflow.processes.restore')
                }
                onClick={() => handleConfirmRestore(process)}
              >
                <RotateCcw size={18} strokeWidth={1.5} />
              </button>
            </AppTooltip>
          )}
          <AppTooltip content="Configuraciones" placement="top">
            <button
              className="action-btn show-btn"
              disabled={
                !user_active?.permissions.some((p) => p.name === 'workflow.processes.settings')
              }
              onClick={() =>
                onChangeView({ name: 'settings', title: 'Configurar Proceso', process: process })
              }
            >
              <FolderCog size={18} strokeWidth={1.5} />
            </button>
          </AppTooltip>
          {!process.subprocesses?.length && (
            <AppTooltip content="Generar QR" placement="top">
              <button
                className="action-btn qr-btn"
                disabled={!!process.deleted_at}
                onClick={() => handleGenerateQr(process.id)}
              >
                <QrCode size={18} strokeWidth={1.5} />
              </button>
            </AppTooltip>
          )}
        </div>
      ),
    }
  })

  const handleSort = (column) => {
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
        <div className="sortable-header text-center" onClick={() => handleSort('id')}>
          #
          {params.column === 'id' &&
            (params.dir === 'asc' ? <ChevronUp size={14} /> : <ChevronDown size={14} />)}
        </div>
      ),
    },
    {
      key: 'name',
      label: (
        <div className="sortable-header text-center" onClick={() => handleSort('name')}>
          Nombre
          {params.column === 'name' &&
            (params.dir === 'asc' ? <ChevronUp size={14} /> : <ChevronDown size={14} />)}
        </div>
      ),
    },
    {
      key: 'description',
      label: (
        <div className="sortable-header text-center" onClick={() => handleSort('description')}>
          Descripción
          {params.column === 'description' &&
            (params.dir === 'asc' ? <ChevronUp size={14} /> : <ChevronDown size={14} />)}
        </div>
      ),
    },
    {
      key: 'next',
      label: <div className="sortable-header text-center">Proceso Siguiente</div>,
    },
    {
      key: 'back',
      label: <div className="sortable-header text-center">Proceso Anterior</div>,
    },
    {
      key: 'acciones',
      label: <div className="sortable-header text-center">Acciones</div>,
    },
  ]

  const totalPages = data?.meta?.pagination?.total_pages || 1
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

  return (
    <CCard className="mb-4 p-3 p-md-4 shadow-sm border-0 animate-fade-in">
      <div className="d-flex align-items-center mb-3">
        <IoMdArrowDropright className="text-kanri-red" size={35} />
        <span className="fw-bold fs-5 font-montserrat">Procesos</span>
      </div>
      <div className="page-toolbar mb-4">
        <div className="page-toolbar-search">
          <CFormInput
            className="custom-input font-inter"
            placeholder="Buscar proceso..."
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
          />
        </div>
        <CButton
          variant="outline"
          className="me-md-2 font-poppins btn-primary-dark"
          disabled={!user_active?.permissions.some((p) => p.name === 'workflow.processes.store')}
          onClick={() => onChangeView({ name: 'create', title: 'Crear Proceso' })}
        >
          <CirclePlus /> Agregar Proceso
        </CButton>
      </div>

      <CTable hover responsive align="middle" className="text-center font-inter">
        <thead>
          <tr>
            {columns.map((col) => (
              <th key={col.key}>{col.label}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {loading ? (
            <tr>
              <td colSpan="7" className="py-5 border-0">
                <div className="d-flex flex-column align-items-center justify-content-center">
                  <div className="data-loader-container mb-3">
                    <div className="radar-circle"></div>
                    <div className="radar-scanner"></div>
                    <FileText size={30} className="text-primary radar-icon" />
                  </div>
                  <div className="loader-text-wrapper">
                    <span className="loader-text">Cargando Datos...</span>
                  </div>
                  <div className="loader-dots">
                    <span></span>
                    <span></span>
                    <span></span>
                  </div>
                </div>
              </td>
            </tr>
          ) : formattedData?.length > 0 ? (
            formattedData.map((item, index) => (
              <tr key={index}>
                {columns.map((col) => (
                  <td key={col.key}>{item[col.key]}</td>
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
      </CTable>

      <CRow className="align-items-center">
        <CCol xs={12} md={4}>
          <div className="d-flex align-items-center justify-content-center justify-content-md-start gap-2 text-muted small font-poppins">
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
        </CCol>

        <CCol
          xs={12}
          md={8}
          className="d-flex justify-content-center justify-content-md-end mt-3 mt-md-0 font-poppins"
        >
          <CPagination size="sm" aria-label="Navegación de páginas">
            <CPaginationItem
              disabled={currentPage === 1}
              onClick={() => setParams((prev) => ({ ...prev, page: 1 }))}
            >
              <ChevronsLeft size={14} />
            </CPaginationItem>
            <CPaginationItem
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
                active={p === currentPage}
                onClick={() => setParams((prev) => ({ ...prev, page: p }))}
              >
                {p}
              </CPaginationItem>
            ))}
            {end < totalPages && <CPaginationItem disabled>...</CPaginationItem>}
            <CPaginationItem
              disabled={currentPage === totalPages}
              onClick={() => setParams((prev) => ({ ...prev, page: prev.page + 1 }))}
            >
              <ChevronRight size={14} />
            </CPaginationItem>
            <CPaginationItem
              disabled={currentPage === totalPages}
              onClick={() => setParams((prev) => ({ ...prev, page: totalPages }))}
            >
              <ChevronsRight size={14} />
            </CPaginationItem>
          </CPagination>
        </CCol>
      </CRow>
      <ModalQrWorkstation
        visible={qrModal.visible}
        loading={qrModal.loading}
        data={qrModal.data}
        onClose={() => setQrModal({ visible: false, loading: false, data: null })}
      />
    </CCard>
  )
}

export default List
