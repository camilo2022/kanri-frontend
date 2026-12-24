import { useEffect, useState, useMemo, useCallback, useRef } from 'react'
import {
  CCard,
  CSpinner,
  CNav,
  CNavItem,
  CNavLink,
  CButton,
  CModal,
  CModalTitle,
  CModalBody,
  CModalFooter,
} from '@coreui/react'
import AppTooltip from '@/components/AppTooltip'
import {
  FolderKanban,
  MousePointerClick,
  Bookmark,
  ArrowDownUp,
  Plus,
  Save,
  RefreshCcw,
  BadgeAlert,
  ChevronLeft,
  ChevronRight,
} from 'lucide-react'
import Select from 'react-select'
import { IoMdArrowDropright } from 'react-icons/io'
import ManagementSkeleton from '@/components/ManagementSkeleton'
import ErrorScreen from '@/components/ErrorScreen'
import CollectionSkeleton from '@/components/CollectionSkeleton'
import TableSkeleton from '@/components/TableSkeleton'
import PillRow from '@/components/PillRow'
import { updateSheets } from '@/utils/collectionData'
import Swal from 'sweetalert2'
import { Toast } from '@/components/Toast'
import { tableSelectStyles, selectStyles } from '@/components/StyleManagementCollection'
import CollectionManagementService from '../../../services/collection_management.service'
import ManagementCollectionTechnicalSheet from '@/components/ManegementCollectionTechnicalSheet'
import { useSelector, useDispatch } from 'react-redux'
import { useBlocker } from 'react-router-dom'
import noOptions from '@/utils/noOptions'
import ModalHeader from '@/components/ModalHeader'

const trademarkHasErrors = (trademark, errors) =>
  Object.values(trademark.categories ?? {}).some((category) =>
    Object.values(category.subcategories ?? {}).some((subcategory) =>
      Object.values(subcategory.technical_sheets ?? {}).some((sheet) => errors[sheet.id]),
    ),
  )

