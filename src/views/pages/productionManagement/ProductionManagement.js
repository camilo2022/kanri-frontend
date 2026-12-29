import { useEffect, useRef, useState, useMemo, useCallback, memo } from 'react'
import { createPortal } from 'react-dom'
import useModalPresence from '@/hooks/useModalPresence'
import useUnsavedChangesGuard from '@/hooks/useUnsavedChangesGuard'
import { CCard, CSpinner, CNav, CNavItem, CNavLink, CButton, CFormInput } from '@coreui/react'
import {
  BadgeAlert,
  FolderKanban,
  MousePointerClick,
  Bookmark,
  ArrowDownUp,
  Save,
  Search,
  Settings2,
  CalendarClock,
  CalendarX,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  X,
} from 'lucide-react'
import Select from 'react-select'
import { IoMdArrowDropright } from 'react-icons/io'
import ManagementSkeleton from '@/components/ManagementSkeleton'
import ErrorScreen from '@/components/ErrorScreen'
import CollectionSkeleton from '@/components/CollectionSkeleton'
import TableSkeleton from '@/components/TableSkeleton'
import PillRow from '@/components/PillRow'
import CellError from '@/components/CellError'
import AppTooltip from '@/components/AppTooltip'
import Swal from 'sweetalert2'
import { Toast } from '@/components/Toast'
import { selectStyles } from '@/components/StyleManagementCollection'
import ManagementProductionOrders from '@/components/ManagementProductionOrders'
import ModalBuilderCurveProgramationManagement from '@/components/ModalBuilderCurveProgramationManagement'
import noOptions from '@/utils/noOptions'
import { buildOrderPayload } from '@/utils/managementOrderChanges'

const ReferencesPanel = memo(
  ({ icon: Icon, label, title, tone, groups, open, onToggle, search, onPick }) => {
    const [openProcess, setOpenProcess] = useState(null)
    const total = groups.reduce((sum, group) => sum + group.items.length, 0)

    if (!total) return null

    return (
      <>
        <CButton
          size="sm"
          className={`position-relative d-flex align-items-center justify-content-center gap-2 px-3 font-inter button-ready-references ${tone}`}
          onClick={() => onToggle(!open)}
        >
          <Icon size={15} />
          {label}
          <span className="position-absolute top-0 start-100 translate-middle badge rounded-pill bg-danger notification-count">
            {total}
          </span>
        </CButton>
        {open &&
          createPortal(
            <div className="management-toasts">
              <div
                className={`management-toast ready-references-toast ${tone} font-inter fs-sm`}
                role="status"
              >
                <div className="d-flex align-items-center justify-content-between gap-2 mb-2">
                  <strong className="d-flex align-items-center gap-2">
                    <Icon size={16} />
                    {title}
                  </strong>
                  <button
                    type="button"
                    className="btn-close btn-sm flex-shrink-0"
                    aria-label="Cerrar"
                    onClick={() => onToggle(false)}
                  />
                </div>
                <div className="ready-process-cards">
                  {groups.map((group) => {
                    const expanded = openProcess === group.process_id && group.items.length > 0
                    return (
                      <div
                        key={group.process_id}
                        className={`ready-process-card ${expanded ? 'open' : ''} ${group.items.length ? '' : 'filter-empty'}`}
                      >
                        <button
                          type="button"
                          className="ready-process-header"
                          disabled={!group.items.length}
                          onClick={() => setOpenProcess(expanded ? null : group.process_id)}
                        >
                          <span className="fw-semibold">{group.process}</span>
                          <span className="d-flex align-items-center gap-2">
                            <span className="ready-process-count">
                              {group.items.length}{' '}
                              {group.items.length === 1 ? 'referencia' : 'referencias'}
                            </span>
                            <ChevronDown size={16} className="ready-process-chevron" />
                          </span>
                        </button>
                        <div className="ready-process-body">
                          <div className="ready-process-inner">
                            <div className="ready-references-list">
                              {group.items.map((item) => (
                                <button
                                  key={item.key}
                                  type="button"
                                  className={`ready-reference-item ${search === item.code ? 'active' : ''}`}
                                  onClick={() => {
                                    onPick(item.code)
                                    onToggle(false)
                                  }}
                                >
                                  {item.label}
                                </button>
                              ))}
                            </div>
                          </div>
                        </div>
                      </div>
                    )
                  })}
                </div>
              </div>
            </div>,
            document.body,
          )}
      </>
    )
  },
)

const SearchBar = memo(({ value, onSearch, loading, error }) => {
  const [text, setText] = useState(value)

  useEffect(() => {
    setText(value)
  }, [value])

  useEffect(() => {
    if (text.trim() === value.trim()) return undefined
    const timer = setTimeout(() => onSearch(text.trim()), 350)
    return () => clearTimeout(timer)
  }, [text])

  return (
    <div className="management-search ms-auto">
      <Search size={16} className="management-search-icon" />
      <CFormInput
        value={text}
        onChange={(e) => setText(e.target.value.toUpperCase())}
        placeholder="Buscar por referencia"
        className="font-inter"
        invalid={error.length > 0}
      />
      {loading || text.trim() !== value.trim() ? (
        <CSpinner size="sm" className="list-header-search-spinner" />
      ) : error.length > 0 ? (
        <span className="management-search-clear">
          <CellError messages={error} inline />
        </span>
      ) : (
        text && (
          <button
            type="button"
            className="management-search-clear"
            aria-label="Limpiar búsqueda"
            onClick={() => {
              setText('')
              onSearch('')
            }}
          >
            <X size={14} />
          </button>
        )
      )}
    </div>
  )
})

