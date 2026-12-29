import { useState, useRef } from 'react'
import {
  CCard,
  CFormInput,
  CPagination,
  CPaginationItem,
  CFormSelect,
  CButton,
  CModal,
  CModalFooter,
  CModalTitle,
  CModalBody,
  CSpinner,
} from '@coreui/react'
import AppTooltip from '@/components/AppTooltip'
import AuditTimelineButton from '@/components/AuditTimelineButton'
import { IoMdArrowDropright } from 'react-icons/io'
import { useEffect } from 'react'
import {
  Pencil,
  CirclePlus,
  ChevronsLeft,
  ChevronsRight,
  ChevronLeft,
  ChevronRight,
  FileText,
  Plus,
  Search,
  RefreshCcw,
  ClipboardList,
  FileDown,
  Recycle,
  ChartNetwork,
  History,
  BadgeAlert,
} from 'lucide-react'
import no_data from '../../../assets/images/no-data.png'
import { Toast } from '@/components/Toast'
import { useSelector } from 'react-redux'
import { tableSelectStyles, thStyle } from '@/components/StyleManagementCollection'
import ModalPhotoPreview from '@/components/ModalPhotoPreview'
import Select from 'react-select'
import LoadingImage from '@/components/LoadingImage'
import DataLoader from '@/components/DataLoader'
import NoPhoto from '@/components/NoPhoto'
import PageSkeleton from '@/components/PageSkeleton'
import FloatingMenu from '@/components/FloatingMenu'
import useScrollTopOnPageChange from '@/hooks/useScrollTopOnPageChange'
import noOptions from '@/utils/noOptions'
import SortArrows from '@/components/SortArrows'
import useSortLock from '@/hooks/useSortLock'
import { hasPermission } from '@/utils/permissions'
import { plural } from '@/utils/plural'
import ModalHeader from '@/components/ModalHeader'
import FilterPanel from '@/components/FilterPanel'
import FilterButton from '@/components/FilterButton'
import { nextSheetStatuses } from '@/utils/technicalSheetStatus'

