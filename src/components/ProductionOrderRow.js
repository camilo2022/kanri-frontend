import React, { useState, useEffect, useRef, useMemo } from 'react'
import useModalPresence from '@/hooks/useModalPresence'
import CellError from '@/components/CellError'
import {
  CFormInput,
  CButton,
  CModal,
  CModalTitle,
  CModalBody,
  CModalFooter,
  CForm,
  CCol,
  CFormLabel,
  CFormFeedback,
  CPopover,
  CSpinner,
} from '@coreui/react'
import AppTooltip from '@/components/AppTooltip'
import { createPortal } from 'react-dom'
import {
  X,
  RefreshCw,
  Trash2,
  ArrowRightLeft,
  Plus,
  TextInitial,
  Save,
  BadgeCheck,
  BadgeAlert,
  Edit,
  CircleX,
  Package,
  OctagonAlert,
} from 'lucide-react'
import Select from 'react-select'
import {
  getSelectStylesInsertUniq,
  tableSelectStyles,
  getStatusBadgeClass,
} from '@/components/StyleManagementCollection'
import ModalAddReassignmentCurveProgramation from './ModalAddReassignmentCurveProgramation'
import ModalDefinePriority from './ModalDefinePriority'
import Swal from 'sweetalert2'
import { Toast } from '@/components/Toast'
import { useSelector } from 'react-redux'
import LoadingImage from '@/components/LoadingImage'
import NoPhoto from '@/components/NoPhoto'
import noOptions from '@/utils/noOptions'
import ModalHeader from '@/components/ModalHeader'

const selectStylesWithPortal = {
  ...tableSelectStyles,
  menuPortal: (base) => ({
    ...base,
    zIndex: 9999,
  }),
}

const ORDER_CELL_ERRORS = [
  'fabric_id',
  'color_id',
  'cut',
  'production_place',
  'supplier_id',
  'status',
  'priority',
  'curve',
]