const BrandRow = ({
  trademark_tabs,
  trademarks,
  selectedTrademark,
  errorLocations,
  onSelect,
  search,
  onSearch,
  searching,
  searchError,
}) => {
  const scrollerRef = useRef(null)
  const trackRef = useRef(null)
  const [position, setPosition] = useState({ start: true, end: true })
  const tabs = Object.values(trademark_tabs)
  const withErrors = tabs.filter((trademark) =>
    errorLocations.some((location) => location.trademark_id === trademark.id),
  ).length

  const measure = useCallback(() => {
    const scroller = scrollerRef.current
    if (!scroller) return
    const { scrollLeft, scrollWidth, clientWidth } = scroller
    setPosition({
      start: scrollLeft <= 1,
      end: scrollLeft + clientWidth >= scrollWidth - 1,
    })
  }, [])

  useEffect(() => {
    const observer = new ResizeObserver(() => measure())
    if (scrollerRef.current) observer.observe(scrollerRef.current)
    if (trackRef.current) observer.observe(trackRef.current)
    return () => observer.disconnect()
  }, [measure])

  const move = (direction) => {
    const scroller = scrollerRef.current
    if (!scroller || !trackRef.current) return
    const bounds = scroller.getBoundingClientRect()
    const items = Array.from(trackRef.current.children).map((item) => {
      const rect = item.getBoundingClientRect()
      return {
        left: scroller.scrollLeft + rect.left - bounds.left,
        right: scroller.scrollLeft + rect.right - bounds.left,
      }
    })
    const view_start = scroller.scrollLeft
    const view_end = view_start + scroller.clientWidth
    let target = 0

    if (direction > 0) {
      const cut = items.find((item) => item.right > view_end + 1)
      target = cut ? cut.left : view_end
    } else {
      const first = items.find((item) => item.left >= view_start - 1)
      const limit = (first ? first.left : view_start) - scroller.clientWidth
      const start = items.find((item) => item.left >= limit - 1)
      target = start ? start.left : 0
    }

    scroller.scrollTo({ left: Math.max(0, target), behavior: 'smooth' })
  }

  return (
    <>
      <div className="d-flex flex-wrap align-items-center justify-content-between gap-2 mb-2 px-1">
        <div className="d-flex flex-wrap align-items-center gap-2">
          <Bookmark className="text-kanri-navy" size={18} />
          <span className="font-montserrat fw-bold text-dark" style={{ fontSize: '0.95rem' }}>
            Marcas asociadas a la colección
          </span>
          {tabs.length > 0 && (
            <span className="brand-row-range font-inter">
              {tabs.length} {tabs.length === 1 ? 'marca' : 'marcas'}
            </span>
          )}
          {withErrors > 0 && (
            <span className="brand-errors-alert font-inter">
              <BadgeAlert size={15} />
              {withErrors} {withErrors === 1 ? 'marca con errores' : 'marcas con errores'}
            </span>
          )}
        </div>
        <SearchBar value={search} onSearch={onSearch} loading={searching} error={searchError} />
      </div>
      {tabs.length > 0 ? (
        <div className="brand-row p-1 bg-white border rounded-3 shadow-sm mb-3 border-kanri">
          {!position.start && (
            <button
              type="button"
              className="brand-row-arrow brand-row-arrow-left"
              aria-label="Marcas anteriores"
              onClick={() => move(-1)}
            >
              <ChevronLeft size={18} />
            </button>
          )}
          <div ref={scrollerRef} className="brand-scroller" onScroll={measure}>
            <CNav variant="pills" className="brand-track gap-1" ref={trackRef}>
              {tabs.map((trademark) => {
                const isEmpty = !trademarks[trademark.id]
                const isSelected = selectedTrademark?.id === trademark.id && !isEmpty
                const hasErrors = errorLocations.some(
                  (location) => location.trademark_id === trademark.id,
                )
                return (
                  <CNavItem key={trademark.id}>
                    <CNavLink
                      className={`font-montserrat fw-semibold rounded-2 gap-2 py-2 px-3 text-nowrap transition-all ${hasErrors ? 'trademark-link-error' : 'trademark-link'} ${
                        isSelected ? (hasErrors ? 'active-brand-error' : 'active-brand') : ''
                      } ${isEmpty ? 'filter-empty' : ''}`}
                      active={isSelected}
                      disabled={isEmpty}
                      onClick={() => onSelect(trademarks[trademark.id])}
                    >
                      {trademark.name}
                      {hasErrors && (
                        <AppTooltip
                          className="font-inter"
                          content="Esta marca tiene órdenes de producción con errores pendientes por corregir"
                        >
                          <span
                            className="cursor-pointer"
                            style={{ color: '#ef4444', marginLeft: '2px' }}
                          >
                            <BadgeAlert size={17} className="style-badge-alerts" />
                          </span>
                        </AppTooltip>
                      )}
                    </CNavLink>
                  </CNavItem>
                )
              })}
            </CNav>
          </div>
          {!position.end && (
            <button
              type="button"
              className="brand-row-arrow brand-row-arrow-right"
              aria-label="Más marcas"
              onClick={() => move(1)}
            >
              <ChevronRight size={18} />
            </button>
          )}
        </div>
      ) : (
        <div className="p-2 mb-3 bg-white border rounded-3 shadow-sm border-kanri text-muted font-inter small text-center">
          No hay marcas disponibles en esta colección.
        </div>
      )}
    </>
  )
}

