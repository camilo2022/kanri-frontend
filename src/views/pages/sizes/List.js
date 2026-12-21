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
import TruncatedText from '@/components/TruncatedText'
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
  Search,
  Settings2,
  PackageCheck,
} from 'lucide-react'
import no_data from '../../../assets/images/no-data.png'
import { Toast } from '@/components/Toast'
import { confirmAction } from '@/components/ConfirmDialog'
import { useSelector } from 'react-redux'
import { thStyle } from '@/components/StyleManagementCollection'
import Settings from './Settings'
import DataLoader from '@/components/DataLoader'
import useScrollTopOnPageChange from '@/hooks/useScrollTopOnPageChange'
import SortArrows from '@/components/SortArrows'
import useSortLock from '@/hooks/useSortLock'
import { hasPermission } from '@/utils/permissions'
import { plural } from '@/utils/plural'

export const List = ({
  data,
  loading,
  fetchSizes,
  onChangeView,
  deleteSize,
  restore,
  settingSizes,
  errors,
}) => {
  const user_active = useSelector((state) => state.user)
  const [params, setParams] = useState({
    search: '',
    per_page: 10,
    page: 1,
    column: 'id',
    dir: 'asc',
    with_trashed: true,
    finished_only: false,
  })
  const [finishedShown, setFinishedShown] = useState(false)
  const query = ({ finished_only, ...rest }) => ({
    ...rest,
    ...(finished_only && { is_finished_product: true }),
  })
  useScrollTopOnPageChange(params.page, data?.meta?.pagination?.current_page)
  const [searchInput, setSearchInput] = useState('')
  const [searched, setSearched] = useState('')
  const searchRequest = useRef(0)
  const { sorting, startSort, endSort } = useSortLock(params)
  const [modalSettings, setModalSettings] = useState(false)

  useEffect(() => {
    const handler = setTimeout(() => {
      const request = ++searchRequest.current
      const currentParams = { ...params, search: searchInput }
      Promise.resolve(fetchSizes(query(currentParams))).finally(() => {
        if (request !== searchRequest.current) return
        setSearched(currentParams.search)
        endSort(currentParams)
        setFinishedShown(currentParams.finished_only)
      })
    }, 500)

    return () => clearTimeout(handler)
  }, [params.page, params.per_page, params.column, params.dir, params.search, params.finished_only])

  useEffect(() => {
    if (Object.keys(errors).length !== 0) {
      Toast.fire({
        icon: 'error',
        title: errors.message,
      })
    }
  }, [errors])

  const handleConfirmDelete = async (size) => {
    const confirmed = await confirmAction({
      variant: 'danger',
      title: 'Desactivar Talla',
      html: `Estás a punto de desactivar la talla <strong>${size.name}</strong>.`,
      confirmText: 'Sí, desactivar',
    })
    if (!confirmed) return
    try {
      await deleteSize(size.id)
      fetchSizes(query(params))
      Toast.fire({
        icon: 'success',
        title: 'Talla desactivada con éxito',
      })
    } catch (error) {
      console.error(error)
    }
  }

  const handleConfirmRestore = async (size) => {
    const confirmed = await confirmAction({
      variant: 'success',
      title: 'Activar Talla',
      html: `Estás a punto de activar la talla <strong>${size.name}</strong>.`,
      confirmText: 'Sí, activar',
    })
    if (!confirmed) return
    try {
      await restore(size.id)
      fetchSizes(query(params))
      Toast.fire({
        icon: 'success',
        title: 'Talla activada con éxito',
      })
    } catch (error) {
      console.error(error)
    }
  }

  const formattedData = data?.sizes?.map((size) => {
    return {
      ...size,
      name: <TruncatedText>{size.name}</TruncatedText>,
      description: <TruncatedText>{size.description || '*'}</TruncatedText>,
      code: <TruncatedText>{size.settings?.code || '-'}</TruncatedText>,
      finished_product: size.settings?.finished_product ? (
        <span className="badge bg-success-subtle text-success">Sí</span>
      ) : (
        <span className="badge bg-light text-muted border">No</span>
      ),
      acciones: (
        <div className="d-flex gap-2 justify-content-center">
          <AuditTimelineButton
            permission="sizes.audit"
            disabled={!size.has_audits}
            onClick={() =>
              onChangeView({ name: 'timeline', title: 'Historial de cambios', size: size })
            }
          />
          <ActionSlot show={!size.deleted_at}>
            <AppTooltip content="Editar" placement="top">
              <button
                className="action-btn edit-btn"
                disabled={
                  !hasPermission(user_active, 'sizes.find') ||
                  !hasPermission(user_active, 'sizes.update')
                }
                onClick={() => onChangeView({ name: 'edit', title: 'Editar Talla', size: size })}
              >
                <Pencil size={18} strokeWidth={1.5} />
              </button>
            </AppTooltip>
          </ActionSlot>
          <ActionSlot show={size.deleted_at === null}>
            <AppTooltip content="Desactivar" placement="top">
              <button
                className="action-btn delete-btn"
                disabled={!hasPermission(user_active, 'sizes.delete')}
                onClick={() => handleConfirmDelete(size)}
              >
                <Trash2 size={18} strokeWidth={1.5} />
              </button>
            </AppTooltip>
          </ActionSlot>
          <ActionSlot show={size.deleted_at !== null}>
            <AppTooltip content="Activar" placement="top">
              <button
                className="action-btn restore-btn"
                disabled={!hasPermission(user_active, 'sizes.restore')}
                onClick={() => handleConfirmRestore(size)}
              >
                <RotateCcw size={18} strokeWidth={1.5} />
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
      key: 'code',
      label: (
        <div className="sortable-header sortable-header-arrows" onClick={() => handleSort('code')}>
          Código
          <SortArrows active={params.column === 'code'} dir={params.dir} />
        </div>
      ),
    },
    {
      key: 'finished_product',
      label: <div className="sortable-header text-center">Producto terminado</div>,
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
            <div className="d-flex flex-column lh-sm">
              <span className="fw-bold fs-5 font-montserrat">Tallas</span>
            </div>
          </div>
          <div className="list-header-controls">
            <CButton
              variant="outline"
              className="font-poppins btn-item-settings list-header-action"
              disabled={!hasPermission(user_active, 'sizes.settings')}
              onClick={() => setModalSettings(true)}
            >
              <Settings2 size={18} />
              Configurar
            </CButton>
            <CButton
              variant="outline"
              className="font-poppins btn-primary-dark d-flex align-items-center gap-2 list-header-action"
              disabled={!hasPermission(user_active, 'sizes.store')}
              onClick={() => onChangeView({ name: 'create', title: 'Crear Talla' })}
            >
              <CirclePlus size={18} />
              <span>Agregar Talla</span>
            </CButton>
          </div>
        </div>
        <div className="list-summary">
          <div className="list-summary-tools">
            <div className="list-header-search">
              <Search size={15} className="list-header-search-icon" />
              <CFormInput
                className="font-inter"
                placeholder="Buscar talla..."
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
            <AppTooltip
              content={
                params.finished_only
                  ? 'Mostrando solo las tallas de producto terminado'
                  : 'Mostrando todas las tallas'
              }
              placement="top"
            >
              <button
                type="button"
                role="switch"
                aria-checked={params.finished_only}
                className={`list-filter-toggle font-inter ${params.finished_only ? 'active' : ''}`}
                onClick={() =>
                  setParams((prev) => ({ ...prev, finished_only: !prev.finished_only, page: 1 }))
                }
              >
                <PackageCheck size={15} />
                Solo producto terminado
                <span className="list-filter-toggle-track">
                  <span className="list-filter-toggle-knob" />
                </span>
              </button>
            </AppTooltip>
          </div>
          <small className="text-muted font-inter list-summary-legend">
            {sorting && <CSpinner size="sm" className="list-header-legend-spinner" />}
            {params.finished_only !== finishedShown && (
              <CSpinner size="sm" className="list-footer-spinner" />
            )}
            {data?.meta?.pagination?.total
              ? `Mostrando ${(currentPage - 1) * Number(params.per_page) + 1}–${Math.min(
                  currentPage * Number(params.per_page),
                  data.meta.pagination.total,
                )} de ${data.meta.pagination.total} ${plural(data.meta.pagination.total, 'talla', 'tallas')}`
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
                    <td colSpan="6" className="py-5 border-0">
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
      {modalSettings && (
        <Settings
          item={data?.item}
          onClose={() => setModalSettings(false)}
          onSubmit={settingSizes}
          onSaved={() => {
            setModalSettings(false)
            fetchSizes(query({ ...params, search: searchInput }))
          }}
          errors={errors}
        />
      )}
    </>
  )
}

export default List