const ProductionOrderRow = ({
  technical_sheet,
  details,
  production_order,
  technicalSheetRowSpan,
  showTechnicalSheetData,
  sizes,
  fabrics,
  suppliers,
  products,
  trademarks,
  fetchTrademarks,
  onOrderChange,
  onReassignmentsChange,
  onDeleteOrder,
  onDeleteReassignment,
  fetchProducts,
  errors_create,
  createProduct,
  production_changes,
  getProductionChanges,
  product_stara_change,
  production_reassignments,
  getCurveActualized,
  is_reference_reasigned,
  errors,
  opt_status,
  processes,
  hasReassignment,
  setHasReassignment,
  has_references_reasigned,
  priority_checks,
  priority_levels,
  priority_rules,
  unworked_dates,
  worked_processes,
  builders,
}) => {
  const saving = useSelector((state) => state.saving)
  const curveDestinations = ['NACIONAL', 'MEDELLIN', 'STARA']
  const errorIconRef = useRef(null)
  const errorPopoverRef = useRef(null)
  const [openPopover, setOpenPopover] = useState(null)

  useEffect(() => {
    const closeOutside = (event) => {
      if (!event.target.closest('.popover, span.cursor-pointer')) setOpenPopover(null)
    }
    document.addEventListener('click', closeOutside)
    return () => document.removeEventListener('click', closeOutside)
  }, [])
  const [showFullscreen, setShowFullscreen] = useState(false)
  const [focusedInput, setFocusedInput] = useState(null)
  const [validatedAdd, setValidatedAdd] = useState(null)
  const [openModalReasigned, setOpenModalReasigned] = useState(false)
  const [openModalChangePlace, setOpenModalChangePlace] = useState(false)
  const [openModalPriority, setOpenModalPriority] = useState(false)
  const [selectedReferences, setSelectedReferences] = useState([])
  const [modalAddProductStara, setModalAddProductStara] = useState(false)
  const showModalReasigned = useModalPresence(openModalReasigned)
  const showModalChangePlace = useModalPresence(openModalChangePlace)
  const showModalPriority = useModalPresence(openModalPriority)
  const showModalAddProductStara = useModalPresence(modalAddProductStara)
  const [formData, setFormData] = useState({
    fabric_id: production_changes.fabric_id ?? production_order.fabric?.model_id ?? null,
    color_id: production_changes.color_id ?? production_order.color?.[0]?.id ?? null,
    production_place:
      production_changes.production_place ?? production_order.production_place ?? null,
    supplier_id: production_changes.supplier_id ?? production_order.supplier_id ?? null,
    status: production_changes.status ?? production_order.status ?? null,
    priority: production_changes.priority ?? production_order.priority ?? 0,
  })
  const initialFormDataStara = () => ({
    code: '',
    reference_relation: true,
    subcategory_id: technical_sheet.product.subcategory_id,
    category_id: technical_sheet.product.subcategory?.category?.[0]?.id,
    technical_sheet_id: technical_sheet.id,
  })
  const [formDataStara, setFormDataStara] = useState(initialFormDataStara)
  const staraTrademark = trademarks?.find((trademark) => trademark.name === 'STARA DENIM') ?? null
  const staraData = { ...formDataStara, trademark_id: staraTrademark?.id ?? null }
  const [changePlaceData, setChangePlaceData] = useState({
    production_place: formData?.production_place || '',
    supplier_id: formData?.supplier_id || null,
  })

  const createErrors = validatedAdd ? errors_create : null
  const isInvalidTrademarkStara = !!createErrors?.trademark_id
  const isValidTrademarkStara =
    !createErrors?.trademark_id && formData.trademark_id !== '' && validatedAdd
  const isInvalidCategoryStara = validatedAdd
  const isValidCategoryStara = validatedAdd
  const isInvalidSubcategoryStara = !!createErrors?.subcategory_id
  const isValidSubcategoryStara =
    !createErrors?.subcategory_id && formData.subcategory_id !== '' && validatedAdd

  const [curve, setCurve] = useState(() => {
    if (production_changes?.curve) {
      return production_changes.curve
    }

    return curveDestinations.map((destination) => {
      const detail = production_order.production_order_details?.find(
        (item) => item.destination === destination,
      )

      return {
        id: detail?.id ?? null,
        destination,
        reference_code: detail?.model?.code ?? null,
        reference_id: detail?.model?.id ?? null,
        quantities: sizes.map((size) => {
          const detail_quantity = detail?.production_order_detail_quantities?.find(
            (item) => item.size_id === size.id,
          )

          return {
            id: detail_quantity?.id ?? null,
            size_id: size.id,
            quantity: detail_quantity?.quantity ?? 0,
          }
        }),
      }
    })
  })
  const [changesCurve, setChangesCurve] = useState(production_changes?.curve)
  const [editingTotal, setEditingTotal] = useState(null)
  const pendingCurve = useRef(false)

  if (production_changes?.curve !== changesCurve) {
    setChangesCurve(production_changes?.curve)
    if (production_changes?.curve) {
      setCurve(production_changes.curve)
    }
  }

  const [programation, setProgramation] = useState(() => {
    if (production_changes?.programation) {
      return production_changes.programation
    }

    return processes.reduce((acc, process) => {
      const detail = production_order.production_order_details?.find(
        (item) => item.model_id === process.id,
      )

      if (!detail) {
        acc[process.id] = {
          id: null,
          model_id: process.id,
          date: null,
        }
      } else {
        acc[process.id] = {
          id: detail.id,
          model_id: detail.model_id,
          date: detail.settings?.date,
        }
      }

      return acc
    }, {})
  })

  const priorityOptions = [
    {
      value: 1,
      label: 'Muy baja',
      color: 'var(--kanri-success)',
      background: 'var(--kanri-success-soft)',
    },
    { value: 2, label: 'Baja', color: '#65A30D', background: 'var(--kanri-success-soft)' },
    { value: 3, label: 'Media', color: '#CA8A04', background: 'var(--kanri-warning-soft)' },
    { value: 4, label: 'Alta', color: '#EA580C', background: 'var(--kanri-warning-soft)' },
    {
      value: 5,
      label: 'Muy alta',
      color: 'var(--kanri-danger)',
      background: 'var(--kanri-danger-soft)',
    },
  ]

  const currentPriority = Number(formData.priority) || 0

  const handleOpenChangePlace = () => {
    setChangePlaceData({
      production_place: formData?.production_place || '',
      supplier_id: formData?.supplier_id || null,
    })

    setOpenModalChangePlace(true)
  }

  useEffect(() => {
    const handleClickOutside = (event) => {
      const clickedIcon = errorIconRef.current?.contains(event.target)
      const clickedPopover = errorPopoverRef.current?.contains(event.target)

      if (!clickedIcon && !clickedPopover) {
        setOpenPopover(null)
      }
    }

    document.addEventListener('mousedown', handleClickOutside)

    return () => {
      document.removeEventListener('mousedown', handleClickOutside)
    }
  }, [])

  const getStaraCodeErrors = (code) => {
    if (!code) {
      return []
    }

    if (!trademarks) {
      return []
    }

    const trademark = staraTrademark

    if (!trademark) {
      return ['No se encontró la marca STARA.']
    }

    const validations = trademark.settings?.validations ?? []
    const isValid = validations.some((validation) =>
      new RegExp(validation.regex.slice(1, validation.regex.lastIndexOf('/'))).test(code),
    )

    return isValid
      ? []
      : [
          `No cumple con ninguna de las validaciones:\n• ${validations
            .map((validation) => validation.message)
            .join('\n• ')}`,
        ]
  }

  const staraCodeErrors = validatedAdd ? getStaraCodeErrors(formDataStara.code) : []

  const handleChangeReference = (destination, referenceId, referenceLabel) => {
    setCurve((prev) => {
      const updatedCurve = prev.map((row) =>
        row.destination === destination
          ? {
              ...row,
              reference_id: referenceId,
              reference_code: referenceLabel,
            }
          : row,
      )

      onOrderChange?.(technical_sheet.id, production_order, 'curve', updatedCurve)

      return updatedCurve
    })
  }

  const withQuantity = (rows, destination, sizeId, value) =>
    rows.map((row) =>
      row.destination === destination
        ? {
            ...row,
            quantities: row.quantities.map((item) =>
              item.size_id === sizeId
                ? {
                    ...item,
                    quantity: value,
                  }
                : item,
            ),
          }
        : row,
    )

  const handleQuantityChange = (destination, sizeId, value) => {
    const updatedCurve = withQuantity(curve, destination, sizeId, value)

    setCurve(updatedCurve)

    if (production_changes?.curve) {
      pendingCurve.current = true
      return
    }

    onOrderChange?.(technical_sheet.id, production_order, 'curve', updatedCurve)
  }

  const handleQuantityBlur = (destination, sizeId, quantity) => {
    let updatedCurve = curve

    if (quantity === '' || quantity === null) {
      updatedCurve = withQuantity(curve, destination, sizeId, 0)
      setCurve(updatedCurve)
      pendingCurve.current = true
    }

    if (pendingCurve.current) {
      pendingCurve.current = false
      onOrderChange?.(technical_sheet.id, production_order, 'curve', updatedCurve)
    }
  }

  const handleDateChange = (process_id, date) => {
    setProgramation((prev) => {
      const updatedProgramation = {
        ...prev,
        [process_id]: {
          ...prev[process_id],
          date: date,
        },
      }

      onOrderChange?.(technical_sheet.id, production_order, 'programation', updatedProgramation)

      return updatedProgramation
    })
  }

  const getDestinationTotal = (destination) => {
    const row = getCurveRow(destination)

    return row?.quantities.reduce((total, item) => total + (Number(item.quantity) || 0), 0) ?? 0
  }

  const getSizeTotal = (sizeId) => {
    return curve.reduce((total, item) => {
      const curveRow = getCurveRow(item.destination)

      const quantity = curveRow?.quantities.find((item) => item.size_id === sizeId)?.quantity ?? 0

      return total + (Number(quantity) || 0)
    }, 0)
  }

  const getCurveTotal = () => {
    return sizes.reduce((total, size) => {
      return total + getSizeTotal(size.id)
    }, 0)
  }

  const handleChange = (field, value) => {
    setFormData((prev) => ({
      ...prev,
      [field]: value,
    }))

    onOrderChange?.(technical_sheet.id, production_order, field, value)
  }

  const renderValue = (value) => {
    if (!value) {
      return <span className="text-muted">N/A</span>
    }

    return value
  }

  const handleDeleteReassignment = async () => {
    const result = await Swal.fire({
      title: 'Eliminar Reasignacion',
      html: `<div style="font-size:14px">
                 Se eliminará la reasignación de la orden de producción. La información ingresada será eliminada.<br/>
                 <strong>¿Deseas continuar?</strong>
               </div>`,
      icon: 'warning',
      showCancelButton: true,
      confirmButtonColor: '#3085d6',
      cancelButtonColor: '#d33',
      confirmButtonText: 'Sí, eliminar',
      cancelButtonText: 'Cancelar',
    })

    if (!result.isConfirmed) {
      return
    }

    const selectedReferences = production_reassignments?.selected_references ?? []

    for (const selectedReference of selectedReferences) {
      const originalCurve = getCurveActualized?.(
        selectedReference?.production_order?.technical_sheet_id,
        selectedReference?.production_order?.id,
      )

      const selectedOriginalLocations = curveDestinations.filter(
        (location) => selectedReference?.selectedRows?.[location],
      )

      const reassignedBySize = {}

      sizes.forEach((size) => {
        reassignedBySize[size.id] = curve.reduce((total, row) => {
          const quantity = row.quantities?.find((item) => item.size_id === size.id)

          return total + Number(quantity?.quantity ?? 0)
        }, 0)
      })

      const specificationCurve = selectedReference?.specification_curve ?? []

      const originalLimits = {}

      specificationCurve.forEach((item) => {
        const destination = item.destination

        if (!destination) return

        originalLimits[destination] = {}
        ;(item.production_order_detail_quantities ?? []).forEach((quantity) => {
          originalLimits[destination][quantity.size_id] = Number(quantity.quantity ?? 0)
        })
      })

      const restoredCurve = originalCurve.map((row) => ({
        ...row,
        quantities: (row.quantities ?? []).map((quantity) => ({
          ...quantity,
          quantity: Number(quantity.quantity ?? 0),
        })),
      }))

      selectedOriginalLocations.forEach((location) => {
        const currentRow = restoredCurve.find((row) => row.destination === location)

        if (!currentRow) return

        if (!originalLimits[location]) return

        sizes.forEach((size) => {
          const sizeId = size.id

          const amountToReturn = reassignedBySize[sizeId] ?? 0

          if (amountToReturn <= 0) return

          const currentQuantity = currentRow.quantities.find((item) => item.size_id === sizeId)

          if (!currentQuantity) return

          const originalMaximum = Number(originalLimits[location][sizeId] ?? 0)

          const currentAmount = Number(currentQuantity.quantity ?? 0)

          const availableSpace = Math.max(originalMaximum - currentAmount, 0)

          const amountToRestore = Math.min(amountToReturn, availableSpace)

          if (amountToRestore <= 0) return

          currentQuantity.quantity = currentAmount + amountToRestore

          reassignedBySize[sizeId] = amountToReturn - amountToRestore
        })
      })

      onOrderChange?.(
        selectedReference?.production_order?.technical_sheet_id,
        selectedReference.production_order,
        'curve',
        restoredCurve,
      )
    }

    if (production_reassignments?.curve_original?.length) {
      const restoredDestinationCurve = production_reassignments?.curve_original.map((row) => ({
        ...row,
        location: row.destination,
        quantities: (row.quantities ?? []).map((quantity) => ({
          ...quantity,
          quantity: Number(quantity.quantity ?? 0),
        })),
      }))

      onOrderChange?.(technical_sheet.id, production_order, 'curve', restoredDestinationCurve)

      setCurve(restoredDestinationCurve)
    } else {
      const emptyCurve = curveDestinations.map((destination) => ({
        destination,
        reference_id: null,
        reference_code: null,
        quantities: sizes.map((size) => ({
          id: null,
          size_id: size.id,
          quantity: 0,
        })),
      }))

      onOrderChange?.(technical_sheet.id, production_order, 'curve', emptyCurve)

      setCurve(emptyCurve)
    }

    onDeleteReassignment?.(technical_sheet.id, production_order.id)

    setHasReassignment((prev) => {
      const updated = { ...prev }
      delete updated[production_order.id]
      return updated
    })

    setOpenModalReasigned(false)
    setSelectedReferences([])
  }

  const destinationStyles = {
    NACIONAL: {
      border: '#3B82F6',
      background: 'var(--kanri-blue-wash)',
    },

    MEDELLIN: {
      border: '#10B981',
      background: 'var(--kanri-green-wash)',
    },

    STARA: {
      border: '#F59E0B',
      background: 'var(--kanri-amber-wash)',
    },
  }

  const CUT_COLORS = [
    {
      background: 'var(--kanri-gray-100)',
      color: 'var(--kanri-gray-600)',
      border: 'var(--kanri-gray-300)',
    },
    {
      background: 'var(--kanri-info-soft)',
      color: 'var(--kanri-blue)',
      border: 'var(--kanri-gray-300)',
    },
    {
      background: 'var(--kanri-success-soft)',
      color: '#0F766E',
      border: '#99F6E4',
    },
    {
      background: 'var(--kanri-warning-soft)',
      color: '#C2410C',
      border: '#FED7AA',
    },
    {
      background: 'var(--kanri-info-soft)',
      color: '#A21CAF',
      border: '#F5D0FE',
    },
  ]

  const getCutColor = (cut) => {
    if (!cut) return CUT_COLORS[0]

    const value = String(cut).trim().toUpperCase()

    const index = [...value].reduce((acc, char) => acc + char.charCodeAt(0), 0)

    return CUT_COLORS[index % CUT_COLORS.length]
  }

  const getCurveRow = (destination) => {
    return curve.find((item) => item.destination === destination)
  }

  const handleSubmit = async () => {
    if (getStaraCodeErrors(formDataStara.code).length > 0) {
      setValidatedAdd(true)
      return
    }

    Swal.fire({
      title: 'Crear Producto',
      html: `<div style="font-size:14px">
                  Se guardará la información del producto en el sistema.<br/>
                  <strong>¿Deseas continuar?</strong>
                </div>`,
      icon: 'question',
      showCancelButton: true,
      confirmButtonColor: '#3085d6',
      cancelButtonColor: '#d33',
      confirmButtonText: 'Sí, crear',
      cancelButtonText: 'Cancelar',
    }).then(async (result) => {
      if (result.isConfirmed) {
        try {
          const response = await createProduct(staraData)
          onOrderChange?.(technical_sheet.id, null, null, null, {
            code: response.data.product.code,
            id: response.data.product.id,
          })
          setModalAddProductStara(false)
          setFormDataStara(initialFormDataStara())
          setValidatedAdd(null)
          Toast.fire({
            icon: 'success',
            title: response.message,
          })
        } catch (error) {
          setValidatedAdd(true)
        }
      } else {
        Toast.fire({
          icon: 'info',
          title: 'Acción cancelada',
        })
      }
    })
  }

  const builder = useMemo(() => {
    if (!builders?.length) {
      return null
    }

    const trademarkId = String(technical_sheet.product?.trademark_id)
    const categoryId = String(technical_sheet.product?.subcategory?.category?.[0]?.id)
    const subcategoryId = String(technical_sheet.product?.subcategory_id)

    const exactBuilder = builders.find((builder) => {
      const trademarks = builder.trademarks?.map((item) => String(item.id)) ?? []

      const categories = builder.categories?.map((item) => String(item.id)) ?? []

      const subcategories = builder.subcategories?.map((item) => String(item.id)) ?? []

      return (
        trademarks.includes(trademarkId) &&
        categories.includes(categoryId) &&
        subcategories.includes(subcategoryId)
      )
    })

    if (exactBuilder) {
      return exactBuilder
    }

    const categoryBuilder = builders.find((builder) => {
      const trademarks = builder.trademarks?.map((item) => String(item.id)) ?? []

      const categories = builder.categories?.map((item) => String(item.id)) ?? []

      const subcategories = builder.subcategories?.map((item) => String(item.id)) ?? []

      return (
        trademarks.includes(trademarkId) &&
        categories.includes(categoryId) &&
        subcategories.length === 0
      )
    })

    if (categoryBuilder) {
      return categoryBuilder
    }
    const trademarkBuilder = builders.find((builder) => {
      const trademarks = builder.trademarks?.map((item) => String(item.id)) ?? []

      const categories = builder.categories?.map((item) => String(item.id)) ?? []

      const subcategories = builder.subcategories?.map((item) => String(item.id)) ?? []

      return (
        trademarks.includes(trademarkId) && categories.length === 0 && subcategories.length === 0
      )
    })

    return trademarkBuilder ?? null
  }, [builders, technical_sheet])

  const executeBuilder = (destination, total) => {
    const numericTotal = Number(total)

    if (!Number.isFinite(numericTotal) || numericTotal < 0) {
      return
    }

    if (!builder) {
      return
    }

    const builder_percentages =
      builder.percentages?.reduce((acc, item) => {
        acc[item.size.id] = {
          percentage: Number(item.percentage),
        }

        return acc
      }, {}) ?? {}

    const currentRow = getCurveRow(destination)

    if (!currentRow) {
      return
    }

    const reference = currentRow.reference_id ? null : getDefaultReference(destination)

    if (!currentRow.reference_id && !reference) {
      return
    }

    const updatedQuantities = currentRow.quantities.map((item) => {
      const percentage = Number(builder_percentages[item.size_id]?.percentage ?? 0)

      return {
        ...item,
        quantity: Math.ceil(Number(((numericTotal * percentage) / 100).toFixed(6))),
      }
    })

    const updatedCurve = curve.map((row) =>
      row.destination === destination
        ? {
            ...row,
            ...(reference ? { reference_id: reference.id, reference_code: reference.code } : {}),
            quantities: updatedQuantities,
          }
        : row,
    )

    setCurve(updatedCurve)

    onOrderChange?.(technical_sheet.id, production_order, 'curve', updatedCurve)
  }

  const getDefaultReference = (destination) => {
    if (destination !== 'STARA') {
      return technical_sheet.product ?? null
    }

    if (technical_sheet.products?.length) {
      return technical_sheet.products.length === 1 ? technical_sheet.products[0] : null
    }

    return product_stara_change ?? null
  }

  const handleBuilderTotalBlur = (destination) => {
    if (editingTotal?.destination !== destination) {
      return
    }

    if (
      editingTotal.value !== '' &&
      Number(editingTotal.value) !== getDestinationTotal(destination)
    ) {
      executeBuilder(destination, editingTotal.value)
    }

    setEditingTotal(null)
  }

  const handleSaveChangePlace = () => {
    handleChange('production_place', changePlaceData.production_place)

    handleChange('supplier_id', changePlaceData.supplier_id)

    setOpenModalChangePlace(false)
  }

  const getProcessLine = (startProcess) => {
    const processIds = new Set()

    const visitNextProcesses = (currentProcess) => {
      if (!currentProcess || processIds.has(currentProcess.id)) {
        return
      }

      processIds.add(currentProcess.id)

      currentProcess.after_processes?.forEach((nextProcess) => {
        const fullNextProcess = processes.find((item) => item.id === nextProcess.id)

        if (fullNextProcess) {
          visitNextProcesses(fullNextProcess)
        }
      })
    }

    visitNextProcesses(startProcess)

    return processIds
  }

  const orderCancelled = formData.status === 'Cancelado'
  const curveLocked = !!production_order.in_traceability
  const placeErrors = [...(errors?.production_place ?? []), ...(errors?.supplier_id ?? [])]
  const otherErrors = Object.entries(errors ?? {})
    .filter(
      ([key, messages]) =>
        Array.isArray(messages) &&
        !ORDER_CELL_ERRORS.includes(key) &&
        !key.startsWith('curve.') &&
        !/^production_order_details\.[^.]+\.settings\.date$/.test(key),
    )
    .flatMap(([, messages]) => messages)
  const curveLockedMessage = 'Esta referencia ya tiene trabajo: sus unidades no se pueden cambiar.'
  const cancelledMessage = 'Una orden cancelada no admite este cambio.'

  const unworkedOf = (process) =>
    formData.status !== 'Cancelado' &&
    unworked_dates?.find(
      (item) =>
        item.production_order_id === production_order.id &&
        item.process_id === process.id &&
        item.date === programation[process.id]?.date,
    )

  const unworkedDateOf = (process) =>
    unworkedOf(process)?.status === 'unworked' ? unworkedOf(process).date : null

  const partialOf = (process) =>
    unworkedOf(process)?.status === 'partial' ? unworkedOf(process) : null

  const dateLocked = (process) =>
    !!production_order.production_order_details?.find(
      (detail) => detail.model_type === 'App\\Models\\Process' && detail.model_id === process.id,
    )?.settings?.date &&
    !!worked_processes?.some(
      (item) => item.production_order_id === production_order.id && item.process_id === process.id,
    )

  const unworkedMessage = (date) => {
    const yesterday = new Date()
    yesterday.setDate(yesterday.getDate() - 1)
    const day = new Date(`${date}T00:00:00`).toLocaleDateString('es-CO', {
      day: 'numeric',
      month: 'long',
    })
    return `Esta referencia tenías que trabajarla ${
      date === yesterday.toLocaleDateString('en-CA') ? `ayer (${day})` : `el ${day}`
    }, no la trabajaste; por lo tanto debes reprogramarla.`
  }

  const isProcessEnabled = (process) => {
    if (!formData?.production_place) {
      return false
    }

    const satelliteProcess = processes.find(
      (item) => item?.settings?.paragraph === 'production_place',
    )

    if (!satelliteProcess) {
      return false
    }

    const corteRelation = satelliteProcess.before_processes?.[0]

    if (!corteRelation) {
      return false
    }

    const corteProcess = processes.find((item) => item.id === corteRelation.id)

    if (!corteProcess) {
      return false
    }

    const commonProcessIds = new Set([
      corteProcess.id,
      ...(corteProcess.before_processes?.map((beforeProcess) => beforeProcess.id) || []),
    ])

    if (formData.production_place === 'SATELITE') {
      const satelliteLine = getProcessLine(satelliteProcess)

      commonProcessIds.forEach((id) => {
        satelliteLine.add(id)
      })

      return satelliteLine.has(process.id)
    }

    if (formData.production_place === 'BLESS') {
      const preparationRelation = corteProcess.after_processes?.find(
        (afterProcess) => afterProcess.id !== satelliteProcess.id,
      )

      if (!preparationRelation) {
        return false
      }

      const preparationProcess = processes.find((item) => item.id === preparationRelation.id)

      if (!preparationProcess) {
        return false
      }

      const blessLine = getProcessLine(preparationProcess)

      commonProcessIds.forEach((id) => {
        blessLine.add(id)
      })

      return blessLine.has(process.id)
    }

    return false
  }

  const getProductionProcess = () => {
    return processes.find((item) => item?.settings?.paragraph === 'production_place')
  }

  const getBlessExclusiveProcessIds = () => {
    const productionProcess = getProductionProcess()

    if (!productionProcess) {
      return new Set()
    }

    const corteRelation = productionProcess.before_processes?.[0]

    if (!corteRelation) {
      return new Set()
    }

    const corteProcess = processes.find((item) => item.id === corteRelation.id)

    if (!corteProcess) {
      return new Set()
    }

    const nextProcesses = corteProcess.after_processes || []

    const blessStartRelation = nextProcesses.find(
      (nextProcess) => nextProcess.id !== productionProcess.id,
    )

    if (!blessStartRelation) {
      return new Set()
    }

    const blessStartProcess = processes.find((item) => item.id === blessStartRelation.id)

    if (!blessStartProcess) {
      return new Set()
    }

    const satelliteProcessIds = new Set()

    const visitSatellite = (currentProcess) => {
      if (!currentProcess) {
        return
      }

      if (satelliteProcessIds.has(currentProcess.id)) {
        return
      }

      satelliteProcessIds.add(currentProcess.id)

      currentProcess.after_processes?.forEach((nextProcess) => {
        const fullNextProcess = processes.find((item) => item.id === nextProcess.id)

        if (fullNextProcess) {
          visitSatellite(fullNextProcess)
        }
      })
    }

    visitSatellite(productionProcess)

    const exclusiveProcessIds = new Set()

    const visitBless = (currentProcess) => {
      if (!currentProcess) {
        return
      }

      if (satelliteProcessIds.has(currentProcess.id)) {
        return
      }

      if (exclusiveProcessIds.has(currentProcess.id)) {
        return
      }

      exclusiveProcessIds.add(currentProcess.id)

      currentProcess.after_processes?.forEach((nextProcess) => {
        const fullNextProcess = processes.find((item) => item.id === nextProcess.id)

        if (fullNextProcess) {
          visitBless(fullNextProcess)
        }
      })
    }

    visitBless(blessStartProcess)

    return exclusiveProcessIds
  }

  const getSatelliteStatus = (details) => {
    const exclusiveProcessIds = getBlessExclusiveProcessIds()

    if (exclusiveProcessIds.size === 0) {
      return 'Pendiente'
    }

    const statuses = [...exclusiveProcessIds].map(
      (processId) => details?.find((item) => item.model_id === processId)?.status || 'Pendiente',
    )

    if (statuses.some((status) => status === 'Pendiente')) {
      return 'Pendiente'
    }
    if (statuses.some((status) => status === 'En revision')) {
      return 'En revision'
    }

    if (statuses.every((status) => status === 'Aprobado')) {
      return 'Aprobado'
    }

    return 'Pendiente'
  }

  const getProcessStatus = (process, detail) => {
    if (process?.settings?.paragraph === 'production_place') {
      if (formData?.production_place === 'SATELITE') {
        return getSatelliteStatus(details)
      }

      return detail?.status || 'Pendiente'
    }

    return detail?.status || 'Pendiente'
  }

  return (
    <>
      {curveDestinations.map((destination, index) => {
        const curveRow = curve.find((item) => item.destination === destination)
        const destinationStyle = destinationStyles[destination]
        const curveCellStyle = {
          background: destinationStyle.background,
        }

        const cut = production_order?.cut
        const cutStyle = getCutColor(cut)

        const options = technical_sheet
          ? [
              {
                value: null,
                label: '-',
              },
              ...(destination === 'STARA'
                ? technical_sheet.products?.length
                  ? technical_sheet.products.map((product) => ({
                      value: product.id,
                      label: product.code,
                    }))
                  : product_stara_change
                    ? [
                        {
                          value: product_stara_change.id,
                          label: product_stara_change.code,
                        },
                      ]
                    : []
                : technical_sheet.product
                  ? [
                      {
                        value: technical_sheet.product.id,
                        label: technical_sheet.product.code,
                      },
                    ]
                  : []),
            ]
          : []

        const showAddProductButton =
          destination === 'STARA' &&
          technical_sheet?.products?.length === 0 &&
          !product_stara_change

        const hasCurveError =
          errors?.['curve']?.length > 0 || errors?.[`curve.${destination}`]?.length > 0

        const showCurveError = hasCurveError && !showAddProductButton

        return (
          <tr
            key={`${production_order.id}-${destination}`}
            className={[
              index === curveDestinations.length - 1 ? 'production-order-end' : '',
              showTechnicalSheetData && index === 0 ? '' : 'production-order-continued',
            ]
              .filter(Boolean)
              .join(' ')}
          >
            {showTechnicalSheetData && index === 0 && (
              <>
                <td rowSpan={technicalSheetRowSpan} className="table-cell cell-width-160">
                  <div className="d-flex align-items-center justify-content-center h-100">
                    <span className="font-inter text-center table-input">
                      {renderValue(technical_sheet?.code)}
                    </span>
                  </div>
                </td>

                <td rowSpan={technicalSheetRowSpan} className="table-cell cell-width-160">
                  <div className="d-flex align-items-center justify-content-center h-100">
                    <span className="font-inter text-center table-input">
                      {renderValue(technical_sheet?.garment_type?.name)}
                    </span>
                  </div>
                </td>

                <td rowSpan={technicalSheetRowSpan} className="table-cell cell-width-160">
                  <div className="d-flex align-items-center justify-content-center h-100">
                    <span className="font-inter text-center table-input">
                      {renderValue(technical_sheet?.wash_tone?.name)}
                    </span>
                  </div>
                </td>

                <td rowSpan={technicalSheetRowSpan} className="table-cell cell-width-160">
                  <div className="d-flex align-items-center justify-content-center h-100">
                    <span className="font-inter text-center table-input">
                      {renderValue(technical_sheet?.boot_type?.name)}
                    </span>
                  </div>
                </td>

                <td rowSpan={technicalSheetRowSpan} className="table-cell cell-width-160">
                  <div className="d-flex align-items-center justify-content-center h-100">
                    <span className="font-inter text-center table-input">
                      {renderValue(technical_sheet?.observation)}
                    </span>
                  </div>
                </td>

                <td rowSpan={technicalSheetRowSpan} className="table-cell">
                  <div className="d-flex justify-content-center align-items-center h-100">
                    {technical_sheet?.photo_d?.path ? (
                      <div
                        className="overflow-hidden rounded-12"
                        style={{
                          width: '110px',
                          height: '125px',
                          border: '1px solid var(--kanri-gray-200)',
                          background: 'var(--kanri-surface)',
                          padding: '3px',
                        }}
                      >
                        <LoadingImage
                          className="w-100 h-100 object-fit-contain cursor-pointer"
                          src={technical_sheet.photo_d.path}
                          alt="Foto delantera"
                          onClick={() => setShowFullscreen(technical_sheet.photo_d.path)}
                          style={{ borderRadius: '9px' }}
                        />
                      </div>
                    ) : (
                      <NoPhoto width="110px" height="125px" />
                    )}
                  </div>
                </td>

                <td rowSpan={technicalSheetRowSpan} className="table-cell">
                  <div className="d-flex justify-content-center align-items-center h-100">
                    {technical_sheet?.photo_t?.path ? (
                      <div
                        className="overflow-hidden rounded-12"
                        style={{
                          width: '110px',
                          height: '125px',
                          border: '1px solid var(--kanri-gray-200)',
                          background: 'var(--kanri-surface)',
                          padding: '3px',
                        }}
                      >
                        <LoadingImage
                          className="w-100 h-100 object-fit-contain cursor-pointer"
                          src={technical_sheet.photo_t.path}
                          alt="Foto delantera"
                          onClick={() => setShowFullscreen(technical_sheet.photo_t.path)}
                          style={{ borderRadius: '9px' }}
                        />
                      </div>
                    ) : (
                      <NoPhoto width="110px" height="125px" />
                    )}
                  </div>
                </td>
              </>
            )}

            {index === 0 && (
              <>
                <td
                  rowSpan={4}
                  className={`table-cell ${errors?.['fabric_id'] ? 'table-cell-error' : ''}`}
                  style={{ width: '200px' }}
                >
                  <div className="d-flex align-items-center justify-content-center h-100 px-2">
                    <Select
                      noOptionsMessage={noOptions('telas')}
                      value={fabrics[formData.fabric_id] ?? null}
                      options={Object.values(fabrics).filter(
                        (fabric) =>
                          !fabric.data?.deleted_at ||
                          fabric.value === production_order.fabric?.model_id,
                      )}
                      onChange={(selected) => handleChange('fabric_id', selected.value)}
                      isSearchable
                      isDisabled={is_reference_reasigned || !Object.keys(fabrics).length}
                      className="font-inter w-100"
                      placeholder="Seleccione tela..."
                      menuPortalTarget={document.body}
                      menuPosition="fixed"
                      styles={{
                        ...getSelectStylesInsertUniq(),
                        singleValue: (base) => ({
                          ...base,
                          whiteSpace: 'normal',
                          overflow: 'visible',
                          textOverflow: 'unset',
                          wordBreak: 'break-word',
                          lineHeight: '1.3',
                          margin: 0,
                          textAlign: 'center',
                        }),
                        option: (base) => ({
                          ...base,
                          whiteSpace: 'normal',
                          wordBreak: 'break-word',
                        }),
                      }}
                    />
                    {errors?.['fabric_id']?.length > 0 && (
                      <div style={{ position: 'relative' }}>
                        <span
                          className="cursor-pointer"
                          style={{ color: '#ef4444' }}
                          onClick={() =>
                            setOpenPopover(openPopover === 'fabric_id' ? null : 'fabric_id')
                          }
                        >
                          <BadgeAlert size={16} />
                        </span>
                        <CPopover
                          visible={openPopover === 'fabric_id'}
                          placement="top"
                          onHide={() => setOpenPopover(null)}
                          title={
                            <div
                              className="d-flex align-items-center gap-2 font-montserrat fw-bold fs-sm"
                              style={{ color: 'var(--kanri-danger-dark)', padding: '2px 0' }}
                            >
                              <BadgeAlert size={15} className="text-danger" />
                              <span>Errores de validación</span>
                            </div>
                          }
                          content={
                            <div
                              className="font-inter custom-popover-error fs-sm"
                              style={{ maxWidth: '260px' }}
                            >
                              {errors?.['fabric_id'].map((err, i) => (
                                <div
                                  key={i}
                                  className="d-flex align-items-start gap-2 p-1 rounded-2"
                                >
                                  <span className="ws-pre-line">{err}</span>
                                </div>
                              ))}
                            </div>
                          }
                        >
                          <span
                            className="position-absolute"
                            style={{ transform: 'translateY(-10px)' }}
                          />
                        </CPopover>
                      </div>
                    )}
                  </div>
                </td>

                <td
                  rowSpan={4}
                  className={`table-cell ${errors?.['color_id'] ? 'table-cell-error' : ''}`}
                >
                  <div className="d-flex align-items-center justify-content-center h-100 px-2">
                    <Select
                      noOptionsMessage={noOptions('colores')}
                      value={
                        fabrics && formData?.fabric_id
                          ? (fabrics[formData.fabric_id]?.data?.color_id
                              ?.map((item) => ({
                                label: `${item.settings?.code ?? ''} - ${item.name}`,
                                value: item.id,
                              }))
                              .find((item) => item.value === formData.color_id) ?? null)
                          : null
                      }
                      options={
                        fabrics && formData?.fabric_id
                          ? fabrics?.[formData?.fabric_id]?.data?.color_id?.map((item) => ({
                              label: `${item.settings.code} - ${item.name}`,
                              value: item.id,
                            }))
                          : []
                      }
                      onChange={(selected) => handleChange('color_id', selected.value)}
                      isSearchable
                      isDisabled={is_reference_reasigned}
                      className="font-inter w-100"
                      placeholder="Seleccione color..."
                      menuPortalTarget={document.body}
                      menuPosition="fixed"
                      styles={{
                        ...getSelectStylesInsertUniq(),
                        singleValue: (base) => ({
                          ...base,
                          whiteSpace: 'normal',
                          overflow: 'visible',
                          textOverflow: 'unset',
                          wordBreak: 'break-word',
                          lineHeight: '1.3',
                          margin: 0,
                          textAlign: 'center',
                        }),
                        option: (base) => ({
                          ...base,
                          whiteSpace: 'normal',
                          wordBreak: 'break-word',
                        }),
                      }}
                    />
                    {errors?.['color_id']?.length > 0 && (
                      <div style={{ position: 'relative' }}>
                        <span
                          className="cursor-pointer"
                          style={{ color: '#ef4444' }}
                          onClick={() =>
                            setOpenPopover(openPopover === 'color_id' ? null : 'color_id')
                          }
                        >
                          <BadgeAlert size={16} />
                        </span>
                        <CPopover
                          visible={openPopover === 'color_id'}
                          placement="top"
                          onHide={() => setOpenPopover(null)}
                          title={
                            <div
                              className="d-flex align-items-center gap-2 font-montserrat fw-bold fs-sm"
                              style={{ color: 'var(--kanri-danger-dark)', padding: '2px 0' }}
                            >
                              <BadgeAlert size={15} className="text-danger" />
                              <span>Errores de validación</span>
                            </div>
                          }
                          content={
                            <div
                              className="font-inter custom-popover-error fs-sm"
                              style={{ maxWidth: '260px' }}
                            >
                              {errors?.['color_id'].map((err, i) => (
                                <div
                                  key={i}
                                  className="d-flex align-items-start gap-2 p-1 rounded-2"
                                >
                                  <span className="ws-pre-line">{err}</span>
                                </div>
                              ))}
                            </div>
                          }
                        >
                          <span
                            className="position-absolute"
                            style={{ transform: 'translateY(-10px)' }}
                          />
                        </CPopover>
                      </div>
                    )}
                  </div>
                </td>

                <td
                  rowSpan={4}
                  className={`table-cell ${errors?.['cut'] ? 'table-cell-error' : ''}`}
                >
                  <div className="d-flex align-items-center justify-content-center h-100">
                    <span
                      className="font-inter rounded-3 fw-semibold"
                      style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        minWidth: '32px',
                        height: '35px',
                        padding: '2px 10px',
                        backgroundColor: cutStyle.background,
                        color: cutStyle.color,
                        border: `1px solid ${cutStyle.border}`,
                        fontSize: '25px',
                      }}
                    >
                      {cut ?? 'N/A'}
                    </span>
                    {errors?.['cut']?.length > 0 && (
                      <div style={{ position: 'relative' }}>
                        <span
                          className="cursor-pointer"
                          style={{ color: '#ef4444' }}
                          onClick={() => setOpenPopover(openPopover === 'cut' ? null : 'cut')}
                        >
                          <BadgeAlert size={16} />
                        </span>
                        <CPopover
                          visible={openPopover === 'cut'}
                          placement="top"
                          onHide={() => setOpenPopover(null)}
                          title={
                            <div
                              className="d-flex align-items-center gap-2 font-montserrat fw-bold fs-sm"
                              style={{ color: 'var(--kanri-danger-dark)', padding: '2px 0' }}
                            >
                              <BadgeAlert size={15} className="text-danger" />
                              <span>Errores de validación</span>
                            </div>
                          }
                          content={
                            <div
                              className="font-inter custom-popover-error fs-sm"
                              style={{ maxWidth: '260px' }}
                            >
                              {errors?.['cut'].map((err, i) => (
                                <div
                                  key={i}
                                  className="d-flex align-items-start gap-2 p-1 rounded-2"
                                >
                                  <span className="ws-pre-line">{err}</span>
                                </div>
                              ))}
                            </div>
                          }
                        >
                          <span
                            className="position-absolute"
                            style={{ transform: 'translateY(-10px)' }}
                          />
                        </CPopover>
                      </div>
                    )}
                  </div>
                </td>

                <td
                  rowSpan={4}
                  className={`table-cell ${placeErrors.length > 0 ? 'table-cell-error' : ''}`}
                >
                  <div className="d-flex align-items-center justify-content-center h-100 w-100">
                    <span className="font-inter fw-semibold text-center px-2 fs-base text-kanri-body cursor-pointer">
                      {formData?.production_place === 'BLESS'
                        ? 'BLESS'
                        : formData?.production_place === 'SATELITE'
                          ? suppliers[formData?.supplier_id]?.label || 'SATÉLITE'
                          : '-'}
                    </span>
                    {placeErrors.length > 0 && (
                      <div style={{ position: 'relative' }}>
                        <span
                          className="cursor-pointer"
                          style={{ color: '#ef4444' }}
                          onClick={() =>
                            setOpenPopover(
                              openPopover === 'production_place' ? null : 'production_place',
                            )
                          }
                        >
                          <BadgeAlert size={16} />
                        </span>

                        <CPopover
                          visible={openPopover === 'production_place'}
                          placement="top"
                          onHide={() => setOpenPopover(null)}
                          title={
                            <div
                              className="d-flex align-items-center gap-2 font-montserrat fw-bold fs-sm"
                              style={{ color: 'var(--kanri-danger-dark)', padding: '2px 0' }}
                            >
                              <BadgeAlert size={15} className="text-danger" />
                              <span>Errores de validación</span>
                            </div>
                          }
                          content={
                            <div
                              className="font-inter custom-popover-error fs-sm"
                              style={{ maxWidth: '260px' }}
                            >
                              {placeErrors.map((err, i) => (
                                <div
                                  key={i}
                                  className="d-flex align-items-start gap-2 p-1 rounded-2"
                                >
                                  <span className="ws-pre-line">{err}</span>
                                </div>
                              ))}
                            </div>
                          }
                        >
                          <span
                            className="position-absolute"
                            style={{ transform: 'translateY(-10px)' }}
                          />
                        </CPopover>
                      </div>
                    )}
                  </div>
                </td>
              </>
            )}

            <td
              className={`table-cell text-center align-middle ${
                showCurveError ? 'table-cell-error' : ''
              }`}
              style={{
                borderLeft: `4px solid ${destinationStyle.border}`,
                background: destinationStyle.background,
              }}
            >
              <div className="d-flex align-items-center justify-content-center h-100">
                <span className="font-inter text-center table-input fw-medium">{destination}</span>
              </div>
            </td>

            <td
              className={`table-cell text-center align-middle ${
                showCurveError ? 'table-cell-error' : ''
              }`}
              style={curveCellStyle}
            >
              <div className="d-flex align-items-center justify-content-center h-100 px-2">
                {destination !== 'STARA' ? (
                  <Select
                    noOptionsMessage={noOptions('referencias')}
                    value={
                      options.find((option) => option.value === curveRow?.reference_id) ?? null
                    }
                    options={options}
                    onChange={(selected) =>
                      handleChangeReference(
                        destination,
                        selected?.value ?? null,
                        selected?.label ?? null,
                      )
                    }
                    isSearchable
                    className="font-inter w-100"
                    placeholder="Seleccione..."
                    menuPortalTarget={document.body}
                    menuPosition="fixed"
                    isDisabled={is_reference_reasigned}
                    styles={getSelectStylesInsertUniq()}
                  />
                ) : technical_sheet?.products?.length > 0 || !!product_stara_change ? (
                  <Select
                    noOptionsMessage={noOptions('referencias')}
                    value={
                      options.find((option) => option.value === curveRow?.reference_id) ?? null
                    }
                    options={options}
                    onChange={(selected) =>
                      handleChangeReference(
                        destination,
                        selected?.value ?? null,
                        selected?.label ?? null,
                      )
                    }
                    isSearchable
                    isDisabled={is_reference_reasigned}
                    className="font-inter w-100"
                    placeholder="Seleccione..."
                    menuPortalTarget={document.body}
                    menuPosition="fixed"
                    styles={getSelectStylesInsertUniq()}
                  />
                ) : (
                  <CButton
                    color="primary"
                    variant="outline"
                    size="sm"
                    className="d-inline-flex align-items-center gap-1 py-1 px-2 border-dashed"
                    style={{
                      fontSize: '0.78rem',
                      fontWeight: '500',
                      borderStyle: 'dashed',
                    }}
                    disabled={is_reference_reasigned}
                    onClick={() => {
                      setFormDataStara(initialFormDataStara())
                      setValidatedAdd(null)
                      setModalAddProductStara(true)
                      fetchTrademarks().catch((error) =>
                        console.error('Error obteniendo marcas:', error),
                      )
                    }}
                  >
                    <Plus size={14} />
                    <span>Agregar producto</span>
                  </CButton>
                )}

                {showCurveError && (
                  <div style={{ position: 'relative' }}>
                    <span
                      className="cursor-pointer"
                      style={{ color: '#ef4444' }}
                      onClick={() =>
                        setOpenPopover(
                          openPopover === `curve-${destination}` ? null : `curve-${destination}`,
                        )
                      }
                    >
                      <BadgeAlert size={16} />
                    </span>

                    <CPopover
                      visible={openPopover === `curve-${destination}`}
                      placement="top"
                      onHide={() => setOpenPopover(null)}
                      title={
                        <div
                          className="d-flex align-items-center gap-2 font-montserrat fw-bold fs-sm"
                          style={{ color: 'var(--kanri-danger-dark)', padding: '2px 0' }}
                        >
                          <BadgeAlert size={15} className="text-danger" />
                          <span>Errores de validación</span>
                        </div>
                      }
                      content={
                        <div
                          className="font-inter custom-popover-error fs-sm"
                          style={{ maxWidth: '260px' }}
                        >
                          {[
                            ...(errors?.['curve'] || []),
                            ...(errors?.[`curve.${destination}`] || []),
                          ].map((err, i) => (
                            <div key={i} className="d-flex align-items-start gap-2 p-1 rounded-2">
                              <span className="ws-pre-line">{err}</span>
                            </div>
                          ))}
                        </div>
                      }
                    >
                      <span
                        className="position-absolute"
                        style={{
                          transform: 'translateY(-10px)',
                        }}
                      />
                    </CPopover>
                  </div>
                )}
              </div>
            </td>

            {sizes.map((size) => {
              const isFocused =
                focusedInput?.destination === destination && focusedInput?.size === size.id

              const curveRow = getCurveRow(destination)

              const quantity =
                curveRow?.quantities.find((item) => item.size_id === size.id)?.quantity ?? 0

              return (
                <td
                  key={size.id}
                  className={`table-cell text-center align-middle ${
                    showCurveError ? 'table-cell-error' : ''
                  }`}
                  style={curveCellStyle}
                >
                  <CFormInput
                    type="number"
                    min={0}
                    step={1}
                    value={isFocused && quantity === 0 ? '' : quantity}
                    className="table-input border-0 shadow-none py-2px font-inter w-100 text-center"
                    style={{
                      background: 'transparent',
                      outline: 'none',
                      cursor: 'text',
                    }}
                    onFocus={() => {
                      setFocusedInput({
                        destination,
                        size: size.id,
                      })
                    }}
                    onBlur={() => {
                      handleQuantityBlur(destination, size.id, quantity)
                      setFocusedInput(null)
                    }}
                    onKeyDown={(e) => {
                      if (['e', 'E', '+', '-', '.', ','].includes(e.key)) {
                        e.preventDefault()
                      }
                      if (e.key === 'Enter') {
                        e.preventDefault()
                        e.currentTarget.blur()
                      }
                    }}
                    onChange={(e) => {
                      const value = e.target.value

                      if (/^\d*$/.test(value)) {
                        handleQuantityChange(destination, size.id, value)
                      }
                    }}
                    disabled={!curveRow?.reference_id || is_reference_reasigned || curveLocked}
                    title={curveLocked ? curveLockedMessage : undefined}
                  />
                </td>
              )
            })}

            <td
              className={`table-cell text-center align-middle ${
                showCurveError ? 'table-cell-error' : ''
              }`}
              style={curveCellStyle}
            >
              {!!builder ? (
                <CFormInput
                  type="number"
                  min={0}
                  step={1}
                  disabled={
                    is_reference_reasigned ||
                    curveLocked ||
                    (!curveRow?.reference_id && !getDefaultReference(destination))
                  }
                  title={curveLocked ? curveLockedMessage : undefined}
                  value={
                    editingTotal?.destination === destination
                      ? editingTotal.value
                      : getDestinationTotal(destination)
                  }
                  className="table-input border-0 shadow-none py-2px font-inter w-100 text-center fw-semibold"
                  style={{
                    background: 'transparent',
                    outline: 'none',
                  }}
                  onFocus={() =>
                    setEditingTotal({
                      destination,
                      value: String(getDestinationTotal(destination) || ''),
                    })
                  }
                  onChange={(e) => {
                    if (/^\d*$/.test(e.target.value)) {
                      setEditingTotal({ destination, value: e.target.value })
                    }
                  }}
                  onKeyDown={(e) => {
                    if (['e', 'E', '+', '-', '.', ','].includes(e.key)) {
                      e.preventDefault()
                    }
                    if (e.key === 'Enter') {
                      e.preventDefault()
                      e.currentTarget.blur()
                    }
                  }}
                  onBlur={() => handleBuilderTotalBlur(destination)}
                />
              ) : (
                <span className="table-input fw-semibold">{getDestinationTotal(destination)}</span>
              )}
            </td>

            {index === 0 && (
              <>
                {processes.map((process) => {
                  const detail = details.find((item) => item.model_id === process.id)

                  return (
                    <td
                      key={process.id}
                      rowSpan={4}
                      className={`table-cell text-center align-middle ${errors?.[`production_order_details.${process.id}.settings.date`] ? 'table-cell-error' : ''}`}
                    >
                      <div className="d-flex flex-column align-items-center justify-content-center h-100 gap-1">
                        <div
                          className="d-flex justify-content-center align-items-center w-100 text-kanri-muted bg-kanri-gray-50 lh-sm"
                          style={{
                            border: '1px solid var(--kanri-gray-300)',
                            padding: '12px 12px',
                          }}
                        >
                          <span
                            className="font-inter text-center fs-xs lh-sm"
                            style={{ minWidth: '126px' }}
                          >
                            {detail?.typology?.[0]?.name ?? '-'}
                          </span>
                        </div>

                        <div
                          className={`gap-2 w-100 ${
                            !isProcessEnabled(process)
                              ? 'status-badge-aux-no-place badge-status-disabled-aux'
                              : `${partialOf(process) ? 'status-badge-pending' : getStatusBadgeClass(getProcessStatus(process, detail))} ${formData.status === 'Cancelado' ? 'status-badge-aux-no-place' : 'status-badge-aux'}`
                          }`}
                        >
                          {!isProcessEnabled(process) ? (
                            <span
                              className="font-inter text-center px-2 fs-xs text-kanri-muted"
                              style={{ lineHeight: '1' }}
                            >
                              -
                            </span>
                          ) : detail?.status === 'Pendiente' ? (
                            <span
                              className="font-inter text-center fs-sm"
                              style={{ padding: '1px' }}
                              title="El proceso aún no ha sido aprobado por Gerencia"
                            >
                              PENDIENTE
                            </span>
                          ) : formData.status === 'Cancelado' ? (
                            <span
                              className="font-inter text-center px-2 fs-xs text-kanri-muted"
                              style={{ lineHeight: '1' }}
                              title={
                                formData.status === 'Cancelado'
                                  ? 'Una orden cancelada no se puede programar.'
                                  : undefined
                              }
                            >
                              -
                            </span>
                          ) : (
                            <input
                              type="date"
                              value={programation[process.id]?.date ?? ''}
                              onChange={(e) => handleDateChange(process.id, e.target.value)}
                              min={new Date().toLocaleDateString('en-CA')}
                              className={`process-date-input font-inter text-center border-0 shadow-none cursor-pointer fs-base ${
                                unworkedDateOf(process)
                                  ? 'date-unworked'
                                  : partialOf(process)
                                    ? 'text-plan-partial'
                                    : 'text-kanri-body'
                              }`}
                              style={{ background: 'transparent', outline: 'none' }}
                              disabled={
                                !formData.production_place ||
                                is_reference_reasigned ||
                                dateLocked(process)
                              }
                              title={
                                dateLocked(process)
                                  ? 'Esta referencia ya se trabajó en este proceso: su fecha no se puede cambiar.'
                                  : undefined
                              }
                            />
                          )}
                          {unworkedDateOf(process) && (
                            <CellError
                              title="Fecha sin trabajar"
                              messages={[unworkedMessage(unworkedDateOf(process))]}
                            />
                          )}
                          {partialOf(process) && (
                            <CellError
                              tone="warning"
                              title="Trabajada en parte"
                              messages={[
                                `Se trabajó en parte: se hizo ${partialOf(process).done.join(', ') || 'una parte'} y falta ${partialOf(process).missing.join(', ')}. Es solo un aviso: lo que falta se programa en el turno.`,
                              ]}
                            />
                          )}

                          {errors?.[`production_order_details.${process.id}.settings.date`]
                            ?.length > 0 && (
                            <div style={{ position: 'relative' }}>
                              <span
                                className="cursor-pointer"
                                style={{ color: '#ef4444' }}
                                onClick={() =>
                                  setOpenPopover(
                                    openPopover === `date_${process.id}`
                                      ? null
                                      : `date_${process.id}`,
                                  )
                                }
                              >
                                <BadgeAlert size={16} />
                              </span>
                              <CPopover
                                visible={openPopover === `date_${process.id}`}
                                placement="top"
                                onHide={() => setOpenPopover(null)}
                                title={
                                  <div
                                    className="d-flex align-items-center gap-2 font-montserrat fw-bold fs-sm"
                                    style={{ color: 'var(--kanri-danger-dark)', padding: '2px 0' }}
                                  >
                                    <BadgeAlert size={15} className="text-danger" />
                                    <span>Errores de validación</span>
                                  </div>
                                }
                                content={
                                  <div
                                    className="font-inter custom-popover-error fs-sm"
                                    style={{ maxWidth: '260px' }}
                                  >
                                    {errors?.[
                                      `production_order_details.${process.id}.settings.date`
                                    ].map((err, i) => (
                                      <div
                                        key={i}
                                        className="d-flex align-items-start gap-2 p-1 rounded-2"
                                      >
                                        <span className="ws-pre-line">{err}</span>
                                      </div>
                                    ))}
                                  </div>
                                }
                              >
                                <span
                                  className="position-absolute"
                                  style={{ transform: 'translateY(-10px)' }}
                                />
                              </CPopover>
                            </div>
                          )}
                        </div>
                      </div>
                    </td>
                  )
                })}
                <td
                  rowSpan={4}
                  className={`table-cell text-center align-middle ${errors?.['status'] ? 'table-cell-error' : ''}`}
                >
                  <div className="d-flex align-items-center justify-content-center gap-1">
                    <div
                      className={`status-badge-aux-select gap-2 ${getStatusBadgeClass(formData?.status)}`}
                    >
                      <Select
                        noOptionsMessage={noOptions('estados')}
                        options={opt_status}
                        value={opt_status.find((opt) => opt.value === formData?.status)}
                        onChange={(selected) => handleChange('status', selected.value)}
                        menuPortalTarget={document.body}
                        menuPosition="fixed"
                        styles={selectStylesWithPortal}
                        isDisabled={is_reference_reasigned}
                      />
                    </div>
                    {errors?.['status']?.length > 0 && <CellError messages={errors['status']} />}
                  </div>
                </td>

                <td
                  rowSpan={4}
                  className={`table-cell text-center align-middle ${errors?.['priority'] ? 'table-cell-error' : ''}`}
                >
                  <div className="d-flex flex-column align-items-center justify-content-center gap-1">
                    <div className="d-flex align-items-center justify-content-center px-2 py-2 gap-1">
                      {priority_levels.map((level) => {
                        const isActive = level.value <= currentPriority
                        const isExactCurrent = level.value === currentPriority

                        const currentLevel = priority_levels.find(
                          (item) => item.value === currentPriority,
                        )

                        const unifiedColor = currentLevel?.color || '#F59E0B'

                        const starColor = isExactCurrent
                          ? unifiedColor
                          : isActive
                            ? `${unifiedColor}77`
                            : 'var(--kanri-gray-300)'

                        return (
                          <button
                            className="d-flex align-items-center border-0"
                            key={level.value}
                            type="button"
                            onClick={() => handleChange('priority', level.value)}
                            disabled={is_reference_reasigned}
                            title={`Prioridad ${level.value}`}
                            aria-label={`Asignar prioridad ${level.value} de 5`}
                            style={{
                              background: 'transparent',
                              padding: '2px',
                              cursor: is_reference_reasigned ? 'not-allowed' : 'pointer',
                              justifyContent: 'center',
                              filter: isExactCurrent
                                ? `drop-shadow(0 0 5px ${unifiedColor}88)`
                                : isActive
                                  ? `drop-shadow(0 0 2px ${unifiedColor}44)`
                                  : 'none',
                              transform: isExactCurrent
                                ? 'scale(1.15) translateY(-1px)'
                                : isActive
                                  ? 'scale(1.06)'
                                  : 'scale(1)',
                              transition:
                                'transform 0.2s cubic-bezier(0.175, 0.885, 0.32, 1.275), filter 0.2s ease',
                              opacity: is_reference_reasigned ? 0.6 : 1,
                            }}
                          >
                            <span
                              className="star-wrapper"
                              style={{
                                position: 'relative',
                                display: 'inline-flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                                width: '26px',
                                height: '24px',
                              }}
                            >
                              <svg
                                xmlns="http://www.w3.org/2000/svg"
                                viewBox="0 0 36 34"
                                width={isExactCurrent ? 28 : 24}
                                height={isExactCurrent ? 26 : 22}
                                aria-hidden="true"
                                style={{
                                  display: 'block',
                                  overflow: 'visible',
                                }}
                              >
                                <path
                                  fill={starColor}
                                  d="M19.6859343,0.861782958 L24.8136328,8.05088572 C25.0669318,8.40601432 25.4299179,8.6717536 25.8489524,8.80883508 L34.592052,11.6690221 C35.6704701,12.021812 36.2532905,13.1657829 35.8938178,14.2241526 C35.8056709,14.4836775 35.6647294,14.7229267 35.4795411,14.9273903 L29.901129,21.0864353 C29.5299163,21.4962859 29.3444371,22.0366367 29.3872912,22.5833831 L30.1116131,31.8245163 C30.1987981,32.9368499 29.3506698,33.9079379 28.2172657,33.993502 C27.9437428,34.0141511 27.6687738,33.9809301 27.4085205,33.8957918 L18.6506147,31.0307612 C18.2281197,30.8925477 17.7713439,30.8925477 17.3488489,31.0307612 L8.59094317,33.8957918 C7.51252508,34.2485817 6.34688429,33.6765963 5.98741159,32.6182265 C5.90066055,32.3628499 5.86681029,32.0929542 5.88785051,31.8245163 L6.61217242,22.5833831 C6.65502653,22.0366367 6.46954737,21.4962859 6.09833466,21.0864353 L0.519922484,14.9273903 C-0.235294755,14.0935658 -0.158766688,12.8167745 0.690852706,12.0755971 C0.899189467,11.8938511 1.14297067,11.7555303 1.40741159,11.6690221 L10.1505113,8.80883508 C10.5695458,8.6717536 10.9325319,8.40601432 11.1858308,8.05088572 L16.3135293,0.861782958 C16.9654141,-0.0521682813 18.2488096,-0.274439442 19.1800736,0.365326425 C19.3769294,0.500563797 19.5481352,0.668586713 19.6859343,0.861782958 Z"
                                />
                              </svg>

                              {isExactCurrent && (
                                <span
                                  className="fs-xs"
                                  style={{
                                    position: 'absolute',
                                    top: '55%',
                                    left: '50%',
                                    transform: 'translate(-50%, -52%)',
                                    fontWeight: 700,
                                    color: '#FFFFFF',
                                    pointerEvents: 'none',
                                    textShadow: '0 1px 2px rgba(0,0,0,0.3)',
                                  }}
                                >
                                  {level.value}
                                </span>
                              )}
                            </span>
                          </button>
                        )
                      })}
                    </div>

                    <span
                      className="font-inter fs-xs fw-semibold"
                      style={{
                        color:
                          currentPriority > 0
                            ? priorityOptions.find((o) => o.value === currentPriority)?.color ||
                              'var(--kanri-gray-600)'
                            : 'var(--kanri-gray-400)',
                      }}
                    >
                      {currentPriority > 0
                        ? `Nivel ${currentPriority} - ${priorityOptions.find((o) => o.value === currentPriority)?.label || ''}`
                        : 'Sin prioridad'}
                    </span>
                    {errors?.['priority']?.length > 0 && (
                      <CellError messages={errors['priority']} />
                    )}
                  </div>
                </td>

                <td
                  rowSpan={4}
                  className={`table-cell text-center align-middle ${otherErrors.length > 0 ? 'table-cell-error' : ''}`}
                >
                  <div className="d-flex align-items-center justify-content-center gap-2">
                    <AppTooltip
                      content={orderCancelled ? cancelledMessage : 'Cambiar lugar de producción'}
                      placement="top"
                    >
                      <button
                        type="button"
                        className="action-btn edit-btn"
                        onClick={handleOpenChangePlace}
                        disabled={is_reference_reasigned || orderCancelled}
                      >
                        <div className="position-relative d-inline-flex">
                          <Package size={16} />
                          <RefreshCw
                            size={10}
                            strokeWidth={3}
                            className="position-absolute  rounded-circle"
                            style={{
                              bottom: -1,
                              right: -4,
                              background: 'var(--kanri-info-soft)',
                            }}
                          />
                        </div>
                      </button>
                    </AppTooltip>

                    <AppTooltip
                      content={orderCancelled ? cancelledMessage : 'Definir de Prioridad'}
                      placement="top"
                    >
                      <button
                        type="button"
                        className="action-btn restore-btn"
                        onClick={() => setOpenModalPriority(true)}
                        disabled={orderCancelled}
                      >
                        <div className="position-relative d-inline-flex">
                          <OctagonAlert size={16} />
                        </div>
                      </button>
                    </AppTooltip>

                    {!has_references_reasigned &&
                      (hasReassignment[production_order.id] ? (
                        <>
                          <AppTooltip content="Editar Reasignación" placement="top">
                            <button
                              className="td-button-reasigned-edit"
                              onClick={() => {
                                setOpenModalReasigned(true)
                              }}
                            >
                              <Edit size={16} />
                            </button>
                          </AppTooltip>

                          <AppTooltip content="Eliminar Reasignación" placement="top">
                            <button className="td-button-delete" onClick={handleDeleteReassignment}>
                              <CircleX size={16} />
                            </button>
                          </AppTooltip>
                        </>
                      ) : (
                        <>
                          <AppTooltip
                            content={
                              orderCancelled
                                ? cancelledMessage
                                : production_order.in_traceability
                                  ? 'Esta referencia ya tiene trazabilidad o productividad: sus unidades solo se pueden mover desde la trazabilidad.'
                                  : 'Reasignar'
                            }
                            placement="top"
                          >
                            <button
                              className="td-button-reasigned"
                              onClick={() => setOpenModalReasigned(true)}
                              disabled={
                                is_reference_reasigned ||
                                orderCancelled ||
                                !!production_order.in_traceability
                              }
                            >
                              <ArrowRightLeft size={16} />
                            </button>
                          </AppTooltip>

                          {String(production_order.id).startsWith('new') && (
                            <AppTooltip content="Eliminar" placement="top">
                              <button
                                className="td-button-delete"
                                onClick={() => onDeleteOrder?.(production_order.id)}
                              >
                                <Trash2 size={16} />
                              </button>
                            </AppTooltip>
                          )}
                        </>
                      ))}
                    <CellError messages={otherErrors} />
                  </div>
                </td>
              </>
            )}
          </tr>
        )
      })}
      <tr className="production-order-total">
        <td
          colSpan={2}
          className="table-cell text-center align-middle fw-medium font-inter bg-kanri-gray-50 fs-sm"
          style={{
            borderBottom: '2px solid var(--kanri-gray-300)',
            borderLeft: '4px solid var(--kanri-gray-300)',
          }}
        >
          TOTAL
        </td>

        {sizes.map((size) => (
          <td
            key={size.id}
            className="table-cell text-center align-middle fw-medium font-inter bg-kanri-gray-50 fs-sm"
            style={{ borderBottom: '2px solid var(--kanri-gray-300)' }}
          >
            {getSizeTotal(size.id)}
          </td>
        ))}

        <td
          className="table-cell text-center align-middle fw-semibold font-inter fs-sm"
          style={{
            background: 'var(--kanri-gray-100)',
            borderBottom: '2px solid var(--kanri-gray-300)',
          }}
        >
          {getCurveTotal()}
        </td>
      </tr>

      {showModalReasigned && (
        <ModalAddReassignmentCurveProgramation
          openModalReasigned={openModalReasigned}
          setOpenModalReasigned={setOpenModalReasigned}
          products={products}
          sizes={sizes}
          production_order={production_order}
          fetchProducts={fetchProducts}
          product={technical_sheet.product ?? null}
          product_stara={technical_sheet.products?.[0] ?? null}
          curve={curve}
          onReassignmentsChange={onReassignmentsChange}
          onOrderChange={onOrderChange}
          technical_sheet={technical_sheet}
          production_changes={getProductionChanges()}
          production_reassignments={production_reassignments}
          selectedReferences={selectedReferences}
          setSelectedReferences={setSelectedReferences}
          hasReassignment={hasReassignment}
          setHasReassignment={setHasReassignment}
        />
      )}

      {showModalPriority && (
        <ModalDefinePriority
          openModalPriority={openModalPriority}
          setOpenModalPriority={setOpenModalPriority}
          production_order={production_order}
          production_changes={production_changes}
          priority_checks={priority_checks}
          priority_levels={priority_levels}
          priority_rules={priority_rules}
          changeFormData={handleChange}
        />
      )}

      {showModalAddProductStara &&
        createPortal(
          <CModal
            visible={modalAddProductStara}
            onClose={() => {
              setModalAddProductStara(false)
              setFormDataStara(initialFormDataStara())
              setValidatedAdd(null)
            }}
            alignment="center"
            className="font-montserrat"
          >
            <ModalHeader className="modal-header-soft">
              <CModalTitle className="modal-title-soft">Crear Producto</CModalTitle>
            </ModalHeader>
            <CModalBody className="px-4 py-1">
              <CForm className="row g-3 needs-validation p-4">
                <CCol md={12}>
                  <CFormLabel
                    htmlFor="field-code"
                    className="d-flex gap-2 font-inter align-items-center"
                  >
                    <TextInitial size={15} /> Referencia
                    <span className="required-mark">*</span>
                  </CFormLabel>
                  <CFormInput
                    id="field-code"
                    type="text"
                    name="code"
                    value={formDataStara.code}
                    onChange={(e) => {
                      const code = e.target.value.toUpperCase()
                      setFormDataStara((prev) => ({ ...prev, code }))
                    }}
                    invalid={staraCodeErrors.length > 0 || !!createErrors?.['code']}
                    valid={
                      staraCodeErrors.length === 0 &&
                      !createErrors?.['code'] &&
                      formDataStara.code !== '' &&
                      validatedAdd
                    }
                    className="font-montserrat input-custom"
                  />
                  <CFormFeedback invalid>
                    {(staraCodeErrors.length > 0 ? staraCodeErrors : createErrors?.['code'])?.map(
                      (error, index) => (
                        <div key={index} className="d-flex align-items-center gap-1 error-message">
                          <BadgeAlert size={13} />
                          <small className="font-inter ws-pre-line">{error}</small>
                        </div>
                      ),
                    )}
                  </CFormFeedback>
                  <CFormFeedback valid>
                    <div className="d-flex align-items-center gap-1 error-message">
                      <BadgeCheck size={13} />
                      <small className="font-inter">Dato válido</small>
                    </div>
                  </CFormFeedback>
                </CCol>
                <CCol md={12}>
                  <CFormLabel
                    htmlFor="field-trademark_id"
                    className="d-flex gap-2 font-inter align-items-center"
                  >
                    <TextInitial size={15} /> Marca
                    <span className="required-mark">*</span>
                  </CFormLabel>
                  <CFormInput
                    id="field-trademark_id"
                    type="text"
                    name="trademark_id"
                    placeholder={trademarks ? '' : 'Cargando...'}
                    value={staraTrademark?.name ?? ''}
                    disabled
                    className="font-montserrat custom-input"
                    invalid={!!createErrors?.['trademark_id']}
                    valid={
                      !createErrors?.['trademark_id'] && !!staraData.trademark_id && validatedAdd
                    }
                  />
                  <CFormFeedback invalid className={isInvalidTrademarkStara ? 'd-block' : 'd-none'}>
                    {createErrors?.['trademark_id']?.map((error, index) => (
                      <div key={index} className="d-flex align-items-center gap-1 error-message">
                        <BadgeAlert size={13} />
                        <small className="font-inter">{error}</small>
                      </div>
                    ))}
                  </CFormFeedback>
                  <CFormFeedback valid className={isValidTrademarkStara ? 'd-block' : 'd-none'}>
                    <div className="d-flex align-items-center gap-1 error-message">
                      <BadgeCheck size={13} />
                      <small className="font-inter">Dato válido</small>
                    </div>
                  </CFormFeedback>
                </CCol>
                <CCol md={12}>
                  <CFormLabel
                    htmlFor="field-group"
                    className="d-flex gap-2 font-inter align-items-center"
                  >
                    <TextInitial size={15} />
                    Grupo
                    <span className="required-mark">*</span>
                  </CFormLabel>
                  <CFormInput
                    id="field-group"
                    type="text"
                    name="group"
                    placeholder={trademarks ? '' : 'Cargando...'}
                    value={staraTrademark?.group?.[0]?.name ?? ''}
                    disabled
                    className="font-montserrat custom-input"
                    invalid={!!createErrors?.['trademark_id']}
                    valid={
                      !createErrors?.['trademark_id'] && !!staraData.trademark_id && validatedAdd
                    }
                  />
                  <CFormFeedback invalid>
                    {createErrors?.['trademark_id']?.map((error, index) => (
                      <div key={index} className="d-flex align-items-center gap-1 error-message">
                        <BadgeAlert size={13} />
                        <small className="font-inter ws-pre-line">{error}</small>
                      </div>
                    ))}
                  </CFormFeedback>
                  <CFormFeedback valid>
                    <div className="d-flex align-items-center gap-1 error-message">
                      <BadgeCheck size={13} />
                      <small className="font-inter">Dato válido</small>
                    </div>
                  </CFormFeedback>
                </CCol>
                <CCol md={12}>
                  <CFormLabel
                    htmlFor="field-category_id"
                    className="d-flex gap-2 font-inter align-items-center"
                  >
                    <TextInitial size={15} />
                    Categoría
                    <span className="required-mark">*</span>
                  </CFormLabel>
                  <CFormInput
                    id="field-category_id"
                    type="text"
                    name="category_id"
                    value={
                      technical_sheet?.product?.subcategory?.category[0].name
                        ? technical_sheet?.product?.subcategory?.category[0].name
                        : ''
                    }
                    disabled
                    className="font-montserrat custom-input"
                    invalid={!!createErrors?.['category_id']}
                    valid={
                      !createErrors?.['category_id'] &&
                      formDataStara.category_id !== '' &&
                      validatedAdd
                    }
                  />
                  <CFormFeedback invalid className={isInvalidCategoryStara ? 'd-block' : 'd-none'}>
                    {createErrors?.['category_id']?.map((error, index) => (
                      <div key={index} className="d-flex align-items-center gap-1 error-message">
                        <BadgeAlert size={13} />
                        <small className="font-inter">{error}</small>
                      </div>
                    ))}
                  </CFormFeedback>
                  <CFormFeedback valid className={isValidCategoryStara ? 'd-block' : 'd-none'}>
                    <div className="d-flex align-items-center gap-1 error-message">
                      <BadgeCheck size={13} />
                      <small className="font-inter">Dato válido</small>
                    </div>
                  </CFormFeedback>
                </CCol>
                <CCol md={12}>
                  <CFormLabel
                    htmlFor="field-subcategory_id"
                    className="d-flex gap-2 font-inter align-items-center"
                  >
                    <TextInitial size={15} /> Subcategoría
                    <span className="required-mark">*</span>
                  </CFormLabel>
                  <CFormInput
                    id="field-subcategory_id"
                    type="text"
                    name="subcategory_id"
                    value={
                      technical_sheet?.product?.subcategory?.name
                        ? technical_sheet?.product?.subcategory?.name
                        : ''
                    }
                    disabled
                    className="font-montserrat custom-input"
                    invalid={!!createErrors?.['subcategory_id']}
                    valid={
                      !createErrors?.['subcategory_id'] &&
                      formDataStara.subcategory_id !== '' &&
                      validatedAdd
                    }
                  />
                  <CFormFeedback
                    invalid
                    className={isInvalidSubcategoryStara ? 'd-block' : 'd-none'}
                  >
                    {createErrors?.['subcategory_id']?.map((error, index) => (
                      <div key={index} className="d-flex align-items-center gap-1 error-message">
                        <BadgeAlert size={13} />
                        <small className="font-inter">{error}</small>
                      </div>
                    ))}
                  </CFormFeedback>
                  <CFormFeedback valid className={isValidSubcategoryStara ? 'd-block' : 'd-none'}>
                    <div className="d-flex align-items-center gap-1 error-message">
                      <BadgeCheck size={13} />
                      <small className="font-inter">Dato válido</small>
                    </div>
                  </CFormFeedback>
                </CCol>
              </CForm>
            </CModalBody>
            <CModalFooter className="mt-2">
              <CButton
                color="secondary"
                size="sm"
                onClick={() => {
                  setModalAddProductStara(false)
                }}
              >
                Cancelar
              </CButton>
              <CButton
                size="sm"
                className="text-white d-flex align-items-center gap-2 bg-kanri-navy border-0"
                onClick={() => {
                  handleSubmit()
                }}
                disabled={saving}
              >
                {saving ? <CSpinner size="sm" /> : <Save size={16} />}
                Guardar
              </CButton>
            </CModalFooter>
          </CModal>,
          document.body,
        )}

      {showModalChangePlace &&
        createPortal(
          <CModal
            visible={openModalChangePlace}
            onClose={() => {
              setOpenModalChangePlace(false)
            }}
            alignment="center"
            className="font-montserrat"
          >
            <ModalHeader className="modal-header-soft">
              <CModalTitle className="modal-title-soft">Cambiar lugar de producción</CModalTitle>
            </ModalHeader>
            <CModalBody className="px-4 py-1">
              <CForm className="row g-3 needs-validation p-4">
                <CCol md={12}>
                  <CFormLabel
                    htmlFor="field-lugar-de-produccion"
                    className="d-flex gap-2 font-inter align-items-center"
                  >
                    <TextInitial size={15} /> Lugar de Producción
                    <span className="required-mark">*</span>
                  </CFormLabel>
                  <Select
                    inputId="field-lugar-de-produccion"
                    noOptionsMessage={noOptions('lugares de producción')}
                    placeholder="Seleccione..."
                    options={[
                      {
                        label: 'BLESS',
                        value: 'BLESS',
                      },
                      {
                        label: 'SATÉLITE',
                        value: 'SATELITE',
                      },
                    ]}
                    value={
                      changePlaceData.production_place
                        ? {
                            label:
                              changePlaceData.production_place === 'BLESS' ? 'BLESS' : 'SATÉLITE',
                            value: changePlaceData.production_place,
                          }
                        : null
                    }
                    onChange={(selected) => {
                      const value = selected?.value || ''

                      setChangePlaceData((prev) => ({
                        ...prev,
                        production_place: value,
                        supplier_id: value === 'BLESS' ? null : prev.supplier_id,
                      }))
                    }}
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

                  <CFormFeedback invalid>
                    {errors_create?.['code']?.map((error, index) => (
                      <div key={index} className="d-flex align-items-center gap-1">
                        <BadgeAlert size={13} />
                        <small className="font-inter ws-pre-line">{error}</small>
                      </div>
                    ))}
                  </CFormFeedback>
                  <CFormFeedback valid>
                    <div className="d-flex align-items-center gap-1">
                      <BadgeCheck size={13} />
                      <small className="font-inter">Dato válido</small>
                    </div>
                  </CFormFeedback>
                </CCol>
                {changePlaceData.production_place === 'SATELITE' && (
                  <CCol md={12}>
                    <CFormLabel
                      htmlFor="field-satelite"
                      className="d-flex gap-2 font-inter align-items-center"
                    >
                      <TextInitial size={15} /> Satélite
                      <span className="required-mark">*</span>
                    </CFormLabel>
                    <Select
                      inputId="field-satelite"
                      noOptionsMessage={noOptions('satélites')}
                      placeholder="Seleccione..."
                      options={Object.values(suppliers)}
                      isDisabled={!Object.keys(suppliers).length}
                      value={suppliers[changePlaceData.supplier_id] ?? null}
                      onChange={(selected) => {
                        setChangePlaceData((prev) => ({
                          ...prev,
                          supplier_id: selected?.value || null,
                        }))
                      }}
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

                    <CFormFeedback invalid>
                      {errors_create?.['code']?.map((error, index) => (
                        <div key={index} className="d-flex align-items-center gap-1">
                          <BadgeAlert size={13} />
                          <small className="font-inter ws-pre-line">{error}</small>
                        </div>
                      ))}
                    </CFormFeedback>
                    <CFormFeedback valid>
                      <div className="d-flex align-items-center gap-1">
                        <BadgeCheck size={13} />
                        <small className="font-inter">Dato válido</small>
                      </div>
                    </CFormFeedback>
                  </CCol>
                )}
              </CForm>
            </CModalBody>
            <CModalFooter className="mt-2">
              <CButton
                color="secondary"
                size="sm"
                onClick={() => {
                  setOpenModalChangePlace(false)
                }}
              >
                Cancelar
              </CButton>
              <CButton
                size="sm"
                className="text-white d-flex align-items-center gap-2 bg-kanri-navy border-0"
                onClick={() => {
                  handleSaveChangePlace()
                }}
                disabled={saving}
              >
                {saving ? <CSpinner size="sm" /> : <Save size={16} />}
                Guardar
              </CButton>
            </CModalFooter>
          </CModal>,
          document.body,
        )}

      {showFullscreen &&
        createPortal(
          <div
            className="d-flex align-items-center"
            onClick={() => setShowFullscreen(null)}
            style={{
              position: 'fixed',
              inset: 0,
              background: 'rgba(0, 0, 0, 0.9)',
              zIndex: 99999999,
              justifyContent: 'center',
              padding: '40px',
            }}
          >
            <button
              type="button"
              onClick={() => setShowFullscreen(null)}
              style={{
                position: 'absolute',
                top: '20px',
                right: '20px',
                background: 'rgba(255, 255, 255, 0.15)',
                color: '#fff',
                width: '42px',
                height: '42px',
                justifyContent: 'center',
              }}
              className="style-btn-action-image d-flex align-items-center border-0 rounded-circle cursor-pointer"
            >
              <X size={20} />
            </button>

            <LoadingImage
              className="object-fit-contain rounded-12"
              src={showFullscreen}
              alt="Vista ampliada"
              onClick={(e) => e.stopPropagation()}
              style={{
                maxWidth: '90vw',
                maxHeight: '90vh',
                width: 'auto',
                height: 'auto',
                background: 'var(--kanri-surface)',
                padding: '4px',
              }}
            />
          </div>,
          document.body,
        )}
    </>
  )
}

export default React.memo(ProductionOrderRow)