export const ProductionManagement = ({
  linked_view,
  collection,
  collections,
  setCollection,
  findCollection,
  findSheets,
  trademarks,
  trademark_tabs,
  fabrics,
  suppliers,
  products,
  fetchProducts,
  aux_trademarks,
  fetchTrademarks,
  fetchCategories,
  errors_create,
  createProduct,
  save,
  opt_status,
  categories,
  fetchSubcategories,
  create_builder,
  update_builder,
  delete_builder,
  errors_builder,
  builders,
  fetchBuilders,
  processes,
  priority_checks,
  priority_levels,
  priority_rules,
  unworked_dates,
  worked_processes,
  ready_references,
  refreshReadyReferences,
}) => {
  const [selectedCollection, setSelectedCollection] = useState(null)
  const [selectedTrademark, setSelectedTrademark] = useState(null)
  const [search, setSearch] = useState('')
  const [loadedSearch, setLoadedSearch] = useState('')
  const [searchError, setSearchError] = useState({ term: null, messages: [] })
  const [loadingSheets, setLoadingSheets] = useState(false)
  const loadedSheets = useRef({ trademarks: null, key: null })
  const sheetLocations = useRef({})
  const sheetsRequest = useRef(0)
  const [loadFailed, setLoadFailed] = useState(false)
  const searched = useRef('')
  const [panel, setPanel] = useState(null)
  const toggleReady = useCallback((open) => setPanel(open ? 'ready' : null), [])
  const toggleReprogram = useCallback((open) => setPanel(open ? 'reprogram' : null), [])
  const readyGroups = useMemo(
    () =>
      (ready_references ?? []).map((group) => ({
        process_id: group.process_id,
        process: group.process,
        items: [
          ...new Set(group.references.map((reference) => reference.code).filter(Boolean)),
        ].map((code) => ({ key: code, code, label: code })),
      })),
    [ready_references],
  )
  const reprogramGroups = useMemo(
    () =>
      (ready_references ?? []).map((group) => ({
        process_id: group.process_id,
        process: group.process,
        items: (unworked_dates ?? [])
          .filter((item) => item.status === 'unworked' && item.process_id === group.process_id)
          .map((item) => ({
            key: `${item.production_order_id}-${item.process_id}`,
            code: item.code,
            label: `${item.reference} · era el ${new Date(
              `${item.date}T00:00:00`,
            ).toLocaleDateString('es-CO', { day: 'numeric', month: 'short' })}`,
          })),
      })),
    [ready_references, unworked_dates],
  )

  const [selectedCategory, setSelectedCategory] = useState(null)
  const [selectedSubcategory, setSelectedSubcategory] = useState(null)
  const [productionChanges, setProductionChanges] = useState({})
  const productionChangesRef = useRef(productionChanges)
  // Copia de cada lote como estaba al empezar a editarlo: al guardar solo se envía lo que cambió respecto a ella
  const originalOrdersRef = useRef({})

  useEffect(() => {
    productionChangesRef.current = productionChanges
  }, [productionChanges])

  useUnsavedChangesGuard(Object.keys(productionChanges).length > 0, 'Gestión de producción')
  const [productionReassignments, setProductionReassignments] = useState({})
  const [productionOriginReassignments, setProductionOriginReassignments] = useState({})
  const [openModalBuilder, setOpenModalBuilder] = useState(false)
  const showModalBuilder = useModalPresence(openModalBuilder)

  useEffect(() => {
    if (!openModalBuilder) return

    fetchTrademarks().catch((error) => console.error('Error obteniendo marcas:', error))
    fetchCategories().catch((error) => console.error('Error obteniendo categorías:', error))
  }, [openModalBuilder])

  const [validated, setValidated] = useState({})
  const [errors, setErrors] = useState({})
  const [hasReassignment, setHasReassignment] = useState({})

  const handleOrderChange = useCallback(
    (technical_sheet_id, production_order, field, value, product_stara = null) => {
      setProductionChanges((prev) => {
        const technicalSheetChanges = prev[technical_sheet_id] ?? {}

        if (product_stara !== null) {
          return { ...prev, [technical_sheet_id]: { ...technicalSheetChanges, product_stara } }
        }

        const orders = technicalSheetChanges.orders ?? {}

        if (!orders[production_order.id]) {
          originalOrdersRef.current[production_order.id] = structuredClone(production_order)
        }

        const currentOrder = orders[production_order.id] ?? production_order

        const normalizedDetails = (currentOrder.production_order_details ?? []).map((detail) => {
          if (detail.model_type === 'App\\Models\\Product') {
            const quantities = detail.production_order_detail_quantities ?? detail.sizes ?? []

            return {
              id: detail.id ?? null,
              destination: detail.destination,
              model_id: detail.model_id,
              model_type: detail.model_type,

              sizes: Array.isArray(quantities)
                ? quantities
                    .filter((size) => Number(size.quantity ?? 0) !== 0)
                    .map((size) => ({
                      id: size.id ?? null,
                      size_id: size.size_id,
                      quantity: Number(size.quantity ?? 0),
                    }))
                : Object.values(quantities)
                    .filter((size) => Number(size.quantity ?? 0) !== 0)
                    .map((size) => ({
                      id: size.id ?? null,
                      size_id: size.size_id,
                      quantity: Number(size.quantity ?? 0),
                    })),
            }
          }

          if (detail.model_type === 'App\\Models\\Supply') {
            return {
              id: detail.id ?? null,
              destination: detail.destination,
              model_id: detail.model_id,
              model_type: detail.model_type,
            }
          }

          return detail
        })

        let updatedProductionOrder = {
          ...currentOrder,
          production_order_details: normalizedDetails,
        }

        if (field === 'color_id') {
          updatedProductionOrder = {
            ...updatedProductionOrder,
            color_id: value,
          }
        }

        if (field === 'reasigned_curve') {
          updatedProductionOrder = {
            ...updatedProductionOrder,
            reasigned_curve: value,
          }
        }

        if (field === 'status') {
          updatedProductionOrder = {
            ...updatedProductionOrder,
            status: value,
          }
        }

        if (field === 'priority') {
          updatedProductionOrder = {
            ...updatedProductionOrder,
            priority: value,
          }
        }

        if (field === 'settings') {
          updatedProductionOrder = {
            ...updatedProductionOrder,
            settings: { ...updatedProductionOrder?.['settings'], ...value },
          }
        }

        if (field === 'date') {
          updatedProductionOrder = {
            ...updatedProductionOrder,
            date: value || null,
          }
        }

        if (field === 'production_place') {
          updatedProductionOrder = {
            ...updatedProductionOrder,
            production_place: value || null,
          }
        }

        if (field === 'supplier_id') {
          updatedProductionOrder = {
            ...updatedProductionOrder,
            supplier_id: value || null,
          }
        }

        if (field === 'fabric_id') {
          const hasSupply = normalizedDetails.some(
            (detail) => detail.model_type === 'App\\Models\\Supply',
          )

          let updatedDetails

          if (hasSupply) {
            updatedDetails = normalizedDetails.map((detail) => {
              if (detail.model_type === 'App\\Models\\Supply') {
                return {
                  ...detail,
                  model_id: value,
                }
              }

              return detail
            })
          } else {
            updatedDetails = [
              ...normalizedDetails,
              {
                id: null,
                destination: null,
                model_id: value,
                model_type: 'App\\Models\\Supply',
              },
            ]
          }

          updatedProductionOrder = {
            ...updatedProductionOrder,
            fabric_id: value || null,
            production_order_details: updatedDetails,
          }
        }

        if (field === 'curve') {
          updatedProductionOrder = {
            ...updatedProductionOrder,
            curve: value,
          }
        }

        if (field === 'programation') {
          updatedProductionOrder = {
            ...updatedProductionOrder,
            programation: value,
          }
        }

        return {
          ...prev,
          [technical_sheet_id]: {
            ...technicalSheetChanges,
            orders: {
              ...orders,
              [production_order.id]: updatedProductionOrder,
            },
          },
        }
      })
    },
    [],
  )

  const handleCreateOrder = useCallback((technical_sheet_id, newOrder) => {
    setProductionChanges((prev) => {
      const technicalSheetChanges = prev[technical_sheet_id] ?? {}
      const orders = technicalSheetChanges.orders ?? {}

      return {
        ...prev,

        [technical_sheet_id]: {
          ...technicalSheetChanges,

          orders: {
            ...orders,

            [newOrder.id]: newOrder,
          },
        },
      }
    })
  }, [])

  const handleDeleteOrder = useCallback((technical_sheet_id, production_order, firstNewCutCode) => {
    setProductionChanges((prev) => {
      const technicalSheetChanges = prev[technical_sheet_id] ?? {}
      const orders = technicalSheetChanges.orders ?? {}

      const { [production_order.id]: _, ...remainingOrders } = orders

      const newOrders = Object.entries(remainingOrders)
        .filter(([_, changes]) => changes.isNew && !changes.deleted)
        .map(([id, changes]) => ({
          id,
          ...changes,
        }))

      let nextCode = firstNewCutCode

      const reorderedOrders = newOrders.reduce((acc, order) => {
        acc[order.id] = {
          ...remainingOrders[order.id],
          cut: nextCode !== null && nextCode <= 90 ? String.fromCharCode(nextCode++) : '',
        }

        return acc
      }, {})

      return {
        ...prev,
        [technical_sheet_id]: {
          ...technicalSheetChanges,
          orders: {
            ...remainingOrders,
            ...reorderedOrders,
          },
        },
      }
    })
  }, [])

  const handleReassignmentsChange = useCallback((technical_sheet_id, order_id, key, changes) => {
    setProductionOriginReassignments((prev) => ({
      ...prev,
      [changes.production_order_id]: {
        ...(prev[changes.production_order_id] ?? {}),
        production_order_id: changes.production_order_id,
        used_for_reassignment: true,
      },
    }))

    setProductionReassignments((prev) => {
      const technicalSheetChanges = prev[technical_sheet_id] ?? {}
      const orders = technicalSheetChanges.orders ?? {}
      const currentOrder = orders[order_id] ?? {}

      let updatedValue

      if (key === 'selected_references') {
        const currentReferences = currentOrder.selected_references ?? []

        const referenceId = String(changes.production_order_id)

        const existingIndex = currentReferences.findIndex(
          (reference) =>
            String(reference.production_order?.id ?? reference.production_order_id) === referenceId,
        )

        if (existingIndex >= 0) {
          updatedValue = currentReferences.map((reference, index) =>
            index === existingIndex ? { ...reference, ...changes } : reference,
          )
        } else {
          updatedValue = [...currentReferences, changes]
        }
      } else if (key === 'curve_original') {
        updatedValue = changes
      } else {
        updatedValue = {
          ...(currentOrder[key] ?? {}),
          ...changes,
        }
      }

      return {
        ...prev,
        [technical_sheet_id]: {
          ...technicalSheetChanges,
          orders: {
            ...orders,
            [order_id]: {
              ...currentOrder,
              [key]: updatedValue,
            },
          },
        },
      }
    })
  }, [])

  const handleDeleteReassignment = useCallback((technical_sheet_id, order_id) => {
    setProductionReassignments((prev) => {
      const technicalSheetChanges = prev[technical_sheet_id]

      if (!technicalSheetChanges?.orders?.[order_id]) {
        return prev
      }

      const { [order_id]: _, ...remainingOrders } = technicalSheetChanges.orders

      return {
        ...prev,
        [technical_sheet_id]: {
          ...technicalSheetChanges,
          orders: remainingOrders,
        },
      }
    })

    setProductionChanges((prev) => {
      const technicalSheetChanges = prev[technical_sheet_id]

      if (!technicalSheetChanges?.orders?.[order_id]) {
        return prev
      }

      const currentOrder = technicalSheetChanges.orders[order_id]

      const { curve, ...remainingOrderChanges } = currentOrder

      return {
        ...prev,
        [technical_sheet_id]: {
          ...technicalSheetChanges,
          orders: {
            ...technicalSheetChanges.orders,
            [order_id]: remainingOrderChanges,
          },
        },
      }
    })
  }, [])

  const pendingLinkedSearch = useRef('')

  useEffect(() => {
    if (!linked_view || !Array.isArray(collections)) return
    const option = collections.find((item) => item.value === linked_view.collection_id)
    if (!option) return
    if (selectedCollection?.value === option.value) {
      setSearch(linked_view.search)
      return
    }
    pendingLinkedSearch.current = linked_view.search
    setSelectedCollection(option)
  }, [linked_view, collections])

  useEffect(() => {
    if (!collection || !pendingLinkedSearch.current) return
    setSearch(pendingLinkedSearch.current)
    pendingLinkedSearch.current = ''
  }, [collection])

  useEffect(() => {
    if (!selectedCollection) return

    setSearch('')
    searched.current = ''
    findCollection(selectedCollection.value)
      .catch(() => setLoadFailed(true))
      .finally(() => setLoadedSearch(''))
  }, [selectedCollection])

  useEffect(() => {
    if (!selectedCollection || search === searched.current) return

    const previous = searched.current
    searched.current = search
    findCollection(selectedCollection.value, search ? { search } : undefined)
      .then(() => {
        if (searched.current === search) setLoadedSearch(search)
      })
      .catch((error) => {
        if (searched.current !== search) return
        searched.current = previous
        setSearchError({
          term: search,
          messages: error?.errors?.search ?? [error?.message ?? 'No se pudo realizar la búsqueda.'],
        })
      })
  }, [search])

  useEffect(() => {
    if (!trademarks) return
    const list = Object.values(trademarks)
    const trademark = trademarks[selectedTrademark?.id] ?? (searched.current ? list[0] : undefined)
    if (trademark) {
      const categories = Object.values(trademark.categories)
      const category =
        trademark.categories[selectedCategory?.id] ??
        (searched.current ? categories[0] : selectedCategory)
      setSelectedTrademark(trademark)
      setSelectedCategory(category ?? null)
    } else if (selectedCategory) {
      setSelectedCategory({ ...selectedCategory, subcategories: {} })
    }
  }, [trademarks])

  const categorySubcategories = Object.values(selectedCategory?.subcategories ?? {})
  const currentSubcategory =
    categorySubcategories.find((subcategory) => subcategory.id === selectedSubcategory?.id) ??
    (loadedSearch ? categorySubcategories[0] : null)

  useEffect(() => {
    if (
      !selectedCollection ||
      !trademarks ||
      !selectedTrademark ||
      !selectedCategory ||
      !currentSubcategory
    )
      return
    if (!trademarks[selectedTrademark.id]?.categories[selectedCategory.id]) return

    if (loadedSheets.current.trademarks !== trademarks) {
      loadedSheets.current = { trademarks, key: null }
    }
    const key = `${selectedTrademark.id}-${selectedCategory.id}-${currentSubcategory.id}`
    if (loadedSheets.current.key === key) return
    loadedSheets.current.key = key

    const trademark_id = selectedTrademark.id
    const category_id = selectedCategory.id
    const subcategory_id = currentSubcategory.id
    const request = ++sheetsRequest.current
    const fillCategory = (category, sheets) => ({
      ...category,
      subcategories: Object.fromEntries(
        Object.entries(category.subcategories ?? {}).map(([subcategoryId, subcategory]) => [
          subcategoryId,
          {
            ...subcategory,
            technical_sheets:
              Number(subcategoryId) === Number(subcategory_id)
                ? sheets.filter(
                    (sheet) => Number(sheet.product?.subcategory?.id) === Number(subcategoryId),
                  )
                : [],
          },
        ]),
      ),
    })

    const getSheets = async () => {
      try {
        setLoadingSheets(true)
        const sheets = await findSheets(selectedCollection.value, {
          ...(searched.current ? { search: searched.current } : {}),
          trademark_id,
          category_id,
          subcategory_id,
        })
        sheets.forEach((sheet) => {
          sheetLocations.current[sheet.id] = { trademark_id, category_id, subcategory_id }
        })
        if (loadedSheets.current.trademarks !== trademarks) return

        setSelectedTrademark((prev) =>
          prev && prev.id === trademark_id && prev.categories[category_id]
            ? {
                ...prev,
                categories: {
                  ...prev.categories,
                  [category_id]: fillCategory(prev.categories[category_id], sheets),
                },
              }
            : prev,
        )
        setSelectedCategory((prev) =>
          prev && prev.id === category_id ? fillCategory(prev, sheets) : prev,
        )
      } catch (error) {
        console.error('Error obteniendo fichas técnicas:', error)
      } finally {
        if (request === sheetsRequest.current) setLoadingSheets(false)
      }
    }

    getSheets()
  }, [selectedCategory?.id, selectedTrademark?.id, currentSubcategory?.id, trademarks])

  const sheetsPending =
    !!selectedTrademark &&
    !!selectedCategory &&
    !!currentSubcategory &&
    !!trademarks?.[selectedTrademark.id]?.categories[selectedCategory.id] &&
    (loadingSheets ||
      loadedSheets.current.trademarks !== trademarks ||
      loadedSheets.current.key !==
        `${selectedTrademark.id}-${selectedCategory.id}-${currentSubcategory.id}`)

  const catalogsPending = !fabrics || !suppliers || !processes || !builders

  const errorLocations = Object.keys(errors)
    .map(
      (orderId) =>
        sheetLocations.current[
          Object.keys(productionChanges).find(
            (sheetId) => productionChanges[sheetId].orders?.[orderId],
          )
        ],
    )
    .filter(Boolean)

  const resetWork = () => {
    setProductionChanges({})
    setProductionReassignments({})
    setProductionOriginReassignments({})
    setHasReassignment({})
    setErrors({})
    setValidated({})
  }

  const changeCollection = async () => {
    const result = await Swal.fire({
      title: 'Cambiar Colección',
      html: `<div style="font-size:16px;">
                <strong>Atención:</strong> si cambias de colección, toda la información no guardada se perderá.
                <br /><br />
                <strong>¿Deseas continuar?</strong>
              </div>`,
      icon: 'warning',
      showCancelButton: true,
      confirmButtonColor: '#3085d6',
      cancelButtonColor: '#d33',
      confirmButtonText: 'Sí, cambiar',
      cancelButtonText: 'Cancelar',
    })
    if (!result.isConfirmed) {
      Toast.fire({
        icon: 'info',
        title: 'Acción cancelada',
      })
      return false
    }

    resetWork()
    setSearch('')
    searched.current = ''
    setPanel(null)
    setCollection(null)
    setSelectedCollection(null)
    setSelectedTrademark(null)
    setSelectedCategory(null)
    setSelectedSubcategory(null)
  }

  const getCurveActualized = useCallback(
    (technical_sheet_id, production_order_id) =>
      productionChangesRef.current?.[technical_sheet_id]?.orders?.[production_order_id]?.curve ??
      null,
    [],
  )

  const getProductionChanges = useCallback(() => productionChangesRef.current, [])

  const insertOrderInCategory = (category, technicalSheetId, savedOrder) => {
    if (!category) return category

    const subcategories = Object.fromEntries(
      Object.entries(category.subcategories ?? {}).map(([subcategoryId, subcategory]) => {
        const technicalSheets = (subcategory.technical_sheets ?? []).map((sheet) => {
          if (Number(sheet.id) !== Number(technicalSheetId)) {
            return sheet
          }

          const currentOrders = sheet.production_orders ?? []

          const alreadyExists = currentOrders.some(
            (order) => Number(order.id) === Number(savedOrder.id),
          )

          return {
            ...sheet,
            production_orders: alreadyExists ? currentOrders : [...currentOrders, savedOrder],
          }
        })

        return [
          subcategoryId,
          {
            ...subcategory,
            technical_sheets: technicalSheets,
          },
        ]
      }),
    )

    return {
      ...category,
      subcategories,
    }
  }

  const addSavedOrderToTechnicalSheet = (technicalSheetId, savedOrder) => {
    setSelectedTrademark((prev) => {
      if (!prev) return prev

      const updatedCategories = Object.fromEntries(
        Object.entries(prev.categories ?? {}).map(([categoryId, category]) => [
          categoryId,
          insertOrderInCategory(category, technicalSheetId, savedOrder),
        ]),
      )

      return {
        ...prev,
        categories: updatedCategories,
      }
    })

    setSelectedCategory((prev) =>
      prev ? insertOrderInCategory(prev, technicalSheetId, savedOrder) : prev,
    )
  }

  const updateOrderInCategory = (category, technicalSheetId, updatedOrder) => {
    if (!category) return category

    const subcategories = Object.fromEntries(
      Object.entries(category.subcategories ?? {}).map(([subcategoryId, subcategory]) => {
        const technicalSheets = (subcategory.technical_sheets ?? []).map((sheet) => {
          if (Number(sheet.id) !== Number(technicalSheetId)) {
            return sheet
          }

          const currentOrders = sheet.production_orders ?? []

          const updatedOrders = currentOrders.map((order) => {
            if (Number(order.id) !== Number(updatedOrder.id)) {
              return order
            }

            return {
              ...order,
              ...updatedOrder,
            }
          })

          return {
            ...sheet,
            production_orders: updatedOrders,
          }
        })

        return [
          subcategoryId,
          {
            ...subcategory,
            technical_sheets: technicalSheets,
          },
        ]
      }),
    )

    return {
      ...category,
      subcategories,
    }
  }

  const updateSavedOrderInTechnicalSheet = (technicalSheetId, updatedOrder) => {
    setSelectedTrademark((prev) => {
      if (!prev) return prev

      const updatedCategories = Object.fromEntries(
        Object.entries(prev.categories ?? {}).map(([categoryId, category]) => [
          categoryId,
          updateOrderInCategory(category, technicalSheetId, updatedOrder),
        ]),
      )

      return {
        ...prev,
        categories: updatedCategories,
      }
    })

    setSelectedCategory((prev) =>
      prev ? updateOrderInCategory(prev, technicalSheetId, updatedOrder) : prev,
    )
  }

  const handleSubmit = async (event) => {
    event.preventDefault()
    const result = await Swal.fire({
      title: 'Guardar Información',
      html: `<div style="font-size:14px">
                 Se guardarán todos los cambios realizados sobre los elementos de la colección ${collection.name}.<br/>
                 <strong>¿Deseas continuar?</strong>
               </div>`,
      icon: 'question',
      showCancelButton: true,
      confirmButtonColor: '#3085d6',
      cancelButtonColor: '#d33',
      confirmButtonText: 'Sí, guardar',
      cancelButtonText: 'Cancelar',
    })

    if (result.isConfirmed) {
      const production_orders = Object.entries(productionChanges).flatMap(
        ([technical_sheet_id, technicalSheetData]) =>
          Object.entries(technicalSheetData.orders ?? {}).map(([production_order_id, changes]) => {
            const hasCurve = Array.isArray(changes.curve) && changes.curve.length > 0

            const hasProgramation =
              changes.programation &&
              typeof changes.programation === 'object' &&
              !Array.isArray(changes.programation)

            const currentDetails = changes.production_order_details ?? []

            const supply = currentDetails.find((item) => item.model_type === 'App\\Models\\Supply')

            let products

            if (hasCurve) {
              products = changes.curve
                .filter((item) => item.reference_id !== null)
                .map((item) => ({
                  id: item.id ?? null,
                  destination: item.destination,
                  model_id: item.reference_id,
                  model_type: 'App\\Models\\Product',
                  sizes: item.quantities
                    .filter((size) => size.size_id !== null)
                    .map((size) => ({
                      id: size.id ?? null,
                      size_id: size.size_id,
                      quantity: Number(size.quantity ?? 0),
                    })),
                }))
            } else {
              products = currentDetails.filter((item) => item.model_type === 'App\\Models\\Product')
            }

            let processes

            if (hasProgramation) {
              processes = Object.values(changes.programation)
                .filter((item) => item)
                .filter((item) => {
                  const saved = currentDetails.find(
                    (detail) =>
                      detail.model_type === 'App\\Models\\Process' &&
                      detail.model_id === item.model_id,
                  )

                  return (item.date || null) !== (saved?.settings?.date || null)
                })
                .map((item) => ({
                  id: item.id ?? null,
                  destination: null,
                  model_id: item.model_id,
                  model_type: 'App\\Models\\Process',
                  settings: {
                    date: item.date,
                  },
                }))
            } else {
              processes = currentDetails.filter(
                (item) => item.model_type === 'App\\Models\\Process',
              )
            }
            const otherDetails = currentDetails.filter(
              (item) =>
                item.model_type !== 'App\\Models\\Supply' &&
                item.model_type !== 'App\\Models\\Product' &&
                item.model_type !== 'App\\Models\\Process' &&
                item.model_type !== 'App\\Models\\ProductionOrder',
            )

            const production_order_details = [
              ...(supply ? [supply] : []),
              ...products,
              ...processes,
              ...otherDetails,
            ]

            const is_new = String(production_order_id).startsWith('new-')
            const original = is_new ? null : originalOrdersRef.current[production_order_id]

            return {
              ...changes,
              // undefined = se envía completo (lote nuevo o sin copia original); null = no cambió nada
              edit_payload: original ? buildOrderPayload(changes, original) : undefined,
              original,
              id: production_order_id,
              color_id: changes.color_id ?? changes.color?.[0]?.id ?? null,
              date: String(changes.date ?? '').split('T')[0],
              technical_sheet_id: Number(technical_sheet_id),
              production_order_details,
              ...(changes.reasigned_curve ?? {}),
            }
          }),
      )

      const givingOrderIds = new Set()

      Object.values(productionReassignments ?? {}).forEach((technicalSheetData) => {
        Object.values(technicalSheetData.orders ?? {}).forEach((orderReassignment) => {
          ;(orderReassignment.selected_references ?? []).forEach((reference) => {
            const originOrderId = reference.production_order?.id

            if (originOrderId != null) {
              givingOrderIds.add(Number(originOrderId))
            }
          })
        })
      })

      const receivingOrders = production_orders.filter((order) => hasReassignment?.[order.id])

      const givingOrders = production_orders.filter((order) => givingOrderIds.has(Number(order.id)))

      const reassignmentIds = new Set([
        ...receivingOrders.map((order) => Number(order.id)),
        ...givingOrders.map((order) => Number(order.id)),
      ])

      const normalOrders = production_orders.filter(
        (order) => !reassignmentIds.has(Number(order.id)),
      )

      const removeProductionOrderChange = (production_order) => {
        setErrors(({ [production_order.id]: _, ...remainingErrors }) => remainingErrors)
        setValidated(({ [production_order.id]: _, ...remainingValidated }) => remainingValidated)

        setProductionChanges((prev) => {
          const technicalSheetId = production_order.technical_sheet_id
          const technicalSheetChanges = prev[technicalSheetId]

          if (!technicalSheetChanges) {
            return prev
          }

          const orders = technicalSheetChanges.orders ?? {}
          const { [production_order.id]: _, ...remainingOrders } = orders

          if (Object.keys(remainingOrders).length === 0) {
            const { [technicalSheetId]: __, ...remainingSheets } = prev

            return remainingSheets
          }

          return {
            ...prev,
            [technicalSheetId]: {
              ...technicalSheetChanges,
              orders: remainingOrders,
            },
          }
        })
      }

      const removeCurveFromChange = (production_order) => {
        setProductionChanges((prev) => {
          const technicalSheetChanges = prev[production_order.technical_sheet_id]

          if (!technicalSheetChanges?.orders?.[production_order.id]) {
            return prev
          }

          const { curve, ...remainingOrderChanges } =
            technicalSheetChanges.orders[production_order.id]

          return {
            ...prev,
            [production_order.technical_sheet_id]: {
              ...technicalSheetChanges,
              orders: {
                ...technicalSheetChanges.orders,
                [production_order.id]: remainingOrderChanges,
              },
            },
          }
        })
      }

      let savedCount = 0
      let sentCount = 0
      const savedOriginIds = new Set()
      const savedReceiverIds = new Set()
      const refreshOriginIds = new Set()

      const saveProductionOrder = async (production_order) => {
        sentCount++

        try {
          const { edit_payload, original, ...local_order } = production_order
          const is_new = String(production_order.id).startsWith('new-')

          // Editar un lote guardado envía su id y solo lo que cambió; crear envía todo
          const body =
            is_new || edit_payload === undefined
              ? { ...local_order, id: is_new ? null : Number(production_order.id) }
              : {
                  id: Number(production_order.id),
                  ...edit_payload,
                  ...(production_order.reasigned_curve
                    ? {
                        reasigned_curve: true,
                        reassigned_origins: production_order.reassigned_origins,
                      }
                    : {}),
                }

          const result = await save(body)

          if (result.success) {
            refreshReadyReferences(selectedCollection.value)
            savedCount++

            const savedOrderFromApi = result.data.production_order

            // El lote guardado reemplaza al de pantalla con lo que respondió el servidor
            const savedOrder = {
              ...(original ?? local_order),
              ...savedOrderFromApi,
              isNew: false,
            }

            if (String(production_order.id).startsWith('new-')) {
              addSavedOrderToTechnicalSheet(production_order.technical_sheet_id, savedOrder)
            } else {
              updateSavedOrderInTechnicalSheet(production_order.technical_sheet_id, savedOrder)
            }

            removeProductionOrderChange(production_order)

            for (const origin of production_order.reassigned_origins ?? []) {
              const originOrder = production_orders.find(
                (order) => Number(order.id) === Number(origin.production_order_id),
              )

              if (
                !originOrder ||
                savedOriginIds.has(Number(originOrder.id)) ||
                hasReassignment?.[originOrder.id]
              ) {
                continue
              }

              savedOriginIds.add(Number(originOrder.id))

              const originPayload = originOrder.original
                ? buildOrderPayload(originOrder, originOrder.original, { curve: false })
                : null

              if (!originPayload) {
                removeProductionOrderChange(originOrder)
                continue
              }

              const originSaved = await saveProductionOrder({
                ...originOrder,
                edit_payload: originPayload,
              })

              if (!originSaved) {
                removeCurveFromChange(originOrder)
              }
            }

            if (production_order.reassigned_origins?.length) {
              savedReceiverIds.add(String(production_order.id))

              production_order.reassigned_origins.forEach((origin) =>
                refreshOriginIds.add(Number(origin.production_order_id)),
              )

              const usedOriginIds = new Set()

              Object.values(productionReassignments ?? {}).forEach((technicalSheetData) => {
                Object.entries(technicalSheetData.orders ?? {}).forEach(
                  ([receiverId, orderReassignment]) => {
                    if (savedReceiverIds.has(String(receiverId))) return
                    ;(orderReassignment.selected_references ?? []).forEach((reference) =>
                      usedOriginIds.add(
                        Number(reference.production_order?.id ?? reference.production_order_id),
                      ),
                    )
                  },
                )
              })

              setProductionReassignments((prev) => {
                const technicalSheetChanges = prev[production_order.technical_sheet_id]

                if (!technicalSheetChanges?.orders?.[production_order.id]) {
                  return prev
                }

                const { [production_order.id]: _, ...remainingOrders } =
                  technicalSheetChanges.orders

                return {
                  ...prev,
                  [production_order.technical_sheet_id]: {
                    ...technicalSheetChanges,
                    orders: remainingOrders,
                  },
                }
              })

              setProductionOriginReassignments((prev) =>
                Object.fromEntries(
                  Object.entries(prev).filter(
                    ([originId]) =>
                      !refreshOriginIds.has(Number(originId)) ||
                      usedOriginIds.has(Number(originId)),
                  ),
                ),
              )
            }

            setHasReassignment((prev) => {
              const updated = { ...prev }

              delete updated[production_order.id]

              if (
                String(production_order.id).startsWith('new-') &&
                result.data?.production_order?.id
              ) {
                delete updated[result.data.production_order.id]
              }

              return updated
            })
            return true
          }

          setErrors((prev) => ({
            ...prev,
            [production_order.id]: result.error.errors,
          }))

          setValidated((prev) => ({
            ...prev,
            [production_order.id]: true,
          }))

          return false
        } catch (error) {
          console.error('ERROR CAPTURADO:', error)

          setErrors((prev) => ({
            ...prev,
            [production_order.id]: error,
          }))

          setValidated((prev) => ({
            ...prev,
            [production_order.id]: true,
          }))

          return false
        }
      }

      // Un lote que no cambió no se envía: solo se descarta su borrador
      const unchangedOrders = normalOrders.filter((order) => order.edit_payload === null)
      unchangedOrders.forEach(removeProductionOrderChange)

      const ordersToSave = [
        ...receivingOrders,
        ...normalOrders.filter((order) => order.edit_payload !== null),
      ]

      if (ordersToSave.length === 0) {
        Toast.fire({ icon: 'info', title: 'No hay cambios para guardar' })
        return
      }

      for (const production_order of ordersToSave) {
        const reassignmentData =
          productionReassignments?.[production_order.technical_sheet_id]?.orders?.[
            production_order.id
          ]

        const isReceivingOrder = Boolean(hasReassignment?.[production_order.id])

        await saveProductionOrder({
          ...production_order,

          ...(isReceivingOrder
            ? {
                reasigned_curve: true,
                reassigned_origins: (reassignmentData?.selected_references ?? []).map((item) => ({
                  production_order_id: item.production_order_id,
                  reassigned_details: item.reassigned_details,
                  selected_rows: item.selected_rows,
                })),
              }
            : {}),
        })
      }

      if (
        refreshOriginIds.size > 0 &&
        selectedTrademark &&
        selectedCategory &&
        currentSubcategory
      ) {
        try {
          const sheets = await findSheets(selectedCollection.value, {
            ...(searched.current ? { search: searched.current } : {}),
            trademark_id: selectedTrademark.id,
            category_id: selectedCategory.id,
            subcategory_id: currentSubcategory.id,
          })

          sheets.forEach((sheet) =>
            (sheet.production_orders ?? []).forEach((order) => {
              if (!refreshOriginIds.has(Number(order.id))) return

              updateSavedOrderInTechnicalSheet(sheet.id, order)

              if (originalOrdersRef.current[order.id]) {
                originalOrdersRef.current[order.id] = structuredClone(order)
              }
            }),
          )
        } catch (error) {
          console.error('Error actualizando los lotes de origen:', error)
        }
      }

      Toast.fire({
        icon: savedCount === sentCount ? 'success' : 'warning',
        title: `Se guardaron ${savedCount} de ${sentCount} órdenes de producción`,
      })
    } else {
      Toast.fire({
        icon: 'info',
        title: 'Acción cancelada',
      })
    }
  }

  if (loadFailed) {
    return <ErrorScreen code="500" />
  }

  if (!Array.isArray(collections)) {
    return <ManagementSkeleton />
  }

  return (
    <CCard className="mb-4 p-3 p-md-4 shadow-sm border-0 animate-fade-in">
      <div className="d-flex flex-wrap align-items-center justify-content-between gap-2 mb-4">
        <div className="d-flex">
          <IoMdArrowDropright className="text-kanri-red" size={32} />
          <div className="d-flex flex-column">
            <span
              className="fw-bold font-montserrat text-kanri-strong"
              style={{ fontSize: '1.2rem', lineHeight: '1.1' }}
            >
              Gestión de Programación de Producción
            </span>
            <span
              className="font-inter text-kanri-muted"
              style={{ fontSize: '.80rem', fontWeight: 400, marginTop: '2px' }}
            >
              Administra las programaciones disponibles
            </span>
          </div>
        </div>
      </div>
      <div className="animate-fade-in px-0 px-md-4">
        {!selectedCollection ? (
          <>
            <div className="mb-3 animate-fade-in">
              <Select
                noOptionsMessage={noOptions('colecciones')}
                options={collections}
                value={selectedCollection}
                onChange={(option) => {
                  resetWork()
                  setSelectedCollection(option)
                }}
                placeholder="Seleccionar colección..."
                isSearchable
                styles={selectStyles}
              />
            </div>
            <div
              className="d-flex flex-column align-items-center text-center p-4"
              style={{
                color: 'var(--kanri-gray-400)',
              }}
            >
              <MousePointerClick size={60} strokeWidth={1.5} className="d-none d-md-block" />
              <div className="mt-3 fw-semibold fs-5 font-montserrat">
                Ninguna colección seleccionada
              </div>
              <div className="mt-2 font-inter">Elige una colección para comenzar la gestión</div>
            </div>
          </>
        ) : !collection ? (
          <CollectionSkeleton />
        ) : (
          <div className="animate-fade-in">
            <div className="d-flex flex-column flex-md-row align-items-stretch align-items-md-center justify-content-between gap-3 p-3 p-md-4 rounded-2 bg-white border border-dashed border-1 position-relative overflow-hidden border-kanri bg-kanri-gray-50">
              <div className="d-flex align-items-center gap-3">
                <div
                  className="d-none d-md-flex align-items-center justify-content-center rounded-2 text-white shadow-sm bg-kanri-navy"
                  style={{ width: '50px', height: '50px' }}
                >
                  <FolderKanban size={24} />
                </div>
                <div>
                  <span
                    className="d-block font-inter fw-bold uppercase tracking-wider text-secondary mb-1"
                    style={{ fontSize: '0.72rem', letterSpacing: '0.05em' }}
                  >
                    Colección Activa
                  </span>
                  <h4
                    className="font-montserrat fw-bold mb-1 text-dark text-kanri-strong"
                    style={{ fontSize: '1.2rem' }}
                  >
                    {collection?.name}
                  </h4>
                  <p
                    className="font-montserrat text-muted mb-0 fs-sm"
                    style={{ fontWeight: '500' }}
                  >
                    {collection?.description}
                  </p>
                  <div
                    className="d-flex align-items-center flex-wrap gap-2 mt-1 font-inter fw-semibold"
                    style={{ fontSize: '.78rem', color: 'var(--kanri-gray-400)' }}
                  >
                    <span>
                      Código · <span className="text-kanri-body">{collection?.settings?.code}</span>
                    </span>
                    <span style={{ opacity: 0.4 }}>•</span>
                    <span>
                      Vigencia ·{' '}
                      <span className="text-kanri-body">
                        {collection?.settings?.start_date} — {collection?.settings?.end_date}
                      </span>
                    </span>
                  </div>
                </div>
              </div>
              <div className="d-flex flex-column align-items-stretch gap-2 font-inter collection-actions">
                <ReferencesPanel
                  icon={CalendarClock}
                  label="Programar"
                  title="Por programar"
                  tone=""
                  groups={readyGroups}
                  open={panel === 'ready'}
                  onToggle={toggleReady}
                  search={search}
                  onPick={setSearch}
                />
                <ReferencesPanel
                  icon={CalendarX}
                  label="Reprogramar"
                  title="Por reprogramar"
                  tone="reprogram-references"
                  groups={reprogramGroups}
                  open={panel === 'reprogram'}
                  onToggle={toggleReprogram}
                  search={search}
                  onPick={setSearch}
                />
                <CButton
                  className="d-flex align-items-center gap-2 px-3 font-inter button-change-solid"
                  size="sm"
                  onClick={() => {
                    changeCollection()
                  }}
                >
                  <ArrowDownUp size={15} />
                  Cambiar colección
                </CButton>
                {Object.values(productionChanges || {}).length > 0 && (
                  <CButton
                    className="d-flex align-items-center gap-2 px-3 font-inter button-save-changes"
                    size="sm"
                    onClick={handleSubmit}
                  >
                    <Save size={16} strokeWidth={2.5} />
                    Guardar Cambios
                  </CButton>
                )}
                <CButton
                  color="primary"
                  size="sm"
                  className="d-flex align-items-center gap-2 px-3 shadow-sm font-inter"
                  onClick={() => setOpenModalBuilder(true)}
                >
                  <Settings2 size={16} />
                  G. del Constructor
                </CButton>
              </div>
              <div
                className="position-absolute top-0 start-0 h-100 bg-kanri-navy"
                style={{ width: '4px' }}
              />
            </div>
            <div className="mt-3">
              <BrandRow
                trademark_tabs={trademark_tabs}
                trademarks={trademarks}
                selectedTrademark={selectedTrademark}
                errorLocations={errorLocations}
                onSelect={(trademark) => {
                  setSelectedTrademark(trademark)
                  setSelectedCategory(null)
                  setSelectedSubcategory(null)
                }}
                search={search}
                onSearch={setSearch}
                searching={search !== loadedSearch && searchError.term !== search}
                searchError={searchError.term === search ? searchError.messages : []}
              />
              {selectedTrademark ? (
                <>
                  <PillRow
                    title="Categorías asociadas a la marca"
                    singular="categoría"
                    plural="categorías"
                    items={Object.values(
                      trademark_tabs[selectedTrademark.id]?.categories ??
                        selectedTrademark.categories,
                    ).map((category) => ({
                      id: category.id,
                      name: category.name,
                      disabled:
                        !trademarks[selectedTrademark.id]?.categories[category.id] ||
                        !selectedTrademark.categories[category.id],
                      hasErrors: errorLocations.some(
                        (location) =>
                          location.trademark_id === selectedTrademark.id &&
                          location.category_id === category.id,
                      ),
                    }))}
                    selectedId={selectedCategory?.id}
                    errorTip="Esta categoría tiene órdenes de producción con errores pendientes por corregir"
                    empty="No hay categorías asociadas a esta marca."
                    onSelect={(item) => {
                      setSelectedSubcategory(null)
                      setSelectedCategory(
                        selectedCategory?.id === item.id
                          ? null
                          : selectedTrademark.categories[item.id],
                      )
                    }}
                  />
                  {selectedCategory && (
                    <PillRow
                      title="Subcategorías asociadas a la categoría"
                      singular="subcategoría"
                      plural="subcategorías"
                      items={categorySubcategories.map((subcategory) => ({
                        id: subcategory.id,
                        name: subcategory.name,
                        hasErrors: errorLocations.some(
                          (location) =>
                            location.trademark_id === selectedTrademark.id &&
                            location.category_id === selectedCategory.id &&
                            location.subcategory_id === subcategory.id,
                        ),
                      }))}
                      selectedId={currentSubcategory?.id}
                      errorTip="Esta subcategoría tiene órdenes de producción con errores pendientes por corregir"
                      empty="No hay subcategorías asociadas a esta categoría."
                      onSelect={(item) =>
                        setSelectedSubcategory(
                          currentSubcategory?.id === item.id
                            ? null
                            : categorySubcategories.find(
                                (subcategory) => subcategory.id === item.id,
                              ),
                        )
                      }
                    />
                  )}
                  <div className="mt-4 p-3 rounded-4 border bg-white border-kanri">
                    {selectedCategory ? (
                      <div
                        key={selectedCategory.id}
                        className="smooth-transition d-flex flex-column gap-5"
                      >
                        {sheetsPending || (currentSubcategory && catalogsPending) ? (
                          <TableSkeleton />
                        ) : currentSubcategory ? (
                          <div className="d-flex flex-column gap-4">
                            {[currentSubcategory].map((subcategory, index) => (
                              <div
                                key={subcategory.id}
                                className="bg-white border rounded-3 border-kanri subcategory-card-in"
                                style={{ animationDelay: `${Math.min(index, 5) * 80}ms` }}
                              >
                                <div className="table-responsive">
                                  <ManagementProductionOrders
                                    technical_sheets={subcategory.technical_sheets}
                                    sizes={selectedTrademark.sizes}
                                    onCreateOrder={handleCreateOrder}
                                    onDeleteOrder={handleDeleteOrder}
                                    onOrderChange={handleOrderChange}
                                    onReassignmentsChange={handleReassignmentsChange}
                                    production_changes={productionChanges}
                                    production_reassignments={productionReassignments}
                                    fabrics={fabrics}
                                    suppliers={suppliers}
                                    products={products}
                                    fetchProducts={fetchProducts}
                                    aux_trademarks={aux_trademarks}
                                    fetchTrademarks={fetchTrademarks}
                                    errors_create={errors_create}
                                    createProduct={createProduct}
                                    getCurveActualized={getCurveActualized}
                                    getProductionChanges={getProductionChanges}
                                    onDeleteReassignment={handleDeleteReassignment}
                                    productionOriginReassignments={productionOriginReassignments}
                                    errors={errors}
                                    opt_status={opt_status}
                                    builders={builders}
                                    processes={processes}
                                    hasReassignment={hasReassignment}
                                    setHasReassignment={setHasReassignment}
                                    priority_checks={priority_checks}
                                    priority_levels={priority_levels}
                                    priority_rules={priority_rules}
                                    unworked_dates={unworked_dates}
                                    worked_processes={worked_processes}
                                  />
                                </div>
                              </div>
                            ))}
                          </div>
                        ) : (
                          <div className="d-flex flex-column align-items-center text-center py-5 text-muted font-inter bg-white border rounded-3 border-dashed border-kanri">
                            {loadedSearch ? (
                              <p className="mb-0 small fw-medium">
                                No se encontró la referencia{' '}
                                <span className="fw-bold">{loadedSearch}</span> en esta colección.
                              </p>
                            ) : (
                              <p className="mb-0 small fw-medium">
                                {categorySubcategories.length
                                  ? 'Selecciona una de las subcategorías para cargar sus programaciones de producción.'
                                  : 'Esta categoría aún no tiene subcategorías asociadas.'}
                              </p>
                            )}
                          </div>
                        )}
                      </div>
                    ) : (
                      <div className="text-center py-5 text-muted font-inter">
                        {loadedSearch && !Object.keys(trademarks ?? {}).length ? (
                          <p className="mb-0 small fw-medium">
                            No se encontró la referencia{' '}
                            <span className="fw-bold">{loadedSearch}</span> en esta colección.
                          </p>
                        ) : (
                          <p className="mb-0 small fw-medium">
                            Selecciona una de las categorías para ver sus subcategorías.
                          </p>
                        )}
                      </div>
                    )}
                  </div>
                </>
              ) : (
                <div className="mt-4 text-center py-5 text-muted font-inter bg-white border rounded-3 border-dashed">
                  {loadedSearch && !Object.keys(trademarks ?? {}).length ? (
                    <p className="mb-0 small fw-medium">
                      No se encontró la referencia <span className="fw-bold">{loadedSearch}</span>{' '}
                      en esta colección.
                    </p>
                  ) : (
                    <p className="mb-0 small fw-medium">
                      Selecciona una de las marcas de arriba para visualizar sus respectivas
                      programaciones de producción.
                    </p>
                  )}
                </div>
              )}
            </div>
          </div>
        )}
      </div>

      {showModalBuilder && (
        <ModalBuilderCurveProgramationManagement
          trademarks={aux_trademarks}
          categories={categories}
          fetchSubcategories={fetchSubcategories}
          openModalBuilder={openModalBuilder}
          setOpenModalBuilder={setOpenModalBuilder}
          create_builder={create_builder}
          update_builder={update_builder}
          delete_builder={delete_builder}
          errors_builder={errors_builder}
          builders={builders}
          fetchBuilders={fetchBuilders}
        />
      )}
    </CCard>
  )
}

export default ProductionManagement