export const List = ({
  data,
  processes,
  loading,
  fetchProducts,
  filterOptions,
  fetchFilterOptions,
  onChangeView,
  errors,
  status,
  updateTechnicalSheet,
  openPdf,
}) => {
  const user_active = useSelector((state) => state.user)
  const [params, setParams] = useState({
    search: '',
    per_page: 10,
    page: 1,
    column: 'id',
    dir: 'asc',
    with_trashed: true,
    filters: {},
  })
  const [showFilters, setShowFilters] = useState(false)
  const [filterErrors, setFilterErrors] = useState({})
  const [filtering, setFiltering] = useState(false)
  useScrollTopOnPageChange(params.page, data?.meta?.pagination?.current_page)
  const [searchInput, setSearchInput] = useState('')
  const [searched, setSearched] = useState('')
  const searchRequest = useRef(0)
  const { sorting, startSort, endSort } = useSortLock(params)
  const [photoPreview, setPhotoPreview] = useState(null)
  const [showEditMenu, setShowEditMenu] = useState(null)
  const [showTransforMenu, setShowTransforMenu] = useState(null)
  const [showTimelineMenu, setShowTimelineMenu] = useState(null)
  const [changeStatus, setChangeStatus] = useState(null)
  const [selectedStatus, setSelectedStatus] = useState(null)
  const [selectedProduct, setSelectedProduct] = useState(null)

  const [showProcessMenu, setShowProcessMenu] = useState(null)
  const [timelineAnchor, setTimelineAnchor] = useState(null)
  const [editAnchor, setEditAnchor] = useState(null)
  const [processAnchor, setProcessAnchor] = useState(null)
  const [transforAnchor, setTransforAnchor] = useState(null)

  const handleSort = (column) => {
    if (sorting) return
    startSort()
    setParams((prev) => ({
      ...prev,
      column: column,
      dir: prev.column === column && prev.dir === 'asc' ? 'desc' : 'asc',
    }))
  }

  useEffect(() => {
    const handler = setTimeout(() => {
      const request = ++searchRequest.current
      const currentParams = { ...params, search: searchInput }
      Promise.resolve(fetchProducts(currentParams))
        .then(() => setFilterErrors({}))
        .catch((error) => {
          const failed = Object.keys(error?.errors ?? {}).filter((key) => key.startsWith('filters'))
          if (failed.length === 0) return
          setFilterErrors(error.errors)
          setShowFilters(true)
        })
        .finally(() => {
          if (request !== searchRequest.current) return
          setSearched(currentParams.search)
          setFiltering(false)
          endSort(currentParams)
        })
    }, 500)

    return () => clearTimeout(handler)
  }, [params.page, params.per_page, params.column, params.dir, params.search, params.filters])

  useEffect(() => {
    if (Object.keys(errors).length !== 0 && !errors.errors?.fields && !errors.errors?.status) {
      Toast.fire({
        icon: 'error',
        title: errors.message,
      })
    }
  }, [errors])

  const handleChangeStatus = async () => {
    try {
      await updateTechnicalSheet(selectedProduct.technical_sheet.id, { status: selectedStatus })
      setChangeStatus(false)
      setSelectedProduct(null)
      setSelectedStatus(null)
      Toast.fire({
        icon: 'success',
        title: 'Estado de la ficha técnica actualizado',
      })
      fetchProducts({ ...params, search: searchInput })
    } catch (error) {
      if (error?.errors?.fields) {
        Toast.fire({ icon: 'info', title: 'No hay cambios para guardar' })
      }
    }
  }

  const toggleMenu = (show, setShow, setAnchor, id, event) => {
    if (show === id) {
      setShow(null)
      setAnchor(null)
    } else {
      setShow(id)
      setAnchor(event.currentTarget)
    }
  }

  const closeProcessMenu = () => {
    setShowProcessMenu(null)
    setProcessAnchor(null)
  }

  const closeEditMenu = () => {
    setShowEditMenu(null)
    setEditAnchor(null)
    closeProcessMenu()
  }

  const formattedData = data?.products?.map((product) => {
    const details =
      product.technical_sheet?.technical_sheet_details?.reduce((acc, detail) => {
        acc[`technical_sheet_detail_${detail.model_id}`] = detail.status
        return acc
      }, {}) || {}
    return {
      ...product,
      ...details,
      reference: product.code || '-',
      trademark: product.trademark?.name || '-',
      group: product.trademark?.group[0]?.name || '-',
      category: product.subcategory?.category[0]?.name || '-',
      subcategory: product.subcategory?.name || '-',
      technical_sheet_code: product.technical_sheet?.code ? product.technical_sheet?.code : '-',
      technical_sheet_consecutive: product.technical_sheet?.consecutive
        ? product.technical_sheet?.consecutive
        : '-',
      technical_sheet_collection: product.technical_sheet?.collection?.name
        ? `${product.technical_sheet.collection.name} - ${product.technical_sheet.collection.description ?? ''}`
        : '-',
      technical_sheet_photo_d:
        (
          <div className="d-flex justify-content-center align-items-center">
            {product.technical_sheet?.photo_d ? (
              <div
                className="overflow-hidden rounded-12"
                style={{
                  width: '90px',
                  height: '102.5px',
                  border: '1px solid var(--kanri-gray-200)',
                  background: 'var(--kanri-surface)',
                }}
              >
                <LoadingImage
                  className="w-100 h-100 object-fit-contain cursor-pointer"
                  src={product.technical_sheet?.photo_d?.path}
                  alt="Foto Delantera"
                  onClick={() =>
                    setPhotoPreview({
                      src: product.technical_sheet?.photo_d?.path,
                      title: `${product.code} · Foto delantera`,
                    })
                  }
                />
              </div>
            ) : (
              <NoPhoto />
            )}
          </div>
        ) || '-',
      technical_sheet_photo_t:
        (
          <div className="d-flex justify-content-center align-items-center">
            {product.technical_sheet?.photo_t ? (
              <div
                className="overflow-hidden rounded-12"
                style={{
                  width: '90px',
                  height: '102.5px',
                  border: '1px solid var(--kanri-gray-200)',
                  background: 'var(--kanri-surface)',
                }}
              >
                <LoadingImage
                  className="w-100 h-100 object-fit-contain cursor-pointer"
                  src={product.technical_sheet?.photo_t?.path}
                  alt="Foto Trasera"
                  onClick={() =>
                    setPhotoPreview({
                      src: product.technical_sheet?.photo_t?.path,
                      title: `${product.code} · Foto trasera`,
                    })
                  }
                />
              </div>
            ) : (
              <NoPhoto />
            )}
          </div>
        ) || '-',
      technical_sheet_garment_type: product.technical_sheet?.garment_type?.name || '-',
      technical_sheet_wash_tone: product.technical_sheet?.wash_tone?.name || '-',
      technical_sheet_boot_type: product.technical_sheet?.boot_type?.name || '-',
      technical_sheet_status: product.technical_sheet?.status || 'No definido',
      acciones: (
        <div className="d-flex gap-2 justify-content-center">
          <div className="position-relative">
            <AuditTimelineButton
              permission="products.audit"
              disabled={
                !product.has_audits && !(product.original && product.technical_sheet_has_audits)
              }
              onClick={(event) =>
                product.original && product.technical_sheet
                  ? toggleMenu(
                      showTimelineMenu,
                      setShowTimelineMenu,
                      setTimelineAnchor,
                      product.id,
                      event,
                    )
                  : onChangeView({
                      name: 'timeline',
                      title: 'Historial de cambios',
                      product: product,
                    })
              }
            />
            {showTimelineMenu === product.id && (
              <FloatingMenu
                anchor={timelineAnchor}
                onClose={() => setShowTimelineMenu(null)}
                className="floating-menu-panel"
              >
                <button
                  className="edit-menu-item"
                  disabled={!product.has_audits}
                  onClick={() => {
                    setShowTimelineMenu(null)
                    onChangeView({
                      name: 'timeline',
                      title: 'Historial de cambios',
                      product: product,
                    })
                  }}
                >
                  <History size={16} />
                  <span>Historial del producto</span>
                </button>
                <button
                  className="edit-menu-item"
                  disabled={!product.technical_sheet_has_audits}
                  onClick={() => {
                    setShowTimelineMenu(null)
                    onChangeView({
                      name: 'timeline',
                      title: 'Historial de cambios',
                      product: product,
                      technical_sheet: product.technical_sheet,
                    })
                  }}
                >
                  <History size={16} />
                  <span>Historial de la ficha técnica</span>
                </button>
              </FloatingMenu>
            )}
          </div>
          <div className="position-relative">
            {!product.deleted_at && (
              <AppTooltip content="Editar" placement="top">
                <button
                  className="action-btn edit-btn"
                  disabled={
                    !hasPermission(user_active, 'products.find') ||
                    !hasPermission(user_active, 'products.update')
                  }
                  onClick={(event) => {
                    closeProcessMenu()
                    toggleMenu(showEditMenu, setShowEditMenu, setEditAnchor, product.id, event)
                  }}
                >
                  <Pencil size={18} strokeWidth={1.5} />
                </button>
              </AppTooltip>
            )}
            {showEditMenu === product.id && (
              <FloatingMenu
                anchor={editAnchor}
                onClose={closeEditMenu}
                className="floating-menu-panel"
              >
                <button
                  className="edit-menu-item"
                  onClick={() => {
                    setShowEditMenu(null)
                    onChangeView({
                      name: 'edit',
                      title: 'Editar Producto',
                      product: product,
                    })
                  }}
                >
                  <Pencil size={16} />
                  <span>Editar producto</span>
                </button>
                {product.original && !!product.technical_sheet && (
                  <>
                    <button
                      className="edit-menu-item"
                      onClick={() => {
                        setShowEditMenu(null)
                        onChangeView({
                          name: 'technical_sheet',
                          title: 'Editar Ficha Técnica',
                          product: product,
                          action: 'edit_technical_sheet',
                        })
                      }}
                    >
                      <FileText size={16} />
                      <span>Editar ficha técnica</span>
                    </button>
                    <button
                      className="edit-menu-item process-menu-trigger"
                      onClick={(event) =>
                        toggleMenu(
                          showProcessMenu,
                          setShowProcessMenu,
                          setProcessAnchor,
                          product.id,
                          event,
                        )
                      }
                    >
                      <ChartNetwork size={16} />
                      <span>Editar proceso</span>
                      <ChevronRight size={14} className="ms-auto" />
                    </button>
                  </>
                )}
              </FloatingMenu>
            )}
            {showProcessMenu === product.id && (
              <FloatingMenu
                anchor={processAnchor}
                onClose={closeProcessMenu}
                placement="side"
                className="process-submenu"
              >
                {processes.map((process, index) => (
                  <button
                    key={process.key ?? process.id ?? index}
                    className="process-submenu-item"
                    onClick={() => {
                      closeEditMenu()

                      onChangeView({
                        name: 'technical_sheet',
                        title: `Editar Proceso ${process.label}`,
                        product: product,
                        process: process,
                        action: 'edit_process',
                      })
                    }}
                  >
                    <span className="process-number">{index + 1}</span>
                    <span>{process.label}</span>
                  </button>
                ))}
              </FloatingMenu>
            )}
          </div>
          {!product.deleted_at && !product.technical_sheet && (
            <AppTooltip content="Agregar Ficha Técnica" placement="top">
              <button
                className="action-btn show-btn"
                disabled={
                  !hasPermission(user_active, 'products.find') ||
                  !hasPermission(user_active, 'products.update')
                }
                onClick={() =>
                  onChangeView({
                    name: 'technical_sheet',
                    title: 'Crear Ficha Técnica',
                    product: product,
                    action: 'create_technical_sheet',
                  })
                }
              >
                <Plus size={18} strokeWidth={1.5} />
              </button>
            </AppTooltip>
          )}
          {!product.deleted_at && product.original && !!product.technical_sheet && (
            <AppTooltip content="Cambiar Estado de Ficha Técnica" placement="top">
              <button
                className="action-btn gestion-btn"
                disabled={
                  !hasPermission(user_active, 'products.find') ||
                  !hasPermission(user_active, 'products.update')
                }
                onClick={() => {
                  setChangeStatus(true)
                  setSelectedStatus(product.technical_sheet.status)
                  setSelectedProduct(product)
                }}
              >
                <RefreshCcw size={18} strokeWidth={1.5} />
              </button>
            </AppTooltip>
          )}
          {!!product.technical_sheet &&
            product.technical_sheet.production_orders?.some(
              (production_order) => production_order.status !== 'Cancelado',
            ) && (
              <div className="position-relative">
                {!product.deleted_at && product.original && (
                  <AppTooltip content="Transformar" placement="top">
                    <button
                      className="action-btn btn-teal"
                      disabled={
                        !hasPermission(user_active, 'products.find') ||
                        !hasPermission(user_active, 'products.update')
                      }
                      onClick={(event) =>
                        toggleMenu(
                          showTransforMenu,
                          setShowTransforMenu,
                          setTransforAnchor,
                          product.id,
                          event,
                        )
                      }
                    >
                      <Recycle size={18} strokeWidth={1.5} />
                    </button>
                  </AppTooltip>
                )}
                {showTransforMenu === product.id && (
                  <FloatingMenu
                    anchor={transforAnchor}
                    onClose={() => setShowTransforMenu(null)}
                    className="floating-menu-panel"
                  >
                    {product.technical_sheet.production_orders
                      .filter((production_order) => production_order.status !== 'Cancelado')
                      .map((production_order) => {
                        return (
                          <button
                            key={production_order.id}
                            className="transfor-menu-item"
                            onClick={() => {
                              setShowTransforMenu(null)
                              onChangeView({
                                name: 'transformation',
                                title: 'Crear Transformación',
                                product: product,
                                production_order: production_order.id,
                                action: 'create',
                              })
                            }}
                          >
                            <Recycle size={16} />
                            <span>{`Lote ${production_order.cut}`} </span>
                          </button>
                        )
                      })}
                  </FloatingMenu>
                )}
              </div>
            )}
          {!product.deleted_at && product.original && !!product.technical_sheet && (
            <AppTooltip content="Listar ordenes de producción" placement="top">
              <button
                className="action-btn restore-btn"
                disabled={
                  !hasPermission(user_active, 'products.find') ||
                  !hasPermission(user_active, 'products.update')
                }
                onClick={() => {
                  onChangeView({
                    name: 'technical_sheet',
                    title: 'Listar ordenes de producción',
                    product: product,
                    action: 'list_production_orders',
                  })
                }}
              >
                <ClipboardList size={18} strokeWidth={1.5} />
              </button>
            </AppTooltip>
          )}
          {!product.deleted_at && product.technical_sheet?.uuid && product.original && (
            <AppTooltip content="Descargar ficha de procesos" placement="top">
              <button
                className="action-btn download-btn"
                disabled={!hasPermission(user_active, 'products.find')}
                onClick={() => openPdf(product.process_pdf_url)}
              >
                <FileDown size={18} strokeWidth={1.5} />
              </button>
            </AppTooltip>
          )}
        </div>
      ),
    }
  })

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

  const headers = [
    {
      title: 'Información del Producto',
      columns: [
        { key: 'id', label: '#', sortable: true },
        { key: 'code', label: 'Referencia', sortable: true },
        { key: 'trademark', label: 'Marca', sortable: true },
        { key: 'group', label: 'Grupo', sortable: true },
        { key: 'category', label: 'Categoría', sortable: true },
        { key: 'subcategory', label: 'Subcategoría', sortable: true },
      ],
    },
    {
      title: 'Información de la Ficha Técnica',
      columns: [
        { key: 'technical_sheet_code', label: 'Código', sortable: true },
        { key: 'technical_sheet_consecutive', label: 'Consecutivo', sortable: true },
        { key: 'technical_sheet_collection', label: 'Colección', sortable: true },
        { key: 'technical_sheet_photo_d', label: 'Foto Delantera' },
        { key: 'technical_sheet_photo_t', label: 'Foto Trasera' },
        { key: 'technical_sheet_garment_type', label: 'Tipo Prenda', sortable: true },
        { key: 'technical_sheet_wash_tone', label: 'Tono Lavado', sortable: true },
        { key: 'technical_sheet_boot_type', label: 'Tipo Bota', sortable: true },
        { key: 'technical_sheet_status', label: 'Estado', sortable: true },
      ],
    },
    {
      title: 'Procesos',
      columns: processes,
    },
  ]

  const filterFields = [
    { key: 'trademark', label: 'Marca' },
    { key: 'group', label: 'Grupo' },
    { key: 'category', label: 'Categoría' },
    { key: 'technical_sheet_collection', label: 'Colección' },
    { key: 'technical_sheet_garment_type', label: 'Tipo de prenda' },
    { key: 'technical_sheet_wash_tone', label: 'Tono de lavado' },
    { key: 'technical_sheet_boot_type', label: 'Tipo de bota' },
    { key: 'technical_sheet_status', label: 'Estado de la ficha' },
  ]

  const columns = headers.flatMap((header) => header.columns)
  const dataColumns = headers.filter((header) => header.title).flatMap((header) => header.columns)

  const getProcessClass = (status) => {
    switch (status) {
      case 'Aprobado':
        return 'status-badge-approved'

      case 'En revision':
        return 'status-badge-review'

      case 'Pendiente':
        return 'status-badge-pending'

      default:
        return 'status-badge-empty'
    }
  }

  const getStatusClass = (status) => {
    switch (status) {
      case 'Aprobado':
        return 'status-badge-approved'

      case 'En revision':
        return 'status-badge-review'

      case 'Pendiente':
        return 'status-badge-pending'

      case 'Cancelado':
        return 'status-badge-rejected'

      default:
        return 'status-badge-empty'
    }
  }

  if (!Array.isArray(processes)) {
    return <PageSkeleton />
  }

  return (
    <>
      <FilterPanel
        visible={showFilters}
        title="Filtrar Productos"
        fields={filterFields}
        options={filterOptions}
        applied={params.filters}
        errors={filterErrors}
        fetchOptions={fetchFilterOptions}
        onApply={(filters) => {
          setShowFilters(false)
          setFiltering(true)
          setParams((prev) => ({ ...prev, filters, page: 1 }))
        }}
        onClose={() => setShowFilters(false)}
      />
      <CCard className="mb-4 p-3 p-md-4 shadow-sm border-0 animate-fade-in">
        <div className="list-header mb-3">
          <div className="d-flex align-items-center">
            <IoMdArrowDropright className="text-kanri-red" size={35} />
            <div className="d-flex flex-column lh-sm">
              <span className="fw-bold fs-5 font-montserrat">Productos</span>
            </div>
          </div>
          <div className="list-header-controls">
            <CButton
              variant="outline"
              className="font-poppins btn-primary-dark d-flex align-items-center gap-2 list-header-action"
              disabled={!hasPermission(user_active, 'products.store')}
              onClick={() => onChangeView({ name: 'create', title: 'Crear Producto' })}
            >
              <CirclePlus size={18} />
              <span>Agregar Producto</span>
            </CButton>
          </div>
        </div>
        <div className="list-summary">
          <div className="list-summary-tools">
            <div className="list-header-search">
              <Search size={15} className="list-header-search-icon" />
              <CFormInput
                className="font-inter"
                placeholder="Buscar productos..."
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
            <FilterButton
              fields={filterFields}
              options={filterOptions}
              applied={params.filters}
              onClick={() => setShowFilters(true)}
            />
          </div>
          <small className="text-muted font-inter list-summary-legend">
            {(sorting || filtering) && (
              <CSpinner size="sm" className="list-header-legend-spinner" />
            )}
            {data?.meta?.pagination?.total
              ? `Mostrando ${(currentPage - 1) * Number(params.per_page) + 1}–${Math.min(
                  currentPage * Number(params.per_page),
                  data.meta.pagination.total,
                )} de ${data.meta.pagination.total} ${plural(data.meta.pagination.total, 'producto', 'productos')}`
              : 'Sin registros'}
          </small>
        </div>
        <div className="bg-white border rounded-3 overflow-hidden border-kanri mb-4">
          <div className="table-responsive table-loader-scope">
            <table className="table table-hover align-middle mb-0 text-center font-inter grid-table-management grid-table-nowrap">
              <thead>
                <tr className="font-poppins">
                  {headers
                    .filter((header) => header.title)
                    .map((header, index) => (
                      <th
                        key={header.title}
                        colSpan={header.columns.length}
                        className={`text-center align-middle text-uppercase ${index < 2 ? 'group-divider' : ''}`}
                        style={thStyle}
                      >
                        {header.title}
                      </th>
                    ))}
                  <th
                    rowSpan={2}
                    className="text-center align-middle text-uppercase actions-column"
                    style={thStyle}
                  >
                    Acciones
                  </th>
                </tr>
                <tr className="font-poppins">
                  {columns.map((column, index) => (
                    <th
                      key={index}
                      className={`text-center align-middle text-uppercase ${index === 5 || index === 14 ? 'group-divider' : ''}`}
                      style={thStyle}
                    >
                      {column.sortable ? (
                        <div
                          className="sortable-header sortable-header-arrows"
                          onClick={() => handleSort(column.key)}
                        >
                          {column.label}
                          <SortArrows active={params.column === column.key} dir={params.dir} />
                        </div>
                      ) : (
                        column.label
                      )}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {loading || !formattedData ? (
                  <tr>
                    <td colSpan={columns.length + 1} className="py-5 border-0">
                      <div className="table-loader-visible">
                        <DataLoader />
                      </div>
                    </td>
                  </tr>
                ) : formattedData?.length > 0 ? (
                  formattedData?.map((item, index) => (
                    <tr
                      key={item.id}
                      className="list-row-fade"
                      style={{ animationDelay: `${Math.min(index, 15) * 25}ms` }}
                    >
                      {dataColumns.map((column, colIndex) => {
                        const isProcess = String(column.key).startsWith('technical_sheet_detail')
                        return (
                          <td
                            key={column.key}
                            className={`table-cell text-center ${colIndex === 5 || colIndex === 14 ? 'group-divider' : ''}`}
                          >
                            {isProcess ? (
                              <div className={`status-badge ${getProcessClass(item[column.key])}`}>
                                {item[column.key] || 'No asociado'}
                              </div>
                            ) : column.key === 'technical_sheet_status' ? (
                              <div className={`status-badge ${getStatusClass(item[column.key])}`}>
                                {item[column.key] || 'No asociado'}
                              </div>
                            ) : (
                              item[column.key]
                            )}
                          </td>
                        )
                      })}
                      <td className="table-cell text-center actions-column">{item.acciones}</td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan={columns.length + 1} className="text-muted p-4">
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
      <ModalPhotoPreview photo={photoPreview} onClose={() => setPhotoPreview(null)} />
      <CModal
        visible={changeStatus}
        onClose={() => {
          setChangeStatus(false)
          setSelectedProduct(null)
          setSelectedStatus(null)
        }}
        alignment="center"
        className="font-montserrat"
      >
        <ModalHeader className="modal-header-soft">
          <CModalTitle className="modal-title-soft">Cambiar Estado</CModalTitle>
        </ModalHeader>
        <CModalBody className="p-3 p-md-4">
          <div className="mb-3">
            <label className="form-label font-inter fw-semibold mb-2 fs-sm text-kanri-body">
              Selecciona el nuevo estado de la ficha técnica:
            </label>
            <Select
              noOptionsMessage={noOptions('estados')}
              options={
                Array.isArray(status)
                  ? nextSheetStatuses(status, selectedProduct?.technical_sheet?.status).map(
                      (item) => ({
                        value: item,
                        label: item,
                      }),
                    )
                  : []
              }
              value={
                selectedStatus
                  ? {
                      value: selectedStatus,
                      label: selectedStatus,
                    }
                  : null
              }
              onChange={(option) => setSelectedStatus(option.value)}
              placeholder="Buscar o seleccionar estado..."
              isSearchable
              styles={{
                ...tableSelectStyles,
                control: (provided, state) => ({
                  ...provided,
                  minHeight: '40px',
                  borderRadius: '10px',
                  border: state.isFocused
                    ? '1px solid var(--kanri-navy-text)'
                    : '1px solid var(--kanri-gray-200)',
                  boxShadow: state.isFocused ? '0 0 0 3px rgba(36, 36, 127, 0.12)' : 'none',
                }),
                valueContainer: (provided) => ({ ...provided, padding: '0 12px' }),
                indicatorsContainer: (provided) => ({ ...provided, opacity: 1 }),
              }}
            />
            {errors?.errors?.status?.map((error) => (
              <div key={error} className="invalid-feedback d-block">
                <div className="d-flex align-items-center gap-1">
                  <BadgeAlert size={13} className="flex-shrink-0" />
                  <small className="font-inter">{error}</small>
                </div>
              </div>
            ))}
          </div>
        </CModalBody>
        <CModalFooter className="modal-footer-soft">
          <CButton
            color="secondary"
            size="sm"
            className="font-inter fw-medium"
            onClick={() => {
              setChangeStatus(false)
              setSelectedProduct(null)
              setSelectedStatus(null)
            }}
          >
            Cancelar
          </CButton>
          <CButton
            size="sm"
            className="font-inter fw-semibold px-3 text-white d-flex align-items-center gap-2 bg-kanri-navy border-0"
            onClick={handleChangeStatus}
          >
            <RefreshCcw size={14} />
            Cambiar Estado
          </CButton>
        </CModalFooter>
      </CModal>
    </>
  )
}

export default List
