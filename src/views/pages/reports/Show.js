import api from '../../../API/api'
import { getConfig } from '../../../axiosConfig'
import React, { useEffect, useLayoutEffect, useState, useMemo, useRef } from 'react'
import { createPortal } from 'react-dom'
import {
  CCard,
  CSpinner,
  CButton,
  CFormLabel,
  CFormFeedback,
  CBadge,
  CPagination,
  CPaginationItem,
} from '@coreui/react'
import {
  FileChartColumn,
  ArrowDownUp,
  Filter,
  FileCog,
  Settings2,
  SlidersHorizontal,
  AlertCircle,
  X,
  Plus,
  Minus,
  FileSpreadsheet,
  Download,
  ChevronRight,
  ChevronsLeft,
  ChevronsRight,
  ChevronLeft,
  Search,
  List,
  CalendarDays,
  Lock,
  RotateCcw,
  BadgeAlert,
} from 'lucide-react'
import Select from 'react-select'
import { IoMdArrowDropright } from 'react-icons/io'
import AppTooltip from '@/components/AppTooltip'
import Swal from 'sweetalert2'
import { Toast } from '@/components/Toast'
import { selectStyles } from '@/components/StyleManagementCollection'
import { useSelector } from 'react-redux'
import ReportColumnsModal from '@/components/ReportColumnsModal'
import DatePicker, { registerLocale } from 'react-datepicker'
import { es } from 'date-fns/locale/es'
import 'react-datepicker/dist/react-datepicker.css'
import { thStyle } from '@/components/StyleManagementCollection'
import get from 'lodash/get'
import useScrollTopOnPageChange from '@/hooks/useScrollTopOnPageChange'
import noOptions from '@/utils/noOptions'
import { userPermissions } from '@/utils/permissions'

registerLocale('es', es)

const ReportsHeader = () => (
  <div className="d-flex flex-wrap align-items-center justify-content-between gap-2 mb-4">
    <div className="d-flex">
      <IoMdArrowDropright className="text-kanri-red" size={32} />
      <div className="d-flex flex-column">
        <span
          className="fw-bold font-montserrat text-kanri-strong"
          style={{ fontSize: '1.2rem', lineHeight: '1.1' }}
        >
          Reportes
        </span>
        <span
          className="font-inter text-kanri-muted"
          style={{ fontSize: '.80rem', fontWeight: 400, marginTop: '2px' }}
        >
          Visualiza los reportes
        </span>
      </div>
    </div>
  </div>
)

const ReportPanelSkeleton = () => (
  <div className="animate-fade-in">
    <span className="skeleton mb-4" style={{ width: '100%', height: 150 }} />
    <span className="skeleton" style={{ width: '100%', height: 150 }} />
  </div>
)

const ReportTableSkeleton = ({ columns = 6, rows = 8 }) => (
  <div
    className="mt-4 animate-fade-in rounded-3 overflow-hidden"
    style={{ border: '1px solid var(--kanri-gray-200)', backgroundColor: 'var(--kanri-surface)' }}
  >
    <div className="d-flex flex-wrap align-items-center gap-2" style={{ padding: '14px 18px' }}>
      <span className="skeleton" style={{ width: 220, height: 18 }} />
      <span className="skeleton" style={{ width: 90, height: 22, borderRadius: 11 }} />
    </div>
    <div className="skeleton-row skeleton-row-head">
      {Array.from({ length: columns }, (_, index) => (
        <span key={index} className="skeleton" style={{ height: 14 }} />
      ))}
    </div>
    {Array.from({ length: rows }, (_, row) => (
      <div key={row} className="skeleton-row">
        {Array.from({ length: columns }, (_, index) => (
          <span
            key={index}
            className="skeleton"
            style={{ height: 12, width: `${55 + ((row + index) % 3) * 15}%` }}
          />
        ))}
      </div>
    ))}
  </div>
)

export const ReportPagination = ({ pagination, onChange, unit, loading = false }) => {
  const { current_page: currentPage, total_pages: totalPages } = pagination
  let start = Math.max(1, currentPage - 2)
  const end = Math.min(totalPages, start + 4)
  start = Math.max(1, end - 4)
  const pages = Array.from({ length: end - start + 1 }, (_, index) => start + index)

  return (
    <div className="list-footer font-poppins">
      <div className="text-muted small">
        Página {currentPage} de {totalPages} · {pagination.per_page} {unit} por página
      </div>
      <div className="d-flex align-items-center gap-2">
        {loading && <CSpinner size="sm" className="list-footer-spinner" />}
        <CPagination size="sm" aria-label="Navegación de páginas">
          <CPaginationItem
            aria-label="Primera página"
            disabled={currentPage === 1}
            onClick={() => onChange(1)}
          >
            <ChevronsLeft size={14} />
          </CPaginationItem>
          <CPaginationItem
            aria-label="Página anterior"
            disabled={currentPage === 1}
            onClick={() => onChange(currentPage - 1)}
          >
            <ChevronLeft size={14} />
          </CPaginationItem>
          {start > 1 && <CPaginationItem disabled>...</CPaginationItem>}
          {pages.map((page) => (
            <CPaginationItem
              className="cursor-pointer"
              key={page}
              aria-label={`Página ${page}`}
              active={page === currentPage}
              onClick={() => page !== currentPage && onChange(page)}
            >
              {page}
            </CPaginationItem>
          ))}
          {end < totalPages && <CPaginationItem disabled>...</CPaginationItem>}
          <CPaginationItem
            aria-label="Página siguiente"
            disabled={currentPage === totalPages}
            onClick={() => onChange(currentPage + 1)}
          >
            <ChevronRight size={14} />
          </CPaginationItem>
          <CPaginationItem
            aria-label="Última página"
            disabled={currentPage === totalPages}
            onClick={() => onChange(totalPages)}
          >
            <ChevronsRight size={14} />
          </CPaginationItem>
        </CPagination>
      </div>
    </div>
  )
}

const FilterMenuRow = ({ filter, active, onToggle }) => {
  return (
    <div className={`report-filter-row ${active ? 'is-active' : ''}`}>
      <List size={15} className="report-filter-row-icon" />
      <span className="report-filter-row-label">{filter.label}</span>
      {filter.locked && (
        <span className="report-filter-row-lock">
          <Lock size={11} strokeWidth={2.4} />
          Por defecto
        </span>
      )}
      <button
        type="button"
        role="switch"
        aria-checked={active}
        aria-label={`${active ? 'Ocultar' : 'Mostrar'} ${filter.label}`}
        className="report-filter-switch"
        disabled={filter.locked}
        onClick={onToggle}
      >
        <span />
      </button>
    </div>
  )
}

const GROUP_COLOR = 'var(--kanri-info-soft)'

