import { useState, useRef } from 'react'
import {
  CCard,
  CFormInput,
  CPagination,
  CPaginationItem,
  CFormSelect,
  CButton,
  CModal,
  CModalTitle,
  CModalBody,
  CModalFooter,
  CSpinner,
} from '@coreui/react'
import AppTooltip from '@/components/AppTooltip'
import ActionSlot from '@/components/ActionSlot'
import AuditTimelineButton from '@/components/AuditTimelineButton'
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
  FolderCog,
  ListTree,
  ArrowUpToLine,
  ArrowDownFromLine,
  Upload,
  Search,
} from 'lucide-react'
import no_data from '../../../assets/images/no-data.png'
import Swal from 'sweetalert2'
import { Toast } from '@/components/Toast'
import { useSelector } from 'react-redux'
import { thStyle } from '@/components/StyleManagementCollection'
import DataLoader from '@/components/DataLoader'
import useScrollTopOnPageChange from '@/hooks/useScrollTopOnPageChange'
import SortArrows from '@/components/SortArrows'
import useSortLock from '@/hooks/useSortLock'
import { hasPermission } from '@/utils/permissions'
import { plural } from '@/utils/plural'
import ModalHeader from '@/components/ModalHeader'
import { API_URL } from '@/base'

export const List = ({
  data,
  loading,
  fetchSupplyTypes,
  onChangeView,
  deleteSupplyType,
  restore,
  generateExcel,
  importExcel,
  errors,
}) => {
  const [modalUpload, setModalUpload] = useState(false)
  const [file, setFile] = useState(null)
  const [importError, setImportError] = useState(null)
  const [downloadingId, setDownloadingId] = useState(null)
  const [supplyTypeSeleted, setSupplyTypeSelected] = useState(null)
  const user_active = useSelector((state) => state.user)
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
      Promise.resolve(fetchSupplyTypes(currentParams)).finally(() => {
        if (request !== searchRequest.current) return
        setSearched(currentParams.search)
        endSort(currentParams)
      })
    }, 500)

    return () => clearTimeout(handler)
  }, [params.page, params.per_page, params.column, params.dir, params.search])

  useEffect(() => {
    if (errors && Object.keys(errors).length !== 0) {
      Toast.fire({
        icon: 'error',
        title: errors.message,
      })
    }
  }, [errors])

  const handleConfirmDelete = (supply_type) => {
    Swal.fire({
      title:
        '<span class="font-montserrat fw-bold swal-title-text">Desactivar Tipo de Insumo</span>',
      html: `
        <div class="font-inter swal-body-text">
          Estás a punto de desactivar el tipo de insumo <strong>${supply_type.name}</strong>.<br/>
          ${
            supply_type.active_supplies > 0
              ? `<div class="mt-2">${supply_type.active_supplies === 1 ? 'Se desactivará también su insumo activo.' : `Se desactivarán también sus ${supply_type.active_supplies} insumos activos.`}</div>`
              : ''
          }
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
          await deleteSupplyType(supply_type.id)
          fetchSupplyTypes(params)
          Toast.fire({
            icon: 'success',
            title: 'Tipo de Insumo desactivado con éxito',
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

  const handleConfirmRestore = (supply_type) => {
    Swal.fire({
      title: '<span class="font-montserrat fw-bold swal-title-text">Activar Tipo de Insumo</span>',
      html: `
        <div class="font-inter swal-body-text">
          Estás a punto de activar el tipo de insumo <strong>${supply_type.name}</strong>.<br/>
          ${
            supply_type.restorable_supplies > 0
              ? `<div class="mt-2">${supply_type.restorable_supplies === 1 ? 'Se activará también su insumo.' : `Se activarán también sus ${supply_type.restorable_supplies} insumos.`}</div>`
              : ''
          }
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
          await restore(supply_type.id)
          fetchSupplyTypes(params)
          Toast.fire({
            icon: 'success',
            title: 'Tipo de Insumo activado con éxito',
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

  const importIssues = (error) => {
    const form = supplyTypeSeleted?.settings?.form ?? []
    const labels = { name: 'Nombre', description: 'Descripción', supplies: 'Insumos' }
    const rows = []
    Object.entries(error?.errors ?? {}).forEach(([key, messages]) => {
      const match = key.match(/^supplies\.(\d+)\.(.+)$/)
      const path = match ? match[2].replace(/^(class|settings\.values)\./, '') : key
      const field = path.split('.')[0]
      rows.push({
        row: match ? Number(match[1]) + 2 : null,
        field: labels[field] ?? form.find((column) => column.field === field)?.label ?? field,
        messages: [].concat(messages),
      })
    })
    return rows
  }

  const handleImportExcel = async (file, supply_type) => {
    try {
      await importExcel(file, supply_type.id)
      Toast.fire({
        icon: 'success',
        title: 'Datos cargados con éxito',
      })
      setModalUpload(false)
      setFile(null)
      setImportError(null)
    } catch (error) {
      if (error?.offline) return
      setImportError(error)
    }
  }

  const handleDownload = async (supply_type) => {
    setDownloadingId(supply_type.id)
    Toast.fire({
      icon: 'info',
      title: 'Generando el archivo, esto puede tardar…',
      timer: 0,
      timerProgressBar: false,
    })
    try {
      await generateExcel(supply_type.id, supply_type.name)
      Swal.close()
      Toast.fire({ icon: 'success', title: 'Archivo descargado con éxito' })
    } catch (error) {
      Swal.close()
      Toast.fire({
        icon: 'error',
        title: 'No se pudo generar el archivo. Inténtalo de nuevo.',
      })
    } finally {
      setDownloadingId(null)
    }
  }

  const onlyFileError =
    Object.keys(importError?.errors ?? {}).length === 1 && Boolean(importError?.errors?.file)

  const closeUpload = () => {
    setModalUpload(false)
    setImportError(null)
  }

  const reportUrl = (path) => `${API_URL.replace(/\/api\/?$/, '')}/storage/${path}`

  const formattedData = data?.supply_types?.map((supply_type) => {
    return {
      ...supply_type,
      description: supply_type.description || '-',
      acciones: (
        <div className="d-flex gap-2 justify-content-center">
          <AuditTimelineButton
            permission="supply_types.audit"
            disabled={!supply_type.has_audits}
            onClick={() =>
              onChangeView({
                name: 'timeline',
                title: 'Historial de cambios',
                supply_type: supply_type,
              })
            }
          />
          <ActionSlot show={!supply_type.deleted_at}>
            <AppTooltip content="Editar" placement="top">
              <button
                className="action-btn edit-btn"
                disabled={
                  !hasPermission(user_active, 'supply_types.find') ||
                  !hasPermission(user_active, 'supply_types.update')
                }
                onClick={() =>
                  onChangeView({
                    name: 'edit',
                    title: 'Editar Tipo de Insumo',
                    supply_type: supply_type,
                  })
                }
              >
                <Pencil size={18} strokeWidth={1.5} />
              </button>
            </AppTooltip>
          </ActionSlot>
          {supply_type.settings['has_supplies'] && !supply_type.deleted_at && (
            <AppTooltip content="Gestionar Insumos" placement="top">
              <button
                className="action-btn permisos-btn"
                disabled={!hasPermission(user_active, 'supply_types.supplies.all')}
                onClick={() =>
                  onChangeView({ name: 'show', title: 'Insumos', supply_type: supply_type })
                }
              >
                <ListTree size={18} strokeWidth={1.5} />
              </button>
            </AppTooltip>
          )}
          <ActionSlot show={!supply_type.deleted_at}>
            <AppTooltip content="Configuraciones" placement="top">
              <button
                className="action-btn show-btn"
                disabled={!hasPermission(user_active, 'supply_types.settings')}
                onClick={() =>
                  onChangeView({
                    name: 'settings',
                    title: 'Configurar Tipo de Insumo',
                    supply_type: supply_type,
                  })
                }
              >
                <FolderCog size={18} strokeWidth={1.5} />
              </button>
            </AppTooltip>
          </ActionSlot>
          <ActionSlot show={supply_type.deleted_at === null}>
            <AppTooltip content="Desactivar" placement="top">
              <button
                className="action-btn delete-btn"
                disabled={!hasPermission(user_active, 'supply_types.delete')}
                onClick={() => handleConfirmDelete(supply_type)}
              >
                <Trash2 size={18} strokeWidth={1.5} />
              </button>
            </AppTooltip>
          </ActionSlot>
          <ActionSlot show={supply_type.deleted_at !== null}>
            <AppTooltip content="Activar" placement="top">
              <button
                className="action-btn restore-btn"
                disabled={!hasPermission(user_active, 'supply_types.restore')}
                onClick={() => handleConfirmRestore(supply_type)}
              >
                <RotateCcw size={18} strokeWidth={1.5} />
              </button>
            </AppTooltip>
          </ActionSlot>
          <ActionSlot show={!supply_type.deleted_at}>
            <AppTooltip content="Cargar Información" placement="top">
              <button
                className="action-btn upload-btn"
                disabled={
                  !hasPermission(user_active, 'supply_types.find') ||
                  !hasPermission(user_active, 'supply_types.update')
                }
                onClick={() => {
                  setSupplyTypeSelected(supply_type)
                  setModalUpload(true)
                }}
              >
                <ArrowUpToLine size={18} strokeWidth={1.5} />
              </button>
            </AppTooltip>
          </ActionSlot>
          <ActionSlot show={!supply_type.deleted_at}>
            <AppTooltip content="Descargar Información" placement="top">
              <button
                className="action-btn download-btn"
                disabled={
                  downloadingId === supply_type.id ||
                  !hasPermission(user_active, 'supply_types.find') ||
                  !hasPermission(user_active, 'supply_types.update')
                }
                onClick={() => handleDownload(supply_type)}
              >
                <ArrowDownFromLine size={18} strokeWidth={1.5} />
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

  return (
    <>
      <CCard className="mb-4 p-3 p-md-4 shadow-sm border-0 animate-fade-in">
        <div className="list-header mb-3">
          <div className="d-flex align-items-center">
            <IoMdArrowDropright className="text-kanri-red" size={35} />
            <span className="fw-bold fs-5 font-montserrat">Tipos de Insumo</span>
          </div>
          <div className="list-header-controls">
            <CButton
              variant="outline"
              className="me-md-2 font-poppins btn-primary-dark list-header-action"
              disabled={!hasPermission(user_active, 'supply_types.store')}
              onClick={() => onChangeView({ name: 'create', title: 'Crear Tipo de Insumo' })}
            >
              <CirclePlus /> Agregar Tipo de Insumo
            </CButton>
          </div>
        </div>
        <div className="list-summary">
          <div className="list-header-search">
            <Search size={15} className="list-header-search-icon" />
            <CFormInput
              className="font-inter"
              placeholder="Buscar tipo de insumo..."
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
                )} de ${data.meta.pagination.total} ${plural(data.meta.pagination.total, 'tipo de insumo', 'tipos de insumo')}`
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
                    <td colSpan={columns.length} className="py-5 border-0">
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
        <CModal
          visible={modalUpload}
          onClose={closeUpload}
          alignment="center"
          className="font-montserrat"
        >
          <ModalHeader className="modal-header-soft">
            <CModalTitle className="modal-title-soft">Cargar información</CModalTitle>
          </ModalHeader>
          <CModalBody className="p-3 p-md-4">
            <p className="font-inter mb-4 fs-sm text-kanri-muted lh-base">
              Selecciona el archivo con la información que deseas importar. Solo se permiten
              archivos Excel (.xlsx).
            </p>
            <div className="border rounded-3 p-4 text-center bg-kanri-gray-50">
              <Upload
                size={28}
                style={{
                  color: '#6366F1',
                  marginBottom: '10px',
                }}
              />
              <div className="font-inter fw-semibold mb-1 text-kanri-body fs-base">
                Selecciona un archivo
              </div>
              <div className="font-inter mb-3 text-kanri-muted fs-xs">
                Arrastra el archivo aquí o selecciónalo desde tu equipo.
              </div>
              <CFormInput
                type="file"
                accept=".xlsx,.xls"
                onChange={(e) => {
                  setFile(e.target.files[0])
                  setImportError(null)
                }}
              />
            </div>
            {importError && (
              <div className="mt-3 border border-danger rounded-3 p-3">
                {!onlyFileError && (
                  <div className="font-inter fw-semibold text-danger mb-2">
                    {importError.message ?? 'La importación no se pudo realizar.'}
                  </div>
                )}
                {importIssues(importError).map((issue, index) => (
                  <div key={index} className="font-inter fs-sm mb-2">
                    {!onlyFileError && (
                      <div className="fw-semibold">
                        {issue.row ? `Fila ${issue.row} · ` : ''}
                        {issue.field}
                      </div>
                    )}
                    {issue.messages.map((message, position) => (
                      <div key={position} className="text-danger">
                        {message}
                      </div>
                    ))}
                  </div>
                ))}
                {importError.file && (
                  <a
                    className="btn btn-sm btn-outline-danger mt-2"
                    href={reportUrl(importError.file)}
                    target="_blank"
                    rel="noreferrer"
                    download
                  >
                    Descargar reporte
                  </a>
                )}
              </div>
            )}
          </CModalBody>
          <CModalFooter className="modal-footer-soft">
            <CButton color="secondary" size="sm" onClick={closeUpload}>
              Cancelar
            </CButton>

            <CButton
              size="sm"
              className="text-white d-flex align-items-center gap-2 bg-kanri-navy border-0"
              onClick={() => handleImportExcel(file, supplyTypeSeleted)}
            >
              <Upload size={15} />
              Cargar información
            </CButton>
          </CModalFooter>
        </CModal>
      </CCard>
    </>
  )
}

export default List
