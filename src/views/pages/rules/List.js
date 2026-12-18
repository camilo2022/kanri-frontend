import { useState, useMemo, useRef } from 'react'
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
import CellError from '@/components/CellError'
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
  Settings2,
  Search,
} from 'lucide-react'
import no_data from '../../../assets/images/no-data.png'
import Swal from 'sweetalert2'
import { Toast } from '@/components/Toast'
import { useSelector } from 'react-redux'
import { thStyle } from '@/components/StyleManagementCollection'
import RuleMastersConfigModal from '@/components/RuleMastersConfigModal'
import PageSkeleton from '@/components/PageSkeleton'
import { capacitiesFromSettings } from '@/components/RuleCapacitiesField'
import DataLoader from '@/components/DataLoader'
import useScrollTopOnPageChange from '@/hooks/useScrollTopOnPageChange'
import { hasPermission } from '@/utils/permissions'
import { plural } from '@/utils/plural'

const SpecificityMeter = ({ fields, rule }) => {
  const total_points = fields.reduce((acc, f) => acc + (f.weight || 1), 0)
  const filled = fields.map((f) => !!(rule.relations?.[f.key] ?? rule[f.key]))
  const current_points = fields.reduce((acc, f, i) => (filled[i] ? acc + (f.weight || 1) : acc), 0)
  const percentage = total_points > 0 ? Math.round((current_points / total_points) * 100) : 0

  const level =
    percentage === 0
      ? { label: 'General', color: '#94A3B8' }
      : percentage < 50
        ? { label: 'Baja', color: '#F59E0B' }
        : percentage < 100
          ? { label: 'Media', color: '#0934a8' }
          : { label: 'Total', color: '#16A34A' }

  return (
    <div className="d-inline-flex flex-column align-items-center gap-1" style={{ cursor: 'help' }}>
      <div className="d-flex gap-1">
        {fields.map((f, i) => (
          <span
            key={f.key}
            className={`specificity-cell ${filled[i] ? 'is-filled' : ''}`}
            style={{ '--cell-color': level.color, animationDelay: `${i * 90}ms` }}
          />
        ))}
      </div>
      <small className="fw-bold fs-2xs" style={{ color: level.color }}>
        {percentage}% · {level.label}
      </small>
    </div>
  )
}