const BrandRow = ({ trademarks, selectedBrand, errors, onSelect }) => {
  const scrollerRef = useRef(null)
  const trackRef = useRef(null)
  const [position, setPosition] = useState({ start: true, end: true })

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

  const withErrors = trademarks.filter((trademark) => trademarkHasErrors(trademark, errors)).length

  return (
    <>
      <div className="d-flex flex-wrap align-items-center justify-content-between gap-2 mb-2 px-1">
        <div className="d-flex flex-wrap align-items-center gap-2">
          <Bookmark className="text-kanri-navy" size={18} />
          <span className="font-montserrat fw-bold text-dark" style={{ fontSize: '0.95rem' }}>
            Marcas asociadas a la colección
          </span>
          {trademarks.length > 0 && (
            <span className="brand-row-range font-inter">
              {trademarks.length} {trademarks.length === 1 ? 'marca' : 'marcas'}
            </span>
          )}
        </div>
        {withErrors > 0 && (
          <span className="brand-errors-alert font-inter">
            <BadgeAlert size={15} />
            {withErrors} {withErrors === 1 ? 'marca con errores' : 'marcas con errores'}
          </span>
        )}
      </div>
      {trademarks.length > 0 ? (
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
              {trademarks.map((trademark) => {
                const isSelected = selectedBrand?.id === trademark.id
                const hasErrors = trademarkHasErrors(trademark, errors)
                return (
                  <CNavItem key={trademark.id}>
                    <CNavLink
                      className={`font-montserrat fw-semibold rounded-2 gap-2 py-2 px-3 text-nowrap transition-all ${hasErrors ? 'trademark-link-error' : 'trademark-link'} ${
                        isSelected ? (hasErrors ? 'active-brand-error' : 'active-brand') : ''
                      } `}
                      active={isSelected}
                      onClick={() => onSelect(trademark)}
                    >
                      {trademark.name}
                      {hasErrors && (
                        <AppTooltip
                          className="font-inter"
                          content="Esta marca tiene fichas tecnicas con errores pendientes por corregir"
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

export const CollectionManagement = ({
  collections,
  processes,
  supplyTypes,
  supplies,
  garmentTypes,
  washTones,
  bootTypes,
  auxTrademark,
  auxCategories,
  fetchSubcategories,
  fetchGarmentTypes,
  fetchWashTones,
  fetchBootTypes,
  fetchTrademarks,
  fetchCollections,
  fetchProcesses,
  fetchSupplyTypes,
  fetchCategories,
  fetchTypologies,
  auxSubcategories,
  save,
  typologies,
}) => {
  const dispath = useDispatch()
  const technicalSheets = useSelector((state) => state.technicalSheetsModified)
  const [data, setData] = useState({})
  const [selected, setSelected] = useState(null)
  const [selectedBrand, setSelectedBrand] = useState(null)
  const [selectedCategory, setSelectedCategory] = useState(null)
  const [selectedSubcategory, setSelectedSubcategory] = useState(null)
  const [collection, setCollection] = useState(null)
  const [loadingCollection, setLoadingCollection] = useState(false)
  const [loadingSheets, setLoadingSheets] = useState(false)

  const [brandModalOpen, setBrandModalOpen] = useState(false)
  const [selectedNewBrand, setSelectedNewBrand] = useState(null)
  const [categoryModalOpen, setCategoryModalOpen] = useState(false)
  const [selectedNewCategory, setSelectedNewCategory] = useState(null)
  const [subcategoryModalOpen, setSubcategoryModalOpen] = useState(false)
  const [selectedNewSubcategory, setSelectedNewSubcategory] = useState(null)

  const [modified, setModified] = useState({})
  const [validated, setValidated] = useState({})
  const [errors, setErrors] = useState({})
  const collectionRequest = useRef(0)
  const sheetsRequest = useRef(0)
  const loadedSheets = useRef(new Set())
  const [loadFailed, setLoadFailed] = useState(false)

  const hasUnsaved = Object.keys(technicalSheets).length > 0

  useEffect(() => {
    if (!hasUnsaved) return

    const warn = (event) => {
      event.preventDefault()
      event.returnValue = true
    }

    window.addEventListener('beforeunload', warn)

    return () => window.removeEventListener('beforeunload', warn)
  }, [hasUnsaved])

  const blocker = useBlocker(
    ({ currentLocation, nextLocation }) =>
      hasUnsaved && currentLocation.pathname !== nextLocation.pathname,
  )

  useEffect(() => {
    if (blocker.state !== 'blocked') return

    Swal.fire({
      title: 'Salir de Gestión de colecciones',
      html: `<div style="font-size:16px;">
              <strong>Atención:</strong> si sales, toda la información no guardada se perderá.
              <br /><br />
              <strong>¿Deseas continuar?</strong>
            </div>`,
      icon: 'warning',
      showCancelButton: true,
      confirmButtonColor: '#3085d6',
      cancelButtonColor: '#d33',
      confirmButtonText: 'Sí, salir',
      cancelButtonText: 'Cancelar',
    }).then((result) => {
      if (result.isConfirmed) {
        blocker.proceed()
        return
      }

      Toast.fire({
        icon: 'info',
        title: 'Acción cancelada',
      })
      blocker.reset()
    })
  }, [blocker])

  useEffect(
    () => () => {
      dispath({
        type: 'DELETE_TECHNICAL_SHEETS',
      })
    },
    [dispath],
  )

  useEffect(() => {
    if (!selectedCategory) return
    fetchSubcategories(selectedCategory.id)
  }, [selectedCategory])

  useEffect(() => {
    const request = ++collectionRequest.current
    if (!selected) return

    const getCollection = async () => {
      try {
        setLoadingCollection(true)
        const response = await CollectionManagementService.find(selected.value)
        if (request !== collectionRequest.current) return
        loadedSheets.current = new Set()
        setCollection(response.data.collection)
        const map = {}

        Object.values(response.data.collection.tree).forEach((trademark) => {
          map[trademark.id] = {
            ...trademark,
            categories: Object.values(trademark.categories).reduce((categoriesAcc, category) => {
              categoriesAcc[category.id] = {
                ...category,
                subcategories: Object.values(category.subcategories).reduce(
                  (subcategoriesAcc, subcategory) => {
                    subcategoriesAcc[subcategory.id] = { ...subcategory, technical_sheets: {} }
                    return subcategoriesAcc
                  },
                  {},
                ),
              }
              return categoriesAcc
            }, {}),
          }
        })

        setData(map)
      } catch (error) {
        console.error('Error obteniendo colecciones:', error)
        if (request === collectionRequest.current) setLoadFailed(true)
      } finally {
        if (request === collectionRequest.current) setLoadingCollection(false)
      }
    }

    getCollection()
  }, [selected])

  useEffect(() => {
    const request = ++sheetsRequest.current
    if (!selectedSubcategory || !selectedCategory || !selectedBrand || !collection) {
      setLoadingSheets(false)
      return
    }
    const brandId = selectedBrand.id
    const categoryId = selectedCategory.id
    const subcategoryId = selectedSubcategory.id
    const key = `${brandId}-${categoryId}-${subcategoryId}`
    if (loadedSheets.current.has(key)) {
      setLoadingSheets(false)
      return
    }

    const getSheets = async () => {
      try {
        setLoadingSheets(true)
        const response = await CollectionManagementService.find(collection.id, {
          trademark_id: brandId,
          category_id: categoryId,
          subcategory_id: subcategoryId,
        })
        if (request !== sheetsRequest.current) return
        loadedSheets.current.add(key)

        const fetched = response.data.collection.technical_sheets.reduce((acc, aux) => {
          acc[aux.id] = {
            ...aux,
            supplies: aux.supplies.reduce((suppliesAcc, supply) => {
              const supplyTypeId = supply.supply_type?.[0]?.id
              if (supplyTypeId) suppliesAcc[supplyTypeId] = supply
              return suppliesAcc
            }, {}),
            technical_sheet_details: aux.technical_sheet_details.reduce((processesAcc, process) => {
              processesAcc[process.model_id] = process
              return processesAcc
            }, {}),
            photo_d_original: aux.photo_d,
            photo_t_original: aux.photo_t,
          }
          return acc
        }, {})

        setData((prev) => {
          const category = prev[brandId]?.categories[categoryId]
          const subcategory = category?.subcategories[subcategoryId]
          if (!subcategory) return prev

          return {
            ...prev,
            [brandId]: {
              ...prev[brandId],
              categories: {
                ...prev[brandId].categories,
                [categoryId]: {
                  ...category,
                  subcategories: {
                    ...category.subcategories,
                    [subcategoryId]: {
                      ...subcategory,
                      technical_sheets: {
                        ...fetched,
                        ...Object.fromEntries(
                          Object.entries(subcategory.technical_sheets ?? {}).filter(
                            ([sheetId]) =>
                              String(sheetId).startsWith('temp') || technicalSheets[sheetId],
                          ),
                        ),
                      },
                    },
                  },
                },
              },
            },
          }
        })
      } catch (error) {
        console.error('Error obteniendo fichas técnicas:', error)
      } finally {
        if (request === sheetsRequest.current) setLoadingSheets(false)
      }
    }

    getSheets()
  }, [selectedSubcategory?.id, selectedCategory?.id, selectedBrand?.id, collection?.id])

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
      let total = 0
      for (const sheet of Object.values(technicalSheets)) {
        try {
          const aux = {
            id: String(sheet.id).startsWith('temp') ? null : sheet.id,
            code: sheet.code,
            product: {
              id: sheet.product.id,
              code: sheet.product.code,
              subcategory_id: sheet.product.subcategory_id,
              trademark_id: sheet.product.trademark_id,
            },
            collection_id: sheet.collection_id,
            garment_type_id: sheet.garment_type_id,
            wash_tone_id: sheet.wash_tone_id,
            boot_type_id: sheet.boot_type_id,
            observation: sheet.observation,
            status: sheet.status,
            supplies: Object.values(sheet.supplies)
              .map((item) => item?.id)
              .filter(Boolean),
            technical_sheet_details: Object.values(sheet.technical_sheet_details).map((item) => ({
              model_type: item.model_type,
              model_id: item.model_id,
              typology: item.typology?.[0]?.id ?? '',
              status: item.status,
              settings: item.settings || [],
            })),
            photo_d: sheet.photo_d !== null ? sheet.photo_d : [],
            photo_t: sheet.photo_t !== null ? sheet.photo_t : [],
          }

          const result = await save(aux)

          if (result.success) {
            dispath({
              type: 'REMOVE_TECHNICAL_SHEETS',
              payload: {
                id: sheet.id,
              },
            })
            setErrors((prev) => {
              const update = { ...prev }
              delete update[sheet.id]
              return update
            })
            setValidated((prev) => {
              const update = { ...prev }
              delete update[sheet.id]
              return update
            })
            setModified((prev) => {
              const update = { ...prev }
              delete update[sheet.id]
              return update
            })

            setData((prev) => {
              const suppliesBySupplyType = result.data?.technical_sheet?.supplies?.reduce(
                (suppliesAcc, supply) => {
                  const supplyTypeId = supply.supply_type?.[0]?.id
                  if (supplyTypeId) suppliesAcc[supplyTypeId] = supply
                  return suppliesAcc
                },
                {},
              )

              const processesByDetails =
                result.data?.technical_sheet?.technical_sheet_details?.reduce(
                  (processesAcc, process) => {
                    processesAcc[process.model_id] = process
                    return processesAcc
                  },
                  {},
                )

              const subcategoryId = sheet?.product?.subcategory?.id
              const categoryId =
                sheet?.product?.subcategory?.category?.[0]?.id ?? selectedCategory?.id

              return updateSheets(prev, selectedBrand.id, categoryId, subcategoryId, (sheets) => {
                const rest = { ...sheets }
                delete rest[sheet.id]

                return {
                  ...rest,
                  [result.data.technical_sheet.id]: {
                    ...result.data.technical_sheet,
                    photo_d_original: result.data.technical_sheet.photo_d,
                    photo_t_original: result.data.technical_sheet.photo_t,
                    supplies: suppliesBySupplyType,
                    technical_sheet_details: processesByDetails,
                  },
                }
              })
            })
            total += 1
          } else {
            setErrors((prev) => ({
              ...prev,
              [sheet.id]: result.error,
            }))
            setValidated((prev) => ({
              ...prev,
              [sheet.id]: true,
            }))
          }
        } catch (error) {
          Toast.fire({
            icon: 'error',
            title: 'No se pudo validar la ficha técnica. Inténtalo de nuevo.',
          })
        }
      }

      if (total === Object.keys(technicalSheets).length) {
        Toast.fire({
          icon: 'success',
          title: `Se guardaron todas las fichas técnicas modificadas`,
        })
        return
      }

      Toast.fire({
        icon: 'warning',
        title: `Se guardaron ${total} de ${Object.keys(technicalSheets).length} fichas técnicas`,
      })
    } else {
      Toast.fire({
        icon: 'info',
        title: 'Acción cancelada',
      })
    }
  }

  const trademarks = useMemo(() => {
    return Object.values(data) || {}
  }, [data, data])

  const categories = useMemo(() => {
    if (!selectedBrand) return []
    return Object.values(data[selectedBrand.id]?.categories || {})
  }, [data, selectedBrand])

  const subcategories = useMemo(() => {
    if (!selectedCategory) return []
    return Object.values(
      data[selectedBrand.id]?.categories[selectedCategory.id]?.subcategories || {},
    )
  }, [data, selectedCategory])

  const currentSubcategory = useMemo(
    () => subcategories.find((subcategory) => subcategory.id === selectedSubcategory?.id) ?? null,
    [subcategories, selectedSubcategory],
  )

  const resetWork = () => {
    setErrors({})
    setValidated({})
    setModified({})
    dispath({
      type: 'DELETE_TECHNICAL_SHEETS',
    })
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
    setSelected(null)
    setCollection(null)
    setSelectedBrand(null)
    setSelectedCategory(null)
    setSelectedSubcategory(null)
    resetWork()
  }

  const garmentTypesMap = useMemo(() => {
    return Object.fromEntries(garmentTypes?.map((item) => [item.value, item]) || [])
  }, [garmentTypes])

  const washTonesMap = useMemo(() => {
    return Object.fromEntries(washTones?.map((item) => [item.value, item]) || [])
  }, [washTones])

  const bootTypesMap = useMemo(() => {
    return Object.fromEntries(bootTypes?.map((item) => [item.value, item]) || [])
  }, [bootTypes])

  const addTrademark = useCallback(() => {
    if (!selectedNewBrand) {
      Toast.fire({
        icon: 'warning',
        title: 'Por favor, selecciona una marca.',
      })
      return
    }

    setData((prev) => ({
      ...prev,
      [selectedNewBrand.id]: selectedNewBrand,
    }))

    Toast.fire({
      icon: 'success',
      title: 'Marca asociada correctamente',
    })

    setSelectedNewBrand(null)
    setBrandModalOpen(false)
  }, [selectedNewBrand])

  const addCategory = useCallback(() => {
    if (!selectedNewCategory) {
      Toast.fire({
        icon: 'warning',
        title: 'Por favor, selecciona una categoría.',
      })
      return
    }

    const { subcategories: deleted, ...newCategory } = selectedNewCategory

    setData((prev) => ({
      ...prev,
      [selectedBrand.id]: {
        ...prev[selectedBrand.id],
        categories: {
          ...prev[selectedBrand.id].categories,
          [selectedNewCategory.id]: newCategory,
        },
      },
    }))

    Toast.fire({
      icon: 'success',
      title: 'Categoría asociada correctamente',
    })

    setSelectedNewCategory(null)
    setCategoryModalOpen(false)
  }, [selectedNewCategory, selectedBrand])

  const addSubcategory = useCallback(() => {
    if (!selectedNewSubcategory) {
      Toast.fire({
        icon: 'warning',
        title: 'Por favor, selecciona una subcategoría.',
      })
      return
    }

    setData((prev) => ({
      ...prev,
      [selectedBrand.id]: {
        ...prev[selectedBrand.id],
        categories: {
          ...prev[selectedBrand.id].categories,
          [selectedCategory.id]: {
            ...prev[selectedBrand.id].categories[selectedCategory.id],
            subcategories: {
              ...prev[selectedBrand.id].categories[selectedCategory.id].subcategories,
              [selectedNewSubcategory.id]: { ...selectedNewSubcategory, technical_sheets: {} },
            },
          },
        },
      },
    }))

    Toast.fire({
      icon: 'success',
      title: 'Subcategoría asociada correctamente',
    })

    setSelectedNewSubcategory(null)
    setSubcategoryModalOpen(false)
  }, [selectedNewSubcategory, selectedBrand, selectedCategory, collection, processes])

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
              Gestión de Colecciones
            </span>
            <span
              className="font-inter text-kanri-muted"
              style={{ fontSize: '.80rem', fontWeight: 400, marginTop: '2px' }}
            >
              Administra las colecciones disponibles
            </span>
          </div>
        </div>
        <CButton
          variant="outline"
          color="primary"
          size="sm"
          className="d-flex align-items-center gap-2 px-3 shadow-sm font-inter"
          onClick={async () => {
            fetchGarmentTypes()
            if (selectedCategory) fetchSubcategories(selectedCategory.id)
            fetchWashTones()
            fetchBootTypes()
            fetchTrademarks()
            fetchCollections()
            fetchProcesses({ in_technical_sheet: true })
            fetchSupplyTypes({ in_technical_sheet: true })
            fetchCategories()
            fetchTypologies().catch(() => {})
          }}
        >
          <RefreshCcw size={16} />
          Sincronizar Información
        </CButton>
      </div>
      <div className="animate-fade-in px-0 px-md-4">
        {!selected ? (
          <>
            <div className="mb-3 animate-fade-in">
              <Select
                noOptionsMessage={noOptions('colecciones')}
                options={collections}
                value={selected}
                onChange={(option) => {
                  resetWork()
                  setSelected(option)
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
        ) : loadingCollection || !collection ? (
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
                <CButton
                  color="primary"
                  size="sm"
                  className="d-flex align-items-center gap-2 px-3 shadow-sm font-inter"
                  onClick={() => setBrandModalOpen(true)}
                >
                  <Plus size={16} />
                  Agregar Marca
                </CButton>
                {Object.keys(technicalSheets).length > 0 && (
                  <CButton
                    className="d-flex align-items-center gap-2 px-3 font-inter button-save-changes"
                    size="sm"
                    onClick={handleSubmit}
                  >
                    <Save size={16} strokeWidth={2.5} />
                    Guardar Cambios
                  </CButton>
                )}
              </div>
              <div
                className="position-absolute top-0 start-0 h-100 bg-kanri-navy"
                style={{ width: '4px' }}
              />
            </div>
            <div className="mt-3">
              <BrandRow
                trademarks={Array.isArray(trademarks) ? trademarks : []}
                selectedBrand={selectedBrand}
                errors={errors}
                onSelect={(trademark) => {
                  setSelectedBrand(trademark)
                  setSelectedCategory(null)
                  setSelectedSubcategory(null)
                }}
              />
              {selectedBrand ? (
                <>
                  <PillRow
                    title="Categorías asociadas a la marca"
                    singular="categoría"
                    plural="categorías"
                    items={categories.map((category) => ({
                      id: category.id,
                      name: category.name,
                      hasErrors: Object.values(category.subcategories ?? {}).some((subcategory) =>
                        Object.values(subcategory.technical_sheets || {}).some(
                          (sheet) => errors[sheet.id],
                        ),
                      ),
                    }))}
                    selectedId={selectedCategory?.id}
                    errorTip="Esta categoría tiene fichas tecnicas con errores pendientes por corregir"
                    empty="No hay categorías asociadas a esta marca."
                    onSelect={(item) => {
                      setSelectedSubcategory(null)
                      setSelectedCategory(
                        selectedCategory?.id === item.id
                          ? null
                          : categories.find((category) => category.id === item.id),
                      )
                    }}
                    action={
                      <CButton
                        color="primary"
                        variant="outline"
                        size="sm"
                        className="d-flex align-items-center gap-2 px-3 shadow-sm font-inter"
                        onClick={() => setCategoryModalOpen(true)}
                      >
                        <Plus size={16} />
                        Agregar Categoría
                      </CButton>
                    }
                  />
                  {selectedCategory && (
                    <PillRow
                      title="Subcategorías asociadas a la categoría"
                      singular="subcategoría"
                      plural="subcategorías"
                      items={subcategories.map((subcategory) => ({
                        id: subcategory.id,
                        name: subcategory.name,
                        hasErrors: Object.values(subcategory.technical_sheets || {}).some(
                          (sheet) => errors[sheet.id],
                        ),
                      }))}
                      selectedId={selectedSubcategory?.id}
                      errorTip="Esta subcategoría tiene fichas tecnicas con errores pendientes por corregir"
                      empty="No hay subcategorías asociadas a esta categoría."
                      onSelect={(item) =>
                        setSelectedSubcategory(
                          selectedSubcategory?.id === item.id
                            ? null
                            : subcategories.find((subcategory) => subcategory.id === item.id),
                        )
                      }
                      action={
                        <CButton
                          color="primary"
                          variant="outline"
                          size="sm"
                          className="d-flex align-items-center gap-2 px-3 shadow-sm font-inter"
                          onClick={() => setSubcategoryModalOpen(true)}
                        >
                          <Plus size={16} />
                          Agregar Subcategoría
                        </CButton>
                      }
                    />
                  )}
                  <div className="mt-4 p-3 rounded-4 border bg-white border-kanri">
                    {selectedCategory ? (
                      <div
                        key={selectedCategory.id}
                        className="smooth-transition d-flex flex-column gap-5"
                      >
                        {currentSubcategory && loadingSheets ? (
                          <TableSkeleton />
                        ) : currentSubcategory ? (
                          <div className="d-flex flex-column gap-4">
                            {[currentSubcategory].map((subcategory, index) => (
                              <div
                                key={subcategory.id}
                                className="bg-white border rounded-3 overflow-hidden border-kanri subcategory-card-in"
                                style={{ animationDelay: `${Math.min(index, 5) * 80}ms` }}
                              >
                                <div
                                  className="d-flex flex-wrap align-items-center justify-content-between gap-2 px-3 py-2"
                                  style={{
                                    borderBottom: '1px solid var(--kanri-gray-200)',
                                    backgroundColor: Object.values(
                                      subcategory?.technical_sheets || {},
                                    ).some((sheet) => errors[sheet.id])
                                      ? 'var(--kanri-danger-soft)'
                                      : 'var(--kanri-gray-50)',
                                  }}
                                >
                                  <div className="d-flex align-items-center text-center gap-2">
                                    <span
                                      className="fw-semibold font-montserrat justify-content-center gap-2 text-kanri-strong"
                                      style={{ fontSize: '.88rem' }}
                                    >
                                      {subcategory.name}
                                      {Object.values(subcategory?.technical_sheets || {}).some(
                                        (sheet) => errors[sheet.id],
                                      ) && (
                                        <AppTooltip
                                          className="font-inter"
                                          content="Esta subcategoría tiene fichas tecnicas con errores pendientes por corregir"
                                        >
                                          <span
                                            className="cursor-pointer"
                                            style={{ color: '#ef4444', marginLeft: '2px' }}
                                          >
                                            <BadgeAlert size={17} className="style-badge-alerts" />
                                          </span>
                                        </AppTooltip>
                                      )}
                                    </span>
                                  </div>
                                  <AppTooltip className="font-inter" content="Agregar fila">
                                    <CButton
                                      color="info"
                                      size="sm"
                                      className="d-flex align-items-center justify-content-center px-2 font-inter text-white"
                                      aria-label="Agregar fila"
                                      onClick={() => {
                                        const tempId = `temp-${Date.now()}`
                                        const newTechnical = {
                                          id: tempId,
                                          collection_id: collection.id,
                                          collection: collection,
                                          status: 'Pendiente',
                                          product: {
                                            subcategory_id: subcategory.id,
                                            trademark_id: selectedBrand.id,
                                            subcategory,
                                            trademark: selectedBrand,
                                          },
                                          technical_sheet_details: processes.reduce(
                                            (acc, process) => {
                                              acc[process.id] = {
                                                model_id: process.id,
                                                model_type: 'App\\Models\\Process',
                                                status: 'Pendiente',
                                                settings: process.settings.schema || null,
                                              }
                                              return acc
                                            },
                                            {},
                                          ),
                                          supplies: {},
                                        }
                                        setData((prev) => {
                                          const brand = prev[selectedBrand.id]
                                          const category = brand.categories[selectedCategory.id]
                                          const subcategoryAux =
                                            category.subcategories[subcategory.id]

                                          return {
                                            ...prev,
                                            [selectedBrand.id]: {
                                              ...brand,
                                              categories: {
                                                ...brand.categories,
                                                [selectedCategory.id]: {
                                                  ...category,
                                                  subcategories: {
                                                    ...category.subcategories,
                                                    [subcategoryAux.id]: {
                                                      ...subcategoryAux,
                                                      technical_sheets: {
                                                        ...subcategoryAux.technical_sheets,
                                                        [tempId]: newTechnical,
                                                      },
                                                    },
                                                  },
                                                },
                                              },
                                            },
                                          }
                                        })
                                        dispath({
                                          type: 'ADD_TECHNICAL_SHEET',
                                          payload: {
                                            id: tempId,
                                            technicalSheet: newTechnical,
                                          },
                                        })
                                      }}
                                    >
                                      <Plus size={16} strokeWidth={2.5} />
                                    </CButton>
                                  </AppTooltip>
                                </div>
                                <div className="table-responsive">
                                  <ManagementCollectionTechnicalSheet
                                    technical_sheets={subcategory.technical_sheets || {}}
                                    supplyTypes={supplyTypes}
                                    processes={processes}
                                    trademark={selectedBrand}
                                    category={selectedCategory}
                                    subcategory={subcategory}
                                    setData={setData}
                                    garmentTypes={garmentTypesMap}
                                    supplies={supplies}
                                    washTones={washTonesMap}
                                    bootTypes={bootTypesMap}
                                    categories={auxCategories}
                                    subcategories={auxSubcategories}
                                    fetchSubcategories={fetchSubcategories}
                                    modified={modified}
                                    setModified={setModified}
                                    validated={validated}
                                    errors={errors}
                                    typologies={typologies}
                                  />
                                </div>
                              </div>
                            ))}
                          </div>
                        ) : (
                          <div className="text-center py-5 text-muted font-inter">
                            <p className="mb-0 small fw-medium">
                              {subcategories.length
                                ? 'Selecciona una de las subcategorías para cargar la tabla de referencias.'
                                : 'Esta categoría aún no tiene subcategorías asociadas.'}
                            </p>
                          </div>
                        )}
                      </div>
                    ) : (
                      <div className="text-center py-5 text-muted font-inter">
                        <p className="mb-0 small fw-medium">
                          Selecciona una de las categorías para ver sus subcategorías.
                        </p>
                      </div>
                    )}
                  </div>
                </>
              ) : (
                <div className="mt-4 text-center py-5 text-muted font-inter bg-white border rounded-3 border-dashed">
                  <p className="mb-0 small fw-medium">
                    Selecciona una de las marcas de arriba para visualizar sus respectivas tablas de
                    datos.
                  </p>
                </div>
              )}
            </div>
          </div>
        )}
      </div>
      <CModal
        visible={brandModalOpen}
        onClose={() => {
          setSelectedNewBrand(null)
          setBrandModalOpen(false)
        }}
        alignment="center"
        className="font-montserrat"
      >
        <ModalHeader className="modal-header-soft">
          <CModalTitle className="modal-title-soft">Asociar Nueva Marca a la Colección</CModalTitle>
        </ModalHeader>
        <CModalBody className="p-3 p-md-4">
          <div className="mb-3">
            <label className="form-label font-inter fw-semibold mb-2 fs-sm text-kanri-body">
              Selecciona una marca disponible en el sistema:
            </label>
            <Select
              noOptionsMessage={noOptions('marcas')}
              options={
                Array.isArray(auxTrademark)
                  ? auxTrademark.filter((item) => !trademarks.some((aux) => aux.id === item.id))
                  : []
              }
              getOptionLabel={(option) => option.name}
              getOptionValue={(option) => option.id}
              value={selectedNewBrand}
              onChange={setSelectedNewBrand}
              placeholder="Buscar o seleccionar marca..."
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
          </div>
        </CModalBody>
        <CModalFooter className="modal-footer-soft">
          <CButton
            color="secondary"
            size="sm"
            className="font-inter fw-medium"
            onClick={() => {
              setSelectedNewBrand(null)
              setBrandModalOpen(false)
            }}
          >
            Cancelar
          </CButton>
          <CButton
            size="sm"
            className="font-inter fw-semibold px-3 text-white d-flex align-items-center gap-2 bg-kanri-navy border-0"
            onClick={addTrademark}
          >
            <Save size={14} />
            Asociar Marca
          </CButton>
        </CModalFooter>
      </CModal>
      <CModal
        visible={categoryModalOpen}
        onClose={() => {
          setSelectedNewCategory(null)
          setCategoryModalOpen(false)
        }}
        alignment="center"
        className="font-montserrat"
      >
        <ModalHeader className="modal-header-soft">
          <CModalTitle className="modal-title-soft">Asociar Categoría a la Marca</CModalTitle>
        </ModalHeader>
        <CModalBody className="p-3 p-md-4">
          <div className="mb-3">
            <label className="form-label font-inter fw-semibold mb-2 fs-sm text-kanri-body">
              Selecciona una categoría disponible en el sistema:
            </label>
            <Select
              noOptionsMessage={noOptions('categorías')}
              options={
                Array.isArray(auxCategories)
                  ? auxCategories.filter((item) => !categories.some((aux) => aux.id === item.id))
                  : []
              }
              getOptionLabel={(option) => option.name}
              getOptionValue={(option) => option.id}
              value={selectedNewCategory}
              onChange={setSelectedNewCategory}
              placeholder="Buscar o seleccionar categoría..."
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
          </div>
        </CModalBody>
        <CModalFooter className="modal-footer-soft">
          <CButton
            color="secondary"
            size="sm"
            className="font-inter fw-medium"
            onClick={() => {
              setSelectedNewCategory(null)
              setCategoryModalOpen(false)
            }}
          >
            Cancelar
          </CButton>
          <CButton
            size="sm"
            className="font-inter fw-semibold px-3 text-white d-flex align-items-center gap-2 bg-kanri-navy border-0"
            onClick={addCategory}
          >
            <Save size={14} />
            Asociar Categoría
          </CButton>
        </CModalFooter>
      </CModal>
      <CModal
        visible={subcategoryModalOpen}
        onClose={() => {
          setSelectedNewSubcategory(null)
          setSubcategoryModalOpen(false)
        }}
        alignment="center"
        className="font-montserrat"
      >
        <ModalHeader className="modal-header-soft">
          <CModalTitle className="modal-title-soft">Asociar Subcategoría</CModalTitle>
        </ModalHeader>
        <CModalBody className="p-3 p-md-4">
          <div className="mb-3">
            <label className="form-label font-inter fw-semibold mb-2 fs-sm text-kanri-body">
              Selecciona una subcategoría disponible en el sistema:
            </label>
            <Select
              noOptionsMessage={noOptions('subcategorías')}
              options={
                Array.isArray(auxSubcategories)
                  ? auxSubcategories.filter(
                      (item) => !Object.values(subcategories).some((aux) => aux.id === item.id),
                    )
                  : []
              }
              getOptionLabel={(option) => option.name}
              getOptionValue={(option) => option.id}
              value={selectedNewSubcategory}
              onChange={setSelectedNewSubcategory}
              placeholder="Buscar o seleccionar subcategoría..."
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
          </div>
        </CModalBody>
        <CModalFooter className="modal-footer-soft">
          <CButton
            color="secondary"
            size="sm"
            className="font-inter fw-medium"
            onClick={() => {
              setSelectedNewSubcategory(null)
              setSubcategoryModalOpen(false)
            }}
          >
            Cancelar
          </CButton>
          <CButton
            size="sm"
            className="font-inter fw-semibold px-3 text-white d-flex align-items-center gap-2 bg-kanri-navy border-0"
            onClick={addSubcategory}
          >
            <Save size={14} />
            Asociar Subcategoría
          </CButton>
        </CModalFooter>
      </CModal>
    </CCard>
  )
}

export default CollectionManagement