const Show = ({
  reports,
  loading,
  loading_export,
  errors,
  findReport,
  report,
  setReport,
  statusses,
  models,
  generateReport,
  exportReport,
  statusses_process,
  destinations,
  data,
  setData,
  data_fields,
  setDataFields,
  data_levels,
  pagination,
}) => {
  const user_active = useSelector((state) => state.user)
  const [lastPayload, setLastPayload] = useState(null)
  const tableRef = useRef(null)
  useScrollTopOnPageChange(pagination?.current_page, pagination?.current_page, tableRef)

  const [catalogsData, setCatalogsData] = useState({})
  const catalogRequests = useRef({})

  const [selectedReport, setSelectedReport] = useState(null)
  const [selectedFields, setSelectedFields] = useState([])
  const [selectedFilters, setSelectedFilters] = useState({})
  const [openColumnsModal, setOpenColumnsModal] = useState(false)
  const [availableFields, setAvailableFields] = useState({})
  const [visibleFilterKeys, setVisibleFilterKeys] = useState([])
  const [openFilterMenu, setOpenFilterMenu] = useState(false)
  const [filterSearch, setFilterSearch] = useState('')
  const [context, setContext] = useState(null)
  const [contextSelections, setContextSelections] = useState([])
  const [contextLevel, setContextLevel] = useState(0)
  const [openRows, setOpenRows] = useState([])
  const [closingRows, setClosingRows] = useState([])
  const [pageLoading, setPageLoading] = useState(false)

  const filterMenuRef = useRef(null)
  const filterButtonRef = useRef(null)
  const [filterMenuPosition, setFilterMenuPosition] = useState(null)

  const catalogKey = (model, params) =>
    params ? `${model}?${new URLSearchParams(params).toString()}` : model

  const getCatalog = async (key, dependencyValue = null, params = null) => {
    try {
      const modelConfig = Object.values(models).find((value) => value.model === key)

      if (!modelConfig) {
        throw new Error(`No se encontró configuración para el modelo: ${key}`)
      }

      let url = modelConfig.url

      if (dependencyValue !== null && dependencyValue !== undefined) {
        const match = url.match(/\{([^}]+)\}/)

        if (match) {
          const paramName = match[1]

          url = url.replace(`{${paramName}}`, dependencyValue)
        }
      }

      const response = await api.get(url, {
        ...getConfig(),
        ...(params ? { params } : {}),
      })

      return response.data
    } catch (error) {
      throw (
        error.response?.data || {
          message: 'Error desconocido',
        }
      )
    }
  }

  const getSelectedOptions = (item, key) => {
    const selectedValues = selectedFilters[key] || []

    const options = getFilterOptions(item, key)

    if (item.data === 'processes') {
      return options
        .flatMap((group) => group.options)
        .filter((option) => selectedValues.includes(option.value))
    }

    return options.filter((option) => selectedValues.includes(option.value))
  }

  const getCatalogOptions = (item, key) => {
    const config = models[item.data]

    if (!config) return []

    const dependencyConfig = getDependencyConfig(item)

    if (!dependencyConfig) {
      const catalog = catalogsData[catalogKey(config.model, item.params)] || {}

      return Object.values(catalog).map((option) => ({
        value: option.id,
        label:
          item.data === 'collections'
            ? `${option.name}${option.description ? ` - ${option.description}` : ''}`
            : dataGet(config.option, option, option.name),
      }))
    }

    const dependencyValues = selectedFilters[dependencyConfig.parentKey] || []

    if (!dependencyValues.length) {
      return []
    }

    const mergedCatalog = dependencyValues.reduce((acc, dependencyValue) => {
      const cacheKey = `${catalogKey(config.model, item.params)}_${dependencyValue}`

      const catalog = catalogsData[cacheKey] || {}

      return {
        ...acc,
        ...catalog,
      }
    }, {})

    return Object.values(mergedCatalog).map((option) => ({
      value: option.id,
      label:
        item.data === 'collections'
          ? `${option.name}${option.description ? ` - ${option.description}` : ''}`
          : dataGet(config.option, option, option.name),
    }))
  }

  const loadCatalog = async (key, dependencyValues = null, params = null) => {
    const values = Array.isArray(dependencyValues)
      ? dependencyValues
      : dependencyValues !== null && dependencyValues !== undefined
        ? [dependencyValues]
        : [null]

    for (const dependencyValue of values) {
      const baseKey = catalogKey(key, params)
      const cacheKey = dependencyValue !== null ? `${baseKey}_${dependencyValue}` : baseKey

      if (catalogsData[cacheKey] || catalogRequests.current[cacheKey]) continue
      catalogRequests.current[cacheKey] = true

      let res
      try {
        res = await getCatalog(key, dependencyValue, params)
      } catch (error) {
        delete catalogRequests.current[cacheKey]
        throw error
      }

      const modelKey = Object.entries(models).find(([_, value]) => value.model === key)?.[0]

      if (!modelKey) continue

      const data = res.data?.[modelKey]

      const aux = Array.isArray(data)
        ? data.reduce((acc, item) => {
            acc[item.id] = {
              id: item.id,
              ...(!item.person
                ? { name: item.name, description: item.description }
                : { person: item.person }),
            }

            return acc
          }, {})
        : {}

      setCatalogsData((prev) => ({
        ...prev,
        [cacheKey]: {
          ...(prev[cacheKey] || {}),
          ...aux,
        },
      }))
    }
  }

  const getDependencyConfig = (item) => {
    const config = models[item.data]

    if (!config?.param) {
      return null
    }

    const parentFilter = Object.entries(report?.settings?.filters || {}).find(([_, parentItem]) => {
      const parentConfig = models[parentItem.data]

      return parentConfig?.model === config.param
    })

    if (!parentFilter) {
      return null
    }

    return {
      parentKey: parentFilter[0],
      parentConfig: models[parentFilter[1].data],
    }
  }

  const dataGet = (path, data, defaultValue = undefined, separator = ' ') => {
    const getSingleValue = (singlePath) => {
      if (!singlePath) return undefined

      return singlePath
        .replace(/\[(\w+)\]/g, '.$1')
        .replace(/^\./, '')
        .split('.')
        .reduce((acc, key) => {
          if (acc === null || acc === undefined) {
            return undefined
          }

          return acc[key]
        }, data)
    }

    if (Array.isArray(path)) {
      const values = path
        .map((p) => getSingleValue(p))
        .filter((value) => value !== undefined && value !== null && value !== '')
      return values.length ? values.join(separator) : defaultValue
    }

    return getSingleValue(path) ?? defaultValue
  }

  const handleFilterChange = (key, selectedOptions) => {
    const values = selectedOptions ? selectedOptions.map((option) => option.value) : []

    setSelectedFilters((prev) => {
      const next = {
        ...prev,
        [key]: values,
      }

      Object.entries(report?.settings?.filters || {}).forEach(([childKey, childItem]) => {
        const childConfig = models[childItem.data]

        if (!childConfig?.param) return

        const parentConfig = models[report.settings.filters[key]?.data]

        if (childConfig.param === parentConfig?.model) {
          next[childKey] = []
        }
      })

      return next
    })
  }

  const handleDateRangeChange = (key, type, value) => {
    setSelectedFilters((prev) => ({
      ...prev,
      [key]: {
        ...prev[key],
        [type]: value,
      },
    }))
  }

  const handleGenerateReport = async () => {
    try {
      const payload = {
        model: report?.settings?.model ?? null,
        ...(report?.settings?.context
          ? {
              model_type:
                contextSelections?.[currentLevel]?.model_type ??
                contextSelections?.[currentLevel]?.pivot?.model_type ??
                null,

              model_id: contextSelections?.[currentLevel]?.id ?? null,
            }
          : {}),
        fields: [...selectedFields]
          .sort((a, b) => a.order - b.order)
          .map((field) => {
            const display = field.displayValue ?? field.display?.default
            const type = field.display?.type

            const result = {
              data_key: field.data_key,
            }

            if (type === 'relation') {
              if (display === 'code_name') {
                result.display = display
              } else {
                result.data_key = `${field.data_key}.${display}`
              }
            }

            if (type === 'date') {
              result.format = display
            }

            if (type === 'boolean') {
              result.format = display
            }

            if (field.groupKey === 'context') {
              result.label = field.label
              result.key = field.key
            }

            if (field.relations) {
              result.key = field.groupKey
            }

            return result
          }),

        filters: Object.entries(selectedFilters).reduce((acc, [key, values]) => {
          if (Array.isArray(values) && values.length > 0) {
            acc[key] = values
          }

          if (
            values &&
            typeof values === 'object' &&
            !Array.isArray(values) &&
            (values.from || values.to)
          ) {
            acc[key] = {
              from: values.from || null,
              to: values.to || null,
            }
          }

          return acc
        }, {}),
      }

      setOpenRows([])
      setLastPayload(payload)
      await generateReport(selectedReport.value, { ...payload, page: 1 })

      Toast.fire({
        icon: 'success',
        title: 'Reporte generado correctamente',
      })
    } catch (error) {
      if (error?.errors?.['authorization']) {
        Toast.fire({
          icon: 'error',
          title: error?.errors?.['authorization'] || 'No fue posible generar el reporte',
        })
      }
    }
  }

  const handleExportReport = async () => {
    try {
      const payload = {
        model: report?.settings?.model ?? null,
        ...(report?.settings?.context
          ? {
              model_type:
                contextSelections?.[currentLevel]?.model_type ??
                contextSelections?.[currentLevel]?.pivot?.model_type ??
                null,

              model_id: contextSelections?.[currentLevel]?.id ?? null,
            }
          : {}),
        fields: [...selectedFields]
          .sort((a, b) => a.order - b.order)
          .map((field) => {
            const display = field.displayValue ?? field.display?.default
            const type = field.display?.type

            const result = {
              data_key: field.data_key,
            }

            if (type === 'relation') {
              if (display === 'code_name') {
                result.display = display
              } else {
                result.data_key = `${field.data_key}.${display}`
              }
            }

            if (type === 'date') {
              result.format = display
            }

            if (type === 'boolean') {
              result.format = display
            }

            if (field.groupKey === 'context') {
              result.label = field.label
              result.key = field.key
              result.context = true
            }

            if (field.relations) {
              result.key = field.groupKey
            }

            return result
          }),

        filters: Object.entries(selectedFilters).reduce((acc, [key, values]) => {
          if (Array.isArray(values) && values.length > 0) {
            acc[key] = values
          }

          if (
            values &&
            typeof values === 'object' &&
            !Array.isArray(values) &&
            (values.from || values.to)
          ) {
            acc[key] = {
              from: values.from || null,
              to: values.to || null,
            }
          }

          return acc
        }, {}),
      }

      const nameFilters = ['App\\Models\\Collection', 'App\\Models\\Trademark']
      const fileName = [
        String(report.name).replace(/\s*GENERAL$/i, ''),
        ...nameFilters.flatMap((key) => {
          const item = report?.settings?.filters?.[key]
          return item ? getSelectedOptions(item, key).map((option) => option.label) : []
        }),
      ].join(' ')

      await exportReport(selectedReport.value, payload, fileName)

      Toast.fire({
        icon: 'success',
        title: 'Reporte exportado correctamente',
      })
    } catch (error) {
      if (error?.errors?.['authorization']) {
        Toast.fire({
          icon: 'error',
          title: error?.errors?.['authorization'] || 'No fue posible generar el reporte',
        })
      }
    }
  }

  const addFilter = (key) => {
    setVisibleFilterKeys((prev) => {
      if (prev.includes(key)) return prev
      return [...prev, key]
    })
  }

  const filterMenu = useMemo(() => {
    const filters = report?.settings?.filters || {}
    const text = filterSearch.trim().toLocaleLowerCase('es-ES')
    const toOption = (key) => ({
      key,
      label: filters[key].label,
      type: filters[key].type,
      locked: filters[key].show_by_default === true,
    })
    const matches = (option) => !text || option.label.toLocaleLowerCase('es-ES').includes(text)

    return {
      total: Object.keys(filters).length,
      visible: visibleFilterKeys
        .filter((key) => filters[key])
        .map(toOption)
        .filter(matches),
      available: Object.keys(filters)
        .filter((key) => !visibleFilterKeys.includes(key))
        .map(toOption)
        .filter(matches),
    }
  }, [report, visibleFilterKeys, filterSearch])

  const resetFilters = () => {
    const filters = report?.settings?.filters || {}
    const defaults = Object.keys(filters).filter((key) => filters[key].show_by_default)

    setVisibleFilterKeys(defaults)
    setSelectedFilters((prev) =>
      Object.fromEntries(Object.entries(prev).filter(([key]) => defaults.includes(key))),
    )
  }

  const newFieldLabels = useMemo(() => {
    const generatedFields = new Set(data_fields || [])

    return new Set(
      (selectedFields || [])
        .map((field) => field.label)
        .filter((label) => label && !generatedFields.has(label)),
    )
  }, [selectedFields, data_fields])

  const removeFilter = (key) => {
    const filter = report?.settings?.filters?.[key]

    if (filter?.show_by_default) return

    setVisibleFilterKeys((prev) => prev.filter((item) => item !== key))

    setSelectedFilters((prev) => {
      const next = { ...prev }
      delete next[key]
      return next
    })
  }

  const hierarchy = report?.settings?.context?.hierarchy ?? []

  const currentLevel = contextLevel ?? 0

  const getContextOptions = (level) => {
    const hierarchyItem = hierarchy[level]

    if (!hierarchyItem) return []

    if (level === 0) {
      return context?.[hierarchyItem.data] ?? []
    }

    const parent = contextSelections[level - 1]

    return parent?.[hierarchyItem.data] ?? []
  }

  const hasContextTable = (item, level) => {
    const sourceFields = get(item, report?.settings?.context?.source?.fields, [])
    const nextLevel = hierarchy[level + 1]

    return (
      (Array.isArray(sourceFields) && sourceFields.length > 0) ||
      (nextLevel &&
        Array.isArray(item?.[nextLevel.data]) &&
        item[nextLevel.data].some((child) => hasContextTable(child, level + 1)))
    )
  }

  const contextWithoutTable =
    !!report?.settings?.context &&
    !!contextSelections?.[currentLevel] &&
    Object.keys(availableFields?.context?.fields || {}).length === 0

  const getSelectedContext = (level) => {
    return contextSelections[level] ?? null
  }

  const handleContextChange = (level, option) => {
    if (!option) {
      setContextSelections((prev) => prev.slice(0, level))
      setContextLevel(Math.max(level - 1, 0))
      return
    }

    setSelectedFields((prev) => {
      const labelsToRemove = hierarchy?.slice(0, level + 1)?.map((item) => item.label)

      return prev.filter((item) => !labelsToRemove.includes(item.groupLabel))
    })

    setData([])
    setDataFields()

    setContextSelections((prev) => {
      const updated = prev.slice(0, level)
      updated[level] = option.data

      return updated
    })

    setContextLevel(level)
  }

  const goToContextLevel = (level) => {
    setContextLevel(level)
  }

  useEffect(() => {
    if (!report?.settings?.filters) return

    const defaultFilters = Object.entries(report.settings.filters)
      .filter(([_, filter]) => filter.show_by_default)
      .map(([key]) => key)

    setVisibleFilterKeys(defaultFilters)
  }, [report])

  useEffect(() => {
    if (!report || !visibleFilterKeys.length) return

    const loadBaseCatalogs = async () => {
      for (const key of visibleFilterKeys) {
        const filter = report.settings.filters?.[key]

        if (!filter) continue

        const config = models[filter.data]

        if (!config) continue

        if (config.param) continue

        await loadCatalog(config.model, null, filter.params)
      }
    }

    loadBaseCatalogs()
  }, [report, visibleFilterKeys])

  useEffect(() => {
    if (!report || !visibleFilterKeys.length) return

    const loadDependentCatalogs = async () => {
      for (const key of visibleFilterKeys) {
        const filter = report.settings.filters?.[key]

        if (!filter) continue

        const config = models[filter.data]

        if (!config?.param) continue

        const dependency = getDependencyConfig(filter)

        if (!dependency) continue

        const dependencyValues = selectedFilters[dependency.parentKey] || []

        if (!dependencyValues.length) continue

        await loadCatalog(config.model, dependencyValues, filter.params)
      }
    }

    loadDependentCatalogs()
  }, [report, visibleFilterKeys, selectedFilters])

  useEffect(() => {
    if (!report) return

    const resolveFields = async () => {
      try {
        const formatLabel = (value) => {
          if (!value) return ''

          const text = value.toLocaleLowerCase('es-ES')

          return text.charAt(0).toLocaleUpperCase('es-ES') + text.slice(1)
        }

        const configuredFields = report?.settings?.fields || {}

        const resolvedFields = {}

        for (const [groupKey, group] of Object.entries(configuredFields)) {
          if (!group.dynamic) {
            resolvedFields[groupKey] = group
            continue
          }

          if (!group.url) {
            resolvedFields[groupKey] = {
              ...group,
              fields: {},
            }
            continue
          }

          const response = await api.get(group.url, {
            ...getConfig(),
            params: group.params || {},
          })

          const data = response.data?.data?.[groupKey] ?? response.data?.[groupKey] ?? []

          const fields = data.reduce((acc, item) => {
            const label = String(item.settings?.code || item.name).toLocaleUpperCase('es-ES')
            acc[item.id] = {
              label,
              value: item.id,
              dynamic_id: item.id,
              data_key: `${item.id}_${label}`,
              display: group.display,
              relations: group.relations ? true : false,
            }

            return acc
          }, {})

          resolvedFields[groupKey] = {
            ...group,
            fields,
          }
        }

        setAvailableFields(resolvedFields)
        setSelectedFields(
          (report?.settings?.default_fields ?? [])
            .flatMap((path) => {
              const [groupKey, fieldKey] = path.split('.')
              const group = resolvedFields[groupKey]
              const fields = fieldKey
                ? [group?.fields?.[fieldKey]]
                : Object.values(group?.fields ?? {})

              return fields.filter(Boolean).map((field) => ({
                ...field,
                groupKey,
                groupLabel: group.label,
                displayValue: field.display?.default ?? field.display?.styles ?? null,
                relations: field.relations ?? false,
              }))
            })
            .map((field, index) => ({ ...field, order: index + 1 })),
        )
      } catch (error) {
        console.error('Error resolviendo fields:', error)
      }
    }

    resolveFields()
  }, [report])

  useEffect(() => {
    if (!report) return

    const formatLabel = (value) => {
      if (!value) return ''

      const text = value.toLocaleLowerCase('es-ES')

      return text.charAt(0).toLocaleUpperCase('es-ES') + text.slice(1)
    }

    const contextGroup = report?.settings?.fields?.context

    if (!contextGroup) return

    const selectedContext = contextSelections?.[currentLevel]

    if (!selectedContext) {
      setAvailableFields((prev) => ({
        ...prev,
        context: {
          ...contextGroup,
          fields: {},
        },
      }))

      return
    }

    const source = contextGroup?.source

    if (!source?.fields) {
      return
    }

    const sourceFields = get(selectedContext, source.fields, [])

    const contextLabel = hierarchy?.[currentLevel]?.label || 'Contexto'

    let fields = {}

    if (Array.isArray(sourceFields) && sourceFields.length > 0) {
      fields = sourceFields.reduce((acc, item) => {
        acc[item.field] = {
          ...item,
          label: formatLabel(item.label),
          type: 'context',
          key: item.field,
          data_key: source?.values ? `${source.values}.${item.field}` : item.field,
        }

        return acc
      }, {})
    }

    if (Array.isArray(sourceFields) && Array.isArray(sourceFields[0])) {
      fields = {}

      sourceFields.forEach((row) => {
        row.forEach((cell, index) => {
          if (cell.cell !== 'td' || !cell.field) {
            return
          }

          const header = row[index - 1]

          if (header?.cell !== 'th') {
            return
          }

          fields[cell.field] = {
            ...cell,
            label: formatLabel(header.label),
            type: 'context',
            key: cell.field,
            data_key: cell.field,
          }
        })
      })
    }

    setAvailableFields((prev) => ({
      ...prev,
      context: {
        ...contextGroup,
        label: contextLabel,
        fields,
      },
    }))
  }, [report, contextSelections, currentLevel, hierarchy])

  useEffect(() => {
    if (!report?.settings?.context) return

    const loadContext = async () => {
      try {
        const context = report.settings.context

        const response = await api.get(context.url, {
          ...getConfig(),
          params: context.params || {},
        })

        setContext(response.data.data || [])
      } catch (error) {
        console.error('Error cargando context:', error)
      }
    }

    loadContext()
  }, [report])

  useEffect(() => {
    setContextSelections([])
    setContextLevel(0)
    setSelectedFields((prev) => prev.filter((item) => item.groupKey !== 'context'))
    setData()
    setDataFields()

    if (!selectedReport) return
    findReport(selectedReport.value)
  }, [selectedReport])

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (
        openFilterMenu &&
        filterMenuRef.current &&
        !filterMenuRef.current.contains(event.target) &&
        !filterButtonRef.current?.contains(event.target)
      ) {
        setOpenFilterMenu(false)
      }
    }

    document.addEventListener('mousedown', handleClickOutside)

    return () => {
      document.removeEventListener('mousedown', handleClickOutside)
    }
  }, [openFilterMenu])

  useLayoutEffect(() => {
    if (!openFilterMenu) return

    const placeFilterMenu = () => {
      const box = filterButtonRef.current?.getBoundingClientRect()
      if (!box) return

      const below = window.innerHeight - box.bottom - 24
      const above = box.top - 24
      const opensUp = below < 280 && above > below

      setFilterMenuPosition({
        ...(opensUp
          ? { bottom: window.innerHeight - box.top + 8, maxHeight: Math.max(160, above) }
          : { top: box.bottom + 8, maxHeight: Math.max(160, below) }),
        right: Math.max(16, window.innerWidth - box.right),
      })
    }

    placeFilterMenu()
    window.addEventListener('resize', placeFilterMenu)
    window.addEventListener('scroll', placeFilterMenu, true)

    return () => {
      window.removeEventListener('resize', placeFilterMenu)
      window.removeEventListener('scroll', placeFilterMenu, true)
    }
  }, [openFilterMenu])

  if (!reports) {
    return (
      <CCard className="mb-4 p-3 p-md-4 shadow-sm border-0 animate-fade-in">
        <ReportsHeader />
        <div className="px-0 px-md-4">
          <span className="skeleton" style={{ width: '100%', height: 38 }} />
        </div>
      </CCard>
    )
  }

  const activeFilterCount = visibleFilterKeys.filter((key) => {
    const value = selectedFilters[key]

    if (Array.isArray(value)) {
      return value.length > 0
    }

    if (value && typeof value === 'object') {
      return Boolean(value.from || value.to)
    }

    return false
  }).length

  const sortSelectedFirst = (options, key) => {
    const values = selectedFilters[key] || []
    const isSelected = (option) =>
      option.options
        ? option.options.some((child) => values.includes(child.value))
        : values.includes(option.value)

    return [...options.filter(isSelected), ...options.filter((option) => !isSelected(option))]
  }

  const getFilterOptions = (item, key) => {
    if (Array.isArray(item.options)) {
      return item.options
    }

    if (item.data === 'processes') {
      const processes = getCatalogOptions(item, key)

      return processes.map((process) => ({
        label: process.label,
        options: (statusses_process || []).map((status) => ({
          value: `${process.value}_${status.value}`,
          label: status.label,
          process_id: process.value,
          process_name: process.label,
          status: status.value,
        })),
      }))
    }

    if (key === 'status') {
      return statusses || []
    }

    if (key === 'destinations') {
      return destinations || []
    }

    return getCatalogOptions(item, key)
  }

  const changePage = async (page) => {
    try {
      setPageLoading(true)
      await generateReport(selectedReport.value, { ...lastPayload, page })
      setOpenRows([])
    } catch (error) {
      Toast.fire({
        icon: 'error',
        title: error?.errors?.['authorization'] || 'No fue posible cargar la página del reporte',
      })
    } finally {
      setPageLoading(false)
    }
  }

  const measureRows = (parent) => {
    tableRef.current?.querySelectorAll(`tr[data-parent="${parent}"] > td`).forEach((td) => {
      td.firstElementChild?.style.setProperty(
        '--row-height',
        `${td.firstElementChild.offsetHeight}px`,
      )
    })
  }

  const toggleRow = (index) => {
    if (closingRows.includes(index)) return

    if (!openRows.includes(index)) {
      setOpenRows((prev) => [...prev, index])
      return
    }

    setClosingRows((prev) => [...prev, index])
    measureRows(index)
    setTimeout(() => {
      setOpenRows((prev) => prev.filter((item) => item !== index))
      setClosingRows((prev) => prev.filter((item) => item !== index))
    }, 400)
  }

  const buildSheetRows = () => {
    const contextLabels = selectedFields
      .filter((field) => field.groupKey === 'context')
      .map((field) => field.label)
    const sheetLabels = (data_fields ?? []).filter((label) => !contextLabels.includes(label))

    if (
      !report?.settings?.context?.source?.multiple ||
      contextLabels.length === 0 ||
      sheetLabels.length === 0
    ) {
      return null
    }

    const groups = new Map()

    data.forEach((row, index) => {
      const key = JSON.stringify(sheetLabels.map((label) => row[label]?.value ?? null))
      if (!groups.has(key)) groups.set(key, { index, first: row, items: [] })
      groups.get(key).items.push({ row, index })
    })

    return [...groups.values()].flatMap((group) => [
      {
        row: Object.fromEntries(
          data_fields.map((label) => [
            label,
            sheetLabels.includes(label) ? group.first[label] : { value: '-' },
          ]),
        ),
        index: group.index,
        details: group.items,
        color: GROUP_COLOR,
      },
      ...(openRows.includes(group.index)
        ? group.items.map((item) => ({ ...item, parent: group.index }))
        : []),
    ])
  }

  const buildRows = () => {
    if (!data_levels) {
      return buildSheetRows() ?? (data ?? []).map((row, index) => ({ row, index }))
    }

    const rows = []
    let details = []

    data.forEach((row, index) => {
      if (data_levels[index] === 2) {
        details.push({ row, index })
        return
      }

      if (data_levels[index] === 1) {
        rows.push({ row, index, details })
        if (openRows.includes(index)) {
          rows.push(...details.map((detail) => ({ ...detail, parent: index })))
        }
      } else {
        rows.push(...details, { row, index })
      }

      details = []
    })

    return [...rows, ...details]
  }

  const changeReport = async () => {
    const result = await Swal.fire({
      title: 'Cambiar Reporte',
      html: `<div style="font-size:16px;"> <strong>Atención:</strong> al cambiar de reporte, se perderán los filtros y la información actualmente generada. <br /><br /> Si deseas conservar esta información, puedes descargar el reporte en Excel antes de continuar. <br /><br /> <strong>¿Deseas continuar?</strong> </div>`,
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
    setSelectedReport(null)
    setReport(null)
    setSelectedFields([])
    setSelectedFilters({})
    setData()
    setDataFields()
  }

  return (
    <>
      <CCard className="mb-4 p-3 p-md-4 shadow-sm border-0 animate-fade-in">
        <ReportsHeader />
        <div className="animate-fade-in px-0 px-md-4">
          {!selectedReport ? (
            <>
              <div className="mb-3 animate-fade-in">
                <Select
                  noOptionsMessage={noOptions('reportes')}
                  options={
                    Array.isArray(reports)
                      ? reports
                          .filter((report) =>
                            report.permissions?.some((permission) =>
                              userPermissions(user_active)
                                .map((permission) => permission.name)
                                .includes(
                                  typeof permission === 'string' ? permission : permission.name,
                                ),
                            ),
                          )
                          .map((report) => ({
                            label: report.name,
                            value: report.id,
                          }))
                      : []
                  }
                  value={selectedReport}
                  onChange={setSelectedReport}
                  placeholder="Seleccionar reporte..."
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
                <FileChartColumn size={60} strokeWidth={1.5} className="d-none d-md-block" />
                <div className="mt-3 fw-semibold fs-5 font-inter">Ningún reporte seleccionado</div>
              </div>
            </>
          ) : !report ? (
            <ReportPanelSkeleton />
          ) : (
            <div className="animate-fade-in">
              <div className="d-flex flex-column flex-md-row align-items-stretch align-items-md-center justify-content-between gap-3 p-3 p-md-4 rounded-2 bg-white border border-dashed border-1 position-relative overflow-hidden mb-3 border-kanri bg-kanri-gray-50">
                <div className="d-flex align-items-center gap-3">
                  <div
                    className="d-none d-md-flex align-items-center justify-content-center rounded-2 text-white shadow-sm bg-kanri-navy"
                    style={{ width: '50px', height: '50px' }}
                  >
                    <FileCog size={24} />
                  </div>
                  <div>
                    <span
                      className="d-block font-inter fw-bold uppercase tracking-wider text-secondary mb-1"
                      style={{ fontSize: '0.72rem', letterSpacing: '0.05em' }}
                    >
                      Reporte Seleccionado
                    </span>
                    <h4
                      className="font-montserrat fw-bold mb-1 text-dark text-kanri-strong"
                      style={{ fontSize: '1.2rem' }}
                    >
                      {report?.name}
                    </h4>
                    <p
                      className="font-montserrat text-muted mb-0 fs-sm"
                      style={{ fontWeight: '500' }}
                    >
                      {report?.description}
                    </p>
                  </div>
                </div>
                <div className="d-flex flex-column align-items-stretch gap-2 font-inter collection-actions">
                  <CButton
                    className="d-flex justify-content-center align-items-center gap-2 px-3 font-inter button-change-solid"
                    size="sm"
                    onClick={() => {
                      changeReport()
                    }}
                  >
                    <ArrowDownUp size={15} />
                    Cambiar Reporte
                  </CButton>
                  {selectedFields.length > 0 && (
                    <>
                      <CButton
                        className="d-flex justify-content-center align-items-center gap-2 px-3 font-inter button-change-filter"
                        size="sm"
                        onClick={handleGenerateReport}
                        disabled={loading}
                      >
                        <Filter size={14} />
                        <span>{loading && !pageLoading ? 'Filtrando...' : 'Filtrar'}</span>
                      </CButton>
                      <CButton
                        className="d-flex justify-content-center align-items-center gap-2 px-3 font-inter button-save-changes"
                        size="sm"
                        onClick={handleExportReport}
                        disabled={loading_export}
                      >
                        <Download size={14} />
                        <span>{loading_export ? 'Generando Excel...' : 'Descargar Excel'}</span>
                      </CButton>
                    </>
                  )}
                </div>
                <div
                  className="position-absolute top-0 start-0 h-100 bg-kanri-navy"
                  style={{ width: '4px' }}
                />
              </div>

              <div
                className={`bg-kanri-gray-50 p-3 rounded-2 bg-white position-relative  ${
                  errors?.fields ||
                  Object.keys(errors ?? {}).some((errorKey) => errorKey.startsWith('filters'))
                    ? 'report-config-error'
                    : ''
                }`}
                style={{
                  border: `1px solid ${
                    errors?.fields ||
                    Object.keys(errors ?? {}).some((errorKey) => errorKey.startsWith('filters'))
                      ? 'var(--kanri-danger)'
                      : 'var(--kanri-gray-200)'
                  }`,
                }}
              >
                {report?.settings?.context && hierarchy.length > 0 && (
                  <>
                    <div>
                      <div className="report-section-header mb-2">
                        <div className="d-flex align-items-center gap-2">
                          <span className="font-inter fw-semibold text-secondary fs-xs">
                            ORIGEN DE LA INFORMACIÓN
                          </span>

                          {getSelectedContext(currentLevel) && (
                            <CBadge
                              color="primary"
                              shape="rounded-pill"
                              className="px-2 py-1 font-inter"
                            >
                              {hierarchy[currentLevel]?.label}:{' '}
                              {getSelectedContext(currentLevel).name}
                            </CBadge>
                          )}

                          {errors?.fields && (
                            <div className="d-flex align-items-center gap-1 text-danger error-message">
                              <AlertCircle size={14} />
                              <span className="font-inter fw-semibold fs-xs">{errors.fields}</span>
                            </div>
                          )}
                        </div>
                      </div>

                      <div
                        className="d-flex align-items-center flex-wrap"
                        style={{
                          gap: '8px',
                        }}
                      >
                        {Array.from({
                          length: Math.min(currentLevel + 1, hierarchy.length),
                        }).map((_, level) => {
                          const hierarchyItem = hierarchy[level]
                          const options = getContextOptions(level)
                          const selected = getSelectedContext(level)

                          const hasNextLevel = level < hierarchy.length - 1
                          const nextLevel = hierarchy[level + 1]

                          const hasChildren =
                            selected &&
                            nextLevel &&
                            Array.isArray(selected[nextLevel.data]) &&
                            selected[nextLevel.data].length > 0

                          return (
                            <React.Fragment key={hierarchyItem.key}>
                              <div
                                className="col-12 col-md-auto flex-grow-1"
                                style={{ minWidth: '200px' }}
                              >
                                <div
                                  className="font-inter mb-1 fs-2xs fw-semibold text-uppercase"
                                  style={{
                                    color: 'var(--kanri-gray-400)',
                                    letterSpacing: '0.04em',
                                  }}
                                >
                                  {hierarchyItem.label}
                                </div>

                                <Select
                                  noOptionsMessage={noOptions('opciones')}
                                  className="font-inter"
                                  options={options.map((item) => ({
                                    value: item.id,
                                    label:
                                      hierarchyItem.data === 'collections'
                                        ? `${item.name}${item.description ? ` - ${item.description}` : ''}`
                                        : item.name,
                                    data: item,
                                    isDisabled: !hasContextTable(item, level),
                                  }))}
                                  isOptionDisabled={(option) => option.isDisabled}
                                  formatOptionLabel={(option, { context }) =>
                                    option.isDisabled && context === 'menu' ? (
                                      <div>
                                        <div>{option.label}</div>
                                        <div style={{ fontSize: '0.68rem', fontStyle: 'italic' }}>
                                          {/ción$/.test(hierarchyItem.label) ? 'Esta' : 'Este'}{' '}
                                          {hierarchyItem.label.toLowerCase()} no se puede
                                          seleccionar porque no tiene tabla{' '}
                                          {report?.settings?.context?.source?.fields?.includes(
                                            'dinamic',
                                          )
                                            ? 'dinámica'
                                            : 'estática'}
                                        </div>
                                      </div>
                                    ) : (
                                      option.label
                                    )
                                  }
                                  value={
                                    selected
                                      ? {
                                          value: selected.id,
                                          label:
                                            hierarchyItem.data === 'collections'
                                              ? `${selected.name}${selected.description ? ` - ${selected.description}` : ''}`
                                              : selected.name,
                                        }
                                      : null
                                  }
                                  onChange={(option) => handleContextChange(level, option)}
                                  placeholder={`Seleccionar...`}
                                  isSearchable
                                  isClearable
                                  menuPortalTarget={document.body}
                                  menuPosition="fixed"
                                  styles={{
                                    control: (base, state) => ({
                                      ...base,
                                      minHeight: '36px',
                                      height: '36px',
                                      fontSize: '0.78rem',
                                      borderColor:
                                        level === currentLevel && state.hasValue
                                          ? 'var(--kanri-navy-text)'
                                          : 'var(--kanri-gray-200)',
                                      boxShadow: 'none',
                                      borderRadius: '7px',
                                      backgroundColor: 'var(--kanri-surface)',
                                      '&:hover': {
                                        borderColor: 'var(--kanri-blue)',
                                        boxShadow: '0 0 0 0.2rem rgba(13, 110, 253, 0.25)',
                                      },
                                    }),

                                    valueContainer: (base) => ({
                                      ...base,
                                      height: '36px',
                                      padding: '0 9px',
                                    }),

                                    indicatorsContainer: (base) => ({
                                      ...base,
                                      height: '36px',
                                    }),

                                    singleValue: (base) => ({
                                      ...base,
                                      color: 'var(--kanri-gray-700)',
                                      fontWeight: 600,
                                    }),

                                    placeholder: (base) => ({
                                      ...base,
                                      color: 'var(--kanri-gray-400)',
                                      fontWeight: 500,
                                    }),

                                    menuPortal: (base) => ({
                                      ...base,
                                      zIndex: 99999,
                                    }),

                                    menu: (base) => ({
                                      ...base,
                                      zIndex: 99999,
                                      fontSize: '0.78rem',
                                      border: '1px solid var(--kanri-gray-200)',
                                      boxShadow: '0 8px 24px rgba(15, 23, 42, 0.12)',
                                      borderRadius: '7px',
                                      overflow: 'hidden',
                                      fontFamily: 'Inter',
                                    }),

                                    menuList: (base) => ({
                                      ...base,
                                      padding: '4px',
                                    }),

                                    option: (base, state) => ({
                                      ...base,
                                      fontSize: '0.78rem',
                                      borderRadius: '5px',
                                      cursor: state.isDisabled ? 'not-allowed' : 'pointer',
                                      backgroundColor: state.isFocused
                                        ? 'var(--kanri-gray-100)'
                                        : 'var(--kanri-surface)',
                                      color: state.isDisabled
                                        ? 'var(--kanri-gray-400)'
                                        : 'var(--kanri-gray-700)',
                                      '&:hover': state.isDisabled
                                        ? { backgroundColor: 'var(--kanri-gray-100)' }
                                        : undefined,
                                    }),
                                  }}
                                />
                              </div>

                              {/* FLECHA */}
                              {hasNextLevel && hasChildren && (
                                <button
                                  type="button"
                                  className="border-0 d-flex align-items-center justify-content-center flex-shrink-0 rounded-2 bg-kanri-gray-50 text-kanri-navy cursor-pointer"
                                  style={{
                                    width: '28px',
                                    height: '28px',
                                    padding: 0,
                                    marginTop: '19px',
                                    border: '1px solid var(--kanri-gray-200)',
                                    transition: 'all .2s ease',
                                  }}
                                  title={`Seleccionar ${nextLevel.label.toLowerCase()}`}
                                  onClick={() => goToContextLevel(level + 1)}
                                  onMouseEnter={(e) => {
                                    e.currentTarget.style.backgroundColor = 'var(--kanri-info-soft)'
                                    e.currentTarget.style.borderColor = 'var(--kanri-gray-300)'
                                  }}
                                  onMouseLeave={(e) => {
                                    e.currentTarget.style.backgroundColor = 'var(--kanri-gray-50)'
                                    e.currentTarget.style.borderColor = 'var(--kanri-gray-200)'
                                  }}
                                >
                                  <ChevronRight size={15} />
                                </button>
                              )}
                            </React.Fragment>
                          )
                        })}
                      </div>
                    </div>

                    <div
                      className="my-3"
                      style={{
                        borderTop: '1px solid var(--kanri-gray-200)',
                      }}
                    />
                  </>
                )}
                <div>
                  <div className="report-section-header mb-2">
                    <div className="d-flex align-items-center gap-2">
                      <span className="font-inter fw-semibold text-secondary fs-xs">
                        COLUMNAS DEL REPORTE
                      </span>

                      {selectedFields?.length > 0 && (
                        <span
                          className="font-inter fw-semibold px-2 py-1 rounded-pill fs-2xs"
                          style={{
                            backgroundColor: 'var(--kanri-info-soft)',
                            color: 'var(--kanri-blue-dark)',
                          }}
                        >
                          {selectedFields.length}{' '}
                          {selectedFields.length === 1 ? 'columna' : 'columnas'}
                        </span>
                      )}

                      {errors?.fields && (
                        <div className="d-flex align-items-center gap-1 text-danger error-message">
                          <AlertCircle size={14} />
                          <span className="font-inter fw-semibold fs-xs">{errors.fields}</span>
                        </div>
                      )}
                    </div>
                    <AppTooltip
                      content={
                        contextWithoutTable
                          ? `${/ción$/.test(hierarchy[currentLevel]?.label) ? 'Esta' : 'Este'} ${hierarchy[currentLevel]?.label?.toLowerCase()} no tiene columnas para configurar${hierarchy[currentLevel + 1] ? `: elige un ${hierarchy[currentLevel + 1].label.toLowerCase()} que tenga tabla` : ''}`
                          : null
                      }
                    >
                      <CButton
                        size="sm"
                        className="report-config-button d-flex align-items-center gap-2 px-3 py-1"
                        onClick={() => setOpenColumnsModal(true)}
                        disabled={
                          !!report?.settings?.context &&
                          (!contextSelections?.[currentLevel] || contextWithoutTable)
                        }
                      >
                        <Settings2 size={15} />
                        Configurar Columnas
                      </CButton>
                    </AppTooltip>
                  </div>

                  {selectedFields?.length > 0 ? (
                    <div
                      className="rounded-3 border overflow-hidden font-inter"
                      style={{ borderColor: 'var(--kanri-gray-200)' }}
                    >
                      {Object.values(
                        selectedFields.reduce((groups, field) => {
                          const key = field.groupLabel ?? ''
                          groups[key] = groups[key] ?? { label: key, fields: [] }
                          groups[key].fields.push(field)
                          return groups
                        }, {}),
                      ).map((group, index) => (
                        <div
                          key={group.label}
                          className="px-3 py-2"
                          style={{
                            borderTop: index > 0 ? '1px solid var(--kanri-gray-200)' : 'none',
                            backgroundColor: 'var(--kanri-gray-50)',
                          }}
                        >
                          <div className="d-flex align-items-center gap-2 mb-1">
                            <span
                              className="fw-bold font-montserrat"
                              style={{ fontSize: '0.8rem', color: 'var(--kanri-gray-600)' }}
                            >
                              {group.label}
                            </span>
                            <span
                              className="fw-semibold px-2 rounded-pill fs-2xs"
                              style={{
                                backgroundColor: 'var(--kanri-info-soft)',
                                color: 'var(--kanri-blue-dark)',
                              }}
                            >
                              {group.fields.length}
                            </span>
                          </div>
                          <div style={{ fontSize: '0.74rem', lineHeight: 1.6 }}>
                            {group.fields.map((field, fieldIndex) => {
                              const isNew = newFieldLabels.has(field.label) && !!data_fields
                              return (
                                <span
                                  key={field.data_key}
                                  title={
                                    isNew
                                      ? 'Nueva columna. Haz clic en "Filtrar" para actualizar el reporte.'
                                      : ''
                                  }
                                  style={{
                                    color: isNew
                                      ? 'var(--kanri-success-dark)'
                                      : 'var(--kanri-gray-600)',
                                    fontWeight: isNew ? 700 : 400,
                                  }}
                                >
                                  {fieldIndex > 0 && (
                                    <span style={{ color: 'var(--kanri-gray-300)' }}>
                                      {'  ·  '}
                                    </span>
                                  )}
                                  {field.label}
                                </span>
                              )
                            })}
                          </div>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <span className="font-inter text-muted fs-xs">
                      No hay columnas configuradas.
                    </span>
                  )}
                </div>

                <div
                  className="my-3"
                  style={{
                    borderTop: '1px solid var(--kanri-gray-200)',
                  }}
                />

                <div>
                  <div className="report-section-header mb-3">
                    <div className="d-flex align-items-center gap-2">
                      <span className="font-inter fw-semibold text-secondary fs-xs">
                        FILTROS APLICABLES
                      </span>

                      {errors?.filters && (
                        <div className="d-flex align-items-center gap-1 text-danger error-message">
                          <AlertCircle size={14} />
                          <span className="font-inter fw-semibold fs-xs">{errors.filters}</span>
                        </div>
                      )}

                      {activeFilterCount > 0 && (
                        <CBadge
                          color="primary"
                          shape="rounded-pill"
                          className="px-2 py-1 font-inter"
                        >
                          {activeFilterCount} activo(s)
                        </CBadge>
                      )}
                    </div>

                    <div className="position-relative" ref={filterButtonRef}>
                      <CButton
                        size="sm"
                        className="report-config-button d-flex align-items-center gap-2 px-3 py-1"
                        onClick={() => {
                          setFilterSearch('')
                          setOpenFilterMenu((prev) => !prev)
                        }}
                        disabled={!!report?.settings?.context && !contextSelections?.[currentLevel]}
                      >
                        <SlidersHorizontal size={15} />
                        Configurar Filtros
                        <span className="report-filter-count">{visibleFilterKeys.length}</span>
                      </CButton>

                      {openFilterMenu &&
                        filterMenuPosition &&
                        createPortal(
                          <div
                            ref={filterMenuRef}
                            className="report-filter-menu font-inter"
                            style={{
                              position: 'fixed',
                              top: filterMenuPosition.top ?? 'auto',
                              bottom: filterMenuPosition.bottom ?? 'auto',
                              right: filterMenuPosition.right,
                              maxHeight: filterMenuPosition.maxHeight,
                            }}
                          >
                            <div className="report-filter-menu-header">
                              <div className="d-flex align-items-center justify-content-between gap-2">
                                <span className="report-filter-menu-title font-poppins">
                                  FILTROS DEL REPORTE
                                </span>
                                <span className="report-filter-menu-total">
                                  {visibleFilterKeys.length} de {filterMenu.total} en pantalla
                                </span>
                              </div>
                              <div className="report-filter-search">
                                <Search size={15} className="report-filter-search-icon" />
                                <input
                                  type="text"
                                  value={filterSearch}
                                  onChange={(e) => setFilterSearch(e.target.value)}
                                  placeholder="Buscar filtro..."
                                  aria-label="Buscar filtro"
                                />
                              </div>
                            </div>

                            <div className="report-filter-menu-body">
                              {filterMenu.visible.length > 0 && (
                                <>
                                  <div className="report-filter-section">EN PANTALLA</div>
                                  {filterMenu.visible.map((filter) => (
                                    <FilterMenuRow
                                      key={filter.key}
                                      filter={filter}
                                      active
                                      onToggle={() => removeFilter(filter.key)}
                                    />
                                  ))}
                                </>
                              )}
                              {filterMenu.available.length > 0 && (
                                <>
                                  <div className="report-filter-section">DISPONIBLES</div>
                                  {filterMenu.available.map((filter) => (
                                    <FilterMenuRow
                                      key={filter.key}
                                      filter={filter}
                                      active={false}
                                      onToggle={() => addFilter(filter.key)}
                                    />
                                  ))}
                                </>
                              )}
                              {!filterMenu.visible.length && !filterMenu.available.length && (
                                <div className="report-filter-empty">
                                  {filterSearch
                                    ? `No hay filtros que coincidan con «${filterSearch}»`
                                    : 'Este reporte no tiene filtros configurados'}
                                </div>
                              )}
                            </div>
                          </div>,
                          document.body,
                        )}
                    </div>
                  </div>
                  <div className="font-inter">
                    <div className="row g-3 align-items-start">
                      {visibleFilterKeys.map((key) => {
                        const item = report?.settings?.filters?.[key]

                        if (!item) return null

                        const isDefault = item.show_by_default === true
                        const filterError =
                          errors?.[`filters.${key}`] ??
                          errors?.[`filters.${key}.from`] ??
                          errors?.[`filters.${key}.to`]

                        return (
                          <div key={key} className="col-12 col-md-3">
                            <div className="d-flex flex-wrap align-items-center justify-content-between gap-2 mb-1">
                              <CFormLabel
                                className="mb-0 text-kanri-muted fw-semibold"
                                style={{ fontSize: '0.76rem' }}
                              >
                                {item.label}
                              </CFormLabel>

                              {!isDefault && (
                                <button
                                  type="button"
                                  className="border-0 bg-transparent p-0 d-flex align-items-center justify-content-center cursor-pointer"
                                  onClick={() => removeFilter(key)}
                                  title="Quitar filtro"
                                  style={{ color: 'var(--kanri-gray-400)' }}
                                >
                                  <X size={14} />
                                </button>
                              )}
                            </div>

                            {item.type === 'select' && item.data === 'processes' && (
                              <Select
                                noOptionsMessage={noOptions(`opciones de ${item.label}`)}
                                options={sortSelectedFirst(getFilterOptions(item, key), key)}
                                value={getSelectedOptions(item, key)}
                                onChange={(selectedOptions) =>
                                  handleFilterChange(key, selectedOptions)
                                }
                                isDisabled={
                                  !!report?.settings?.context && !contextSelections?.[currentLevel]
                                }
                                placeholder="Seleccione..."
                                isMulti
                                isClearable
                                isSearchable
                                closeMenuOnSelect={false}
                                hideSelectedOptions={false}
                                menuPortalTarget={document.body}
                                menuPosition="fixed"
                                components={{
                                  Option: ({ children, isSelected, innerProps }) => (
                                    <div
                                      {...innerProps}
                                      className="d-flex align-items-center cursor-pointer text-kanri-body fs-sm"
                                      style={{
                                        padding: '9px 12px',
                                        backgroundColor: 'var(--kanri-surface)',
                                      }}
                                      onMouseEnter={(e) => {
                                        e.currentTarget.style.backgroundColor =
                                          'var(--kanri-gray-50)'
                                      }}
                                      onMouseLeave={(e) => {
                                        e.currentTarget.style.backgroundColor =
                                          'var(--kanri-surface)'
                                      }}
                                    >
                                      <div
                                        className="d-flex align-items-center justify-content-center me-2 flex-shrink-0"
                                        style={{
                                          width: '16px',
                                          height: '16px',
                                          border: isSelected
                                            ? '1px solid var(--kanri-navy-text)'
                                            : '1px solid var(--kanri-gray-300)',
                                          borderRadius: '3px',
                                          backgroundColor: isSelected
                                            ? 'var(--kanri-navy)'
                                            : 'var(--kanri-surface)',
                                        }}
                                      >
                                        {isSelected && (
                                          <span
                                            className="fs-xs"
                                            style={{
                                              color: 'white',
                                              lineHeight: 1,
                                              fontWeight: 700,
                                            }}
                                          >
                                            ✓
                                          </span>
                                        )}
                                      </div>

                                      <span>{children}</span>
                                    </div>
                                  ),

                                  MultiValue: ({ data, index, getValue }) => {
                                    const values = getValue()

                                    return (
                                      <span
                                        className="fs-sm text-kanri-body flex-shrink-0"
                                        style={{
                                          display: 'inline-flex',
                                          alignItems: 'center',
                                          marginRight: '4px',
                                          whiteSpace: 'nowrap',
                                          minWidth: 'max-content',
                                        }}
                                      >
                                        <span style={{ fontWeight: 500 }}>{data.process_name}</span>

                                        <span style={{ margin: '0 3px' }}>:</span>

                                        <span>{data.status}</span>

                                        {index < values.length - 1 ? ', ' : ''}
                                      </span>
                                    )
                                  },

                                  MultiValueContainer: ({ children }) => <span>{children}</span>,

                                  MultiValueRemove: () => null,
                                }}
                                styles={{
                                  control: (base, state) => ({
                                    ...base,
                                    minHeight: '38px',
                                    height: '38px',
                                    borderColor: filterError
                                      ? 'var(--kanri-danger)'
                                      : state.hasValue
                                        ? 'var(--kanri-navy-text)'
                                        : 'var(--kanri-gray-200)',
                                    boxShadow: 'none',
                                    borderRadius: '0.375rem',
                                    fontSize: '0.82rem',
                                    '&:hover': {
                                      borderColor: 'var(--kanri-blue)',
                                      boxShadow: '0 0 0 0.2rem rgba(13, 110, 253, 0.25)',
                                    },
                                  }),

                                  valueContainer: (base) => ({
                                    ...base,
                                    minHeight: '38px',
                                    height: '38px',
                                    padding: '0 10px',
                                    overflow: 'hidden',
                                    flexWrap: 'nowrap',
                                    whiteSpace: 'nowrap',
                                  }),

                                  indicatorsContainer: (base) => ({
                                    ...base,
                                    height: '38px',
                                  }),

                                  multiValue: (base) => ({
                                    ...base,
                                    backgroundColor: 'transparent',
                                    borderRadius: 0,
                                    margin: 0,
                                    padding: 0,
                                  }),

                                  multiValueLabel: (base) => ({
                                    ...base,
                                    padding: 0,
                                    color: 'var(--kanri-gray-700)',
                                    whiteSpace: 'nowrap',
                                    overflow: 'hidden',
                                    textOverflow: 'ellipsis',
                                  }),

                                  multiValueRemove: (base) => ({
                                    ...base,
                                    display: 'none',
                                  }),

                                  menuPortal: (base) => ({
                                    ...base,
                                    zIndex: 9999,
                                  }),

                                  menu: (base) => ({
                                    ...base,
                                    zIndex: 9999,
                                    borderRadius: '0.375rem',
                                    overflow: 'hidden',
                                    fontFamily: 'Inter',
                                  }),

                                  menuList: (base) => ({
                                    ...base,
                                    padding: 0,
                                  }),
                                }}
                              />
                            )}

                            {item.type === 'select' && item.data !== 'processes' && (
                              <Select
                                noOptionsMessage={noOptions(`opciones de ${item.label}`)}
                                options={sortSelectedFirst(getFilterOptions(item, key), key)}
                                value={getSelectedOptions(item, key)}
                                onChange={(selectedOptions) =>
                                  handleFilterChange(key, selectedOptions)
                                }
                                isDisabled={
                                  !!report?.settings?.context && !contextSelections?.[currentLevel]
                                }
                                placeholder="Seleccione..."
                                isMulti
                                isClearable
                                isSearchable
                                closeMenuOnSelect={false}
                                hideSelectedOptions={false}
                                menuPortalTarget={document.body}
                                menuPosition="fixed"
                                components={{
                                  Option: ({ children, isSelected, innerProps }) => (
                                    <div
                                      {...innerProps}
                                      className="d-flex align-items-center cursor-pointer text-kanri-body fs-sm"
                                      style={{
                                        padding: '9px 12px',
                                        backgroundColor: 'var(--kanri-surface)',
                                      }}
                                      onMouseEnter={(e) => {
                                        e.currentTarget.style.backgroundColor =
                                          'var(--kanri-gray-50)'
                                      }}
                                      onMouseLeave={(e) => {
                                        e.currentTarget.style.backgroundColor =
                                          'var(--kanri-surface)'
                                      }}
                                    >
                                      <div
                                        className="d-flex align-items-center justify-content-center me-2 flex-shrink-0"
                                        style={{
                                          width: '16px',
                                          height: '16px',
                                          border: isSelected
                                            ? '1px solid var(--kanri-navy-text)'
                                            : '1px solid var(--kanri-gray-300)',
                                          borderRadius: '3px',
                                          backgroundColor: isSelected
                                            ? 'var(--kanri-navy)'
                                            : 'var(--kanri-surface)',
                                        }}
                                      >
                                        {isSelected && (
                                          <span
                                            className="fs-xs"
                                            style={{
                                              color: 'white',
                                              lineHeight: 1,
                                              fontWeight: 700,
                                            }}
                                          >
                                            ✓
                                          </span>
                                        )}
                                      </div>

                                      <span>{children}</span>
                                    </div>
                                  ),

                                  MultiValue: ({ children, index, getValue }) => {
                                    const values = getValue()

                                    return (
                                      <span
                                        className="fs-sm text-kanri-body flex-shrink-0"
                                        style={{
                                          display: 'inline-flex',
                                          alignItems: 'center',
                                          marginRight: '4px',
                                          whiteSpace: 'nowrap',
                                          minWidth: 'max-content',
                                        }}
                                      >
                                        {children}
                                        {index < values.length - 1 ? ', ' : ''}
                                      </span>
                                    )
                                  },

                                  MultiValueContainer: ({ children }) => <span>{children}</span>,

                                  MultiValueRemove: () => null,
                                }}
                                styles={{
                                  control: (base, state) => ({
                                    ...base,
                                    minHeight: '38px',
                                    height: '38px',
                                    borderColor: filterError
                                      ? 'var(--kanri-danger)'
                                      : state.hasValue
                                        ? 'var(--kanri-navy-text)'
                                        : 'var(--kanri-gray-200)',
                                    boxShadow: 'none',
                                    borderRadius: '0.375rem',
                                    fontSize: '0.82rem',
                                    '&:hover': {
                                      borderColor: 'var(--kanri-blue)',
                                      boxShadow: '0 0 0 0.2rem rgba(13, 110, 253, 0.25)',
                                    },
                                  }),

                                  valueContainer: (base) => ({
                                    ...base,
                                    minHeight: '38px',
                                    height: '38px',
                                    padding: '0 10px',
                                    overflow: 'hidden',
                                    flexWrap: 'nowrap',
                                    whiteSpace: 'nowrap',
                                  }),

                                  indicatorsContainer: (base) => ({
                                    ...base,
                                    height: '38px',
                                  }),

                                  multiValue: (base) => ({
                                    ...base,
                                    backgroundColor: 'transparent',
                                    borderRadius: 0,
                                    margin: 0,
                                    padding: 0,
                                  }),

                                  multiValueLabel: (base) => ({
                                    ...base,
                                    padding: 0,
                                    color: 'var(--kanri-gray-700)',
                                    whiteSpace: 'nowrap',
                                    overflow: 'hidden',
                                    textOverflow: 'ellipsis',
                                  }),

                                  multiValueRemove: (base) => ({
                                    ...base,
                                    display: 'none',
                                  }),

                                  menuPortal: (base) => ({
                                    ...base,
                                    zIndex: 9999,
                                  }),

                                  menu: (base) => ({
                                    ...base,
                                    zIndex: 9999,
                                    borderRadius: '0.375rem',
                                    overflow: 'hidden',
                                    fontFamily: 'Inter',
                                  }),

                                  menuList: (base) => ({
                                    ...base,
                                    padding: 0,
                                  }),
                                }}
                              />
                            )}

                            {item.type === 'date_range' && (
                              <DatePicker
                                selectsRange
                                locale="es"
                                startDate={
                                  selectedFilters[key]?.from
                                    ? new Date(`${selectedFilters[key].from}T00:00:00`)
                                    : null
                                }
                                endDate={
                                  selectedFilters[key]?.to
                                    ? new Date(`${selectedFilters[key].to}T00:00:00`)
                                    : null
                                }
                                onChange={(dates) => {
                                  const [start, end] = dates

                                  handleDateRangeChange(
                                    key,
                                    'from',
                                    start ? start.toISOString().split('T')[0] : '',
                                  )

                                  handleDateRangeChange(
                                    key,
                                    'to',
                                    end ? end.toISOString().split('T')[0] : '',
                                  )
                                }}
                                dateFormat="dd/MM/yyyy"
                                placeholderText="Seleccionar rango de fechas"
                                isClearable
                                wrapperClassName="w-100"
                                className="report-date-range"
                                calendarClassName="report-calendar"
                              />
                            )}

                            <CFormFeedback invalid className={filterError ? 'd-block' : 'd-none'}>
                              <div className="d-flex align-items-center gap-1">
                                <BadgeAlert size={13} />
                                <small className="font-inter">{filterError}</small>
                              </div>
                            </CFormFeedback>
                          </div>
                        )
                      })}
                    </div>
                  </div>
                </div>
              </div>
              {loading && !pageLoading ? (
                <ReportTableSkeleton columns={Math.min(Math.max(selectedFields.length, 4), 8)} />
              ) : (
                data && (
                  <div
                    ref={tableRef}
                    className="mt-4 animate-fade-in rounded-3 overflow-hidden"
                    style={{
                      border: '1px solid var(--kanri-gray-200)',
                      backgroundColor: 'var(--kanri-surface)',
                      scrollMarginTop: '90px',
                    }}
                  >
                    <div
                      className="d-flex flex-wrap align-items-center gap-2 font-poppins modal-header-soft"
                      style={{ padding: '14px 18px' }}
                    >
                      <span className="fw-bold fs-base" style={{ color: 'var(--kanri-gray-800)' }}>
                        {report.name}
                      </span>
                      <CBadge
                        shape="rounded-pill"
                        className="px-2 py-1 font-inter fw-semibold fs-xs"
                        style={{
                          backgroundColor: 'var(--kanri-gray-100)',
                          color: 'var(--kanri-gray-600)',
                        }}
                      >
                        {pagination
                          ? `${pagination.total} ${report?.settings?.service ? (pagination.total === 1 ? 'referencia' : 'referencias') : pagination.total === 1 ? 'registro' : 'registros'}`
                          : `${data.length} ${data.length === 1 ? 'registro' : 'registros'}`}
                      </CBadge>
                    </div>
                    <div className="p-0">
                      {!data || data.length === 0 ? (
                        <div className="d-flex flex-column align-items-center justify-content-center p-5 text-center">
                          <div
                            className="d-flex align-items-center justify-content-center rounded-circle mb-3"
                            style={{
                              width: '56px',
                              height: '56px',
                              backgroundColor: 'var(--kanri-gray-100)',
                              color: 'var(--kanri-gray-400)',
                            }}
                          >
                            <FileSpreadsheet size={28} />
                          </div>
                          <span
                            className="font-montserrat fw-semibold text-dark"
                            style={{ fontSize: '0.95rem' }}
                          >
                            No hay datos para mostrar
                          </span>
                          <p
                            className="font-inter text-muted mb-0 mt-1 fs-xs"
                            style={{ maxWidth: '360px' }}
                          >
                            {selectedFields.length > 0
                              ? 'Ajusta los filtros o columnas y haz clic en "Filtrar" para generar la información.'
                              : 'Elige las columnas del reporte para poder filtrar y generar la información.'}
                          </p>
                        </div>
                      ) : (
                        <div
                          key={pagination?.current_page ?? 1}
                          className="table-responsive"
                          style={{ maxHeight: '560px' }}
                        >
                          <table
                            className="table align-middle mb-0"
                            style={{
                              tableLayout: 'auto',
                              width: 'max-content',
                              minWidth: '100%',
                              borderCollapse: 'separate',
                              borderSpacing: 0,
                            }}
                          >
                            <thead className="table-sticky-head">
                              <tr className="font-poppins">
                                {data_fields.map((field, index) => (
                                  <th
                                    key={index}
                                    className="text-center align-middle"
                                    style={{
                                      ...thStyle,
                                      width: 'auto',
                                      minWidth: '60px',
                                      maxWidth: '160px',
                                      padding: '12px 10px',
                                    }}
                                  >
                                    {field}
                                  </th>
                                ))}
                              </tr>
                            </thead>
                            <tbody>
                              {buildRows().map(
                                ({ row, index, details, color, parent }, rowIndex) => (
                                  <tr
                                    key={`${pagination?.current_page ?? 1}-${index}`}
                                    className={
                                      closingRows.includes(parent)
                                        ? 'list-row-collapse'
                                        : 'list-row-fade'
                                    }
                                    data-parent={parent}
                                    style={{
                                      animationDelay: closingRows.includes(parent)
                                        ? '0ms'
                                        : `${Math.min(rowIndex, 15) * 25}ms`,
                                    }}
                                  >
                                    {data_fields.map((field, fieldIndex) => {
                                      const cell = row[field] ?? {}
                                      const value = cell.value ?? '-'
                                      const styles = cell.style ?? {}

                                      const selectedField = selectedFields.find(
                                        (item) => item.label === field,
                                      )

                                      const isProcess =
                                        selectedField?.groupLabel === 'Procesos' ||
                                        selectedField?.label === 'Estado'

                                      return (
                                        <td
                                          key={field.data_key}
                                          className="table-cell"
                                          style={{
                                            backgroundColor: styles.background ?? color,
                                            color: styles.color,
                                            borderLeft: styles.borderLeft,
                                          }}
                                        >
                                          <div className="d-flex align-items-center justify-content-center gap-2 h-100">
                                            {fieldIndex === 0 && details?.length > 0 && (
                                              <button
                                                type="button"
                                                className="border-0 d-flex align-items-center justify-content-center rounded-circle size-24 flex-shrink-0 cursor-pointer"
                                                style={{
                                                  backgroundColor: 'var(--kanri-surface)',
                                                  border: '1px solid var(--kanri-gray-200)',
                                                  color: 'var(--kanri-navy-text)',
                                                }}
                                                title={
                                                  openRows.includes(index)
                                                    ? 'Ocultar detalle'
                                                    : 'Ver detalle'
                                                }
                                                onClick={() => toggleRow(index)}
                                              >
                                                {openRows.includes(index) ? (
                                                  <Minus size={12} strokeWidth={2.5} />
                                                ) : (
                                                  <Plus size={12} strokeWidth={2.5} />
                                                )}
                                              </button>
                                            )}
                                            <span
                                              className={`font-inter text-center ${styles.color ? 'fs-sm' : 'table-input'}`}
                                            >
                                              {isProcess && typeof value === 'string'
                                                ? value.toUpperCase()
                                                : value}
                                            </span>
                                          </div>
                                        </td>
                                      )
                                    })}
                                  </tr>
                                ),
                              )}
                            </tbody>
                          </table>
                        </div>
                      )}
                    </div>
                  </div>
                )
              )}
              {data && pagination?.total_pages > 1 && (
                <div className="mt-3">
                  <ReportPagination
                    pagination={pagination}
                    onChange={(page) => !loading && changePage(page)}
                    loading={pageLoading}
                    unit={report?.settings?.service ? 'referencias' : 'registros'}
                  />
                </div>
              )}
            </div>
          )}
        </div>
      </CCard>
      {report && openColumnsModal && (
        <ReportColumnsModal
          visible={openColumnsModal}
          onClose={() => setOpenColumnsModal(false)}
          availableFields={availableFields}
          selectedFields={selectedFields}
          onSave={(fields) => {
            const sheetLabels = fields
              .filter((field) => field.groupKey !== 'context')
              .map((field) => String(field.label).toLowerCase())
            const contextName = contextSelections?.[currentLevel]?.name

            setSelectedFields(
              fields.map((field) =>
                field.groupKey === 'context' &&
                contextName &&
                sheetLabels.includes(String(field.label).toLowerCase())
                  ? { ...field, label: `${field.label} (${contextName})` }
                  : field,
              ),
            )
            setOpenColumnsModal(false)
          }}
        />
      )}
    </>
  )
}

export default Show