export const List = ({
  data,
  loading,
  fetchRules,
  onChangeView,
  destroy,
  restore,
  models,
  item,
  setting,
}) => {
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
  const [modalSettings, setModalSettings] = useState(false)
  const [configItems, setConfigItems] = useState([])
  const [restoreErrors, setRestoreErrors] = useState({})

  useEffect(() => {
    if (!data?.item?.settings?.weights) return

    const restored = Object.entries(data?.item?.settings?.weights)
      .sort(([, a], [, b]) => (a || Infinity) - (b || Infinity))
      .map(([id, weight]) => ({ id, weight }))

    setConfigItems(restored)
  }, [data?.item])

  useEffect(() => {
    const handler = setTimeout(() => {
      const currentParams = { ...params, search: searchInput }
      const request = ++searchRequest.current
      Promise.resolve(fetchRules(currentParams)).finally(() => {
        if (request !== searchRequest.current) return
        setSearched(currentParams.search)
      })
    }, 500)
    return () => clearTimeout(handler)
  }, [params.page, params.per_page, params.column, params.dir, params.search])

  const handleConfirmDelete = (rule) => {
    Swal.fire({
      title: '<span class="font-montserrat fw-bold swal-title-text">Desactivar Regla</span>',
      html: `
        <div class="font-inter swal-body-text">
          Estás a punto de desactivar la regla <strong>${rule.name}</strong>.<br/>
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
          await destroy(rule.id)
          fetchRules(params)
          Toast.fire({
            icon: 'success',
            title: 'Regla desactivada con éxito',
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

  const handleConfirmRestore = (rule) => {
    Swal.fire({
      title: '<span class="font-montserrat fw-bold swal-title-text">Activar Regla</span>',
      html: `
        <div class="font-inter swal-body-text">
          Estás a punto de activar la regla <strong>${rule.name}</strong>.<br/>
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
          await restore(rule.id)
          setRestoreErrors((current) => ({ ...current, [rule.id]: undefined }))
          fetchRules(params)
          Toast.fire({
            icon: 'success',
            title: 'Regla activada con éxito',
          })
        } catch (error) {
          setRestoreErrors((current) => ({
            ...current,
            [rule.id]: Object.values(error?.errors ?? {}).flat().length
              ? Object.values(error.errors).flat()
              : [error?.message ?? 'No se pudo activar la regla'],
          }))
        }
      } else {
        Toast.fire({
          icon: 'info',
          title: 'Acción cancelada',
        })
      }
    })
  }

  const handleConfirmSaveSetting = (configuration) => {
    const weights = Object.fromEntries(configuration.map((m) => [m.id, m.weight]))

    Swal.fire({
      title: 'Guardar Configuración',
      html: `<div style="font-size:14px">
             Se guardará la configuración del item.<br/>
             <strong>¿Deseas continuar?</strong>
           </div>`,
      icon: 'question',
      showCancelButton: true,
      confirmButtonColor: '#3085d6',
      cancelButtonColor: '#d33',
      confirmButtonText: 'Si, guardar',
      cancelButtonText: 'Cancelar',
    }).then(async (result) => {
      if (!result.isConfirmed) {
        Toast.fire({ icon: 'info', title: 'Acción cancelada' })
        return
      }
      try {
        const response = await setting(item.id, { settings: { weights } })
        setConfigItems(configuration)
        setModalSettings(false)
        Toast.fire({ icon: 'success', title: response.message })
      } catch (error) {
        Toast.fire({
          icon: 'error',
          title: error?.response?.data?.message ?? 'No se pudo guardar la configuración',
        })
      }
    })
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

  const productFields = useMemo(() => {
    return Object.entries(item?.settings?.weights || {})
      .filter(([key]) => models?.[key])
      .sort(([, a], [, b]) => a - b)
      .map(([key]) => ({ key, weight: item?.settings?.weights?.[key] ?? 1, ...models[key] }))
  }, [item?.settings?.weights, models])

  const scope_fields = useMemo(
    () =>
      (item?.settings?.scope ?? [])
        .filter((s) => models?.[s.key])
        .map((s) => ({ ...models[s.key], ...s })),
    [item?.settings?.scope, models],
  )

  const table_fields = useMemo(
    () => [...scope_fields, ...productFields],
    [scope_fields, productFields],
  )

  const formattedData = data?.rules?.map((rule) => {
    const dynamicFields =
      table_fields?.reduce((acc, item) => {
        const value = dataGet(item.option, rule[item.key], '')

        acc[item.label] = value || '-'

        return acc
      }, {}) ?? {}

    return {
      id: rule.id,
      name: rule?.name || '-',
      ...dynamicFields,
      especificidad: <SpecificityMeter fields={productFields} rule={rule} />,
      capacities: (
        <div className="d-flex flex-wrap justify-content-center gap-1">
          {capacitiesFromSettings(rule.settings).map((capacity) => (
            <span
              key={capacity.people}
              className="fs-xs border rounded-2 px-2 py-1 font-inter text-nowrap"
            >
              <span className="fw-semibold text-kanri-strong">{capacity.people} P</span>
              <span className="text-kanri-muted">
                {' '}
                · {capacity.time} {capacity.time_unit}
              </span>
            </span>
          ))}
        </div>
      ),
      acciones: (
        <div className="d-flex gap-2 justify-content-center">
          <AuditTimelineButton
            permission="rules.audit"
            disabled={!rule.has_audits}
            onClick={() =>
              onChangeView({ name: 'timeline', title: 'Historial de cambios', rule: rule })
            }
          />
          <ActionSlot show={!rule.deleted_at}>
            <AppTooltip content="Editar" placement="top">
              <button
                className="action-btn edit-btn"
                disabled={
                  !hasPermission(user_active, 'rules.update') ||
                  !hasPermission(user_active, 'rules.find')
                }
                onClick={() => onChangeView({ name: 'edit', title: 'Editar Regla', rule: rule })}
              >
                <Pencil size={18} strokeWidth={1.5} />
              </button>
            </AppTooltip>
          </ActionSlot>
          <ActionSlot show={rule.deleted_at === null}>
            <AppTooltip content="Desactivar" placement="top">
              <button
                className="action-btn delete-btn"
                disabled={!hasPermission(user_active, 'rules.delete')}
                onClick={() => handleConfirmDelete(rule)}
              >
                <Trash2 size={18} strokeWidth={1.5} />
              </button>
            </AppTooltip>
          </ActionSlot>
          <ActionSlot show={rule.deleted_at !== null}>
            <div className="d-inline-flex align-items-center gap-1">
              <AppTooltip content="Activar" placement="top">
                <button
                  className={`action-btn restore-btn ${restoreErrors[rule.id] ? 'text-danger border-danger' : ''}`}
                  disabled={!hasPermission(user_active, 'rules.restore')}
                  onClick={() => handleConfirmRestore(rule)}
                >
                  <RotateCcw size={18} strokeWidth={1.5} />
                </button>
              </AppTooltip>
              <CellError inline title="No se puede activar" messages={restoreErrors[rule.id]} />
            </div>
          </ActionSlot>
        </div>
      ),
    }
  })

  const dynamicColumns =
    table_fields?.map((item) => ({
      key: item.label,
      label: <div className="sortable-header text-center">{item.label}</div>,
    })) ?? []

  const columns = [
    {
      key: 'name',
      style: { width: '550px', maxWidth: '550px', minWidth: '550px' },
      label: <div className="sortable-header text-center">Nombre</div>,
    },
    ...dynamicColumns,
    {
      key: 'especificidad',
      style: { width: '140px', maxWidth: '140px', minWidth: '140px' },
      label: <div className="sortable-header text-center">Especificidad</div>,
    },
    {
      key: 'capacities',
      style: { width: '220px', minWidth: '220px' },
      label: <div className="sortable-header text-center">Capacidades</div>,
    },
    {
      key: 'acciones',
      label: <div className="sortable-header text-center">Acciones</div>,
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

  if (!item || !models || !productFields) {
    return <PageSkeleton />
  }

  return (
    <>
      <CCard className="mb-4 p-3 p-md-4 shadow-sm border-0 animate-fade-in">
        <div className="list-header mb-3">
          <div className="d-flex align-items-center">
            <IoMdArrowDropright className="text-kanri-red" size={35} />
            <span className="fw-bold fs-5 font-montserrat">Reglas de Estándar</span>
          </div>
          <div className="list-header-controls">
            <CButton
              variant="outline"
              className="font-poppins btn-item-settings list-header-action"
              disabled={!hasPermission(user_active, 'rules.setting')}
              onClick={() => setModalSettings(true)}
            >
              <Settings2 size={18} />
              Configurar
            </CButton>

            <CButton
              variant="outline"
              className="me-md-2 font-poppins btn-primary-dark list-header-action"
              disabled={!hasPermission(user_active, 'rules.store')}
              onClick={() => onChangeView({ name: 'create', title: 'Crear Regla' })}
            >
              <CirclePlus /> Agregar Regla
            </CButton>
          </div>
        </div>
        <div className="list-summary">
          <div className="list-header-search">
            <Search size={15} className="list-header-search-icon" />
            <CFormInput
              className="font-inter"
              placeholder="Buscar regla..."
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
          <small className="text-muted font-inter">
            {data?.meta?.pagination?.total
              ? `Mostrando ${(currentPage - 1) * Number(params.per_page) + 1}–${Math.min(
                  currentPage * Number(params.per_page),
                  data.meta.pagination.total,
                )} de ${data.meta.pagination.total} ${plural(data.meta.pagination.total, 'regla', 'reglas')}`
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
                      style={{
                        ...thStyle,
                        ...(col.style ?? { width: '160px', maxWidth: '160px', minWidth: '160px' }),
                      }}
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
      </CCard>

      {modalSettings && (
        <RuleMastersConfigModal
          visible={modalSettings}
          models={models}
          initialConfig={configItems}
          onClose={() => setModalSettings(false)}
          onSave={handleConfirmSaveSetting}
        />
      )}
    </>
  )
}

export default List
