import { useState, useMemo } from 'react'
import {
  CCard,
  CTable,
  CFormInput,
  CPagination,
  CPaginationItem,
  CFormSelect,
  CRow,
  CCol,
  CTooltip,
  CButton,
} from '@coreui/react'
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
  FileText,
  Settings2,
  Save,
  Plus,
} from 'lucide-react'
import no_data from '../../../assets/images/no-data.png'
import Swal from 'sweetalert2'
import { Toast } from '@/components/Toast'
import { useSelector } from 'react-redux'
import RuleMastersConfigModal from '@/components/RuleMastersConfigModal'
import LoadingForm from '@/components/LoadingForm'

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
      <small className="fw-bold" style={{ color: level.color, fontSize: '0.68rem' }}>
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
  const [searchInput, setSearchInput] = useState('')
  const [modalSettings, setModalSettings] = useState(false)
  const [configItems, setConfigItems] = useState([])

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
      fetchRules(currentParams)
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

  const handleConfirmDelete = (rule) => {
    Swal.fire({
      title:
        '<span class="font-montserrat fw-bold" style="color: #1f2937;">Desactivar Regla</span>',
      html: `
        <div class="font-inter" style="font-size: 15px; color: #4b5563; line-height: 1.6;">
          Estás a punto de desactivar la regla <strong>${rule.name}</strong>.<br/>
          <div className="mt-2" style="font-weight: 600; color: #111827;">¿Deseas continuar?</div>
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
            title: 'Regla desactivada con exito',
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

  const handleConfirmRestore = (rule) => {
    Swal.fire({
      title: '<span class="font-montserrat fw-bold" style="color: #1f2937;">Activar Regla</span>',
      html: `
        <div class="font-inter" style="font-size: 15px; color: #4b5563; line-height: 1.6;">
          Estás a punto de activar la regla <strong>${rule.name}</strong>.<br/>
          <div className="mt-2" style="font-weight: 600; color: #111827;">¿Deseas continuar?</div>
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
          fetchRules(params)
          Toast.fire({
            icon: 'success',
            title: 'Regla activada con exito',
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
        Toast.fire({ icon: 'error', title: 'Acción cancelada' })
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
      name: rule?.name || '-',
      ...dynamicFields,
      especificidad: <SpecificityMeter fields={productFields} rule={rule} />,
      people: rule.settings?.people || 0,
      time: `${rule.settings?.time} ${rule.settings?.time_unit}`,
      acciones: (
        <div className="d-flex gap-2 justify-content-center">
          <CTooltip content="Editar" placement="top">
            <button
              className="action-btn edit-btn"
              disabled={
                !!rule.deleted_at ||
                !user_active?.permissions.some((p) => p.name === 'rules.update') ||
                !user_active?.permissions.some((p) => p.name === 'rules.find')
              }
              onClick={() =>
                onChangeView({ name: 'edit', title: 'Editar Regla', rule: rule })
              }
            >
              <Pencil size={18} strokeWidth={1.5} />
            </button>
          </CTooltip>
          {rule.deleted_at === null ? (
            <CTooltip content="Desactivar" placement="top">
              <button
                className="action-btn delete-btn"
                disabled={
                  !user_active?.permissions.some((p) => p.name === 'rules.delete')
                }
                onClick={() => handleConfirmDelete(rule)}
              >
                <Trash2 size={18} strokeWidth={1.5} />
              </button>
            </CTooltip>
          ) : (
            <CTooltip content="Activar" placement="top">
              <button
                className="action-btn restore-btn"
                disabled={
                  !user_active?.permissions.some((p) => p.name === 'rules.restore')
                }
                onClick={() => handleConfirmRestore(rule)}
              >
                <RotateCcw size={18} strokeWidth={1.5} />
              </button>
            </CTooltip>
          )}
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
      key: 'people',
      style: { width: '120px', maxWidth: '120px', minWidth: '120px' },
      label: <div className="sortable-header text-center">N° Personas</div>,
    },
    {
      key: 'time',
      style: { width: '100px', maxWidth: '100px', minWidth: '100px' },
      label: <div className="sortable-header text-center">Tiempo</div>,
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

  if (!item || !models || !productFields) {
    return (
      <LoadingForm
        title="Cargando Reglas"
        subtitle="Un momento mientras se carga la información..."
        height="400px"
      />
    )
  }

  return (
    <>
      <CCard className="mb-4 p-4 shadow-sm border-0 animate-fade-in">
        <div className="d-flex align-items-center mb-3">
          <IoMdArrowDropright style={{ color: '#C21111' }} size={35} />
          <span className="fw-bold fs-5 font-montserrat">Reglas de Estandar</span>
        </div>
        <div className="d-flex justify-content-between align-items-center mb-4">
          <div className="d-flex gap-2 w-50 ms-4">
            <CFormInput
              className="custom-input font-inter"
              placeholder="Buscar regla..."
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
            />
          </div>
          <div className="d-flex align-items-center gap-2 me-2">
            <CButton
              variant="outline"
              className="font-poppins btn-item-settings"
              disabled={!user_active?.permissions.some((p) => p.name === 'rules.setting')}
              onClick={() => setModalSettings(true)}
            >
              <Settings2 size={18} />
              Configurar
            </CButton>

            <CButton
              variant="outline"
              className="me-2 font-poppins btn-primary-dark"
              disabled={!user_active?.permissions.some((p) => p.name === 'rules.store')}
              onClick={() => onChangeView({ name: 'create', title: 'Crear Regla' })}
            >
              <CirclePlus /> Agregar Regla
            </CButton>
          </div>
        </div>

        <CTable hover responsive align="middle" className="text-center font-inter">
          <thead>
            <tr>
              {columns.map((col) => (
                <th
                  key={col.key}
                  style={col.style ?? { width: '160px', maxWidth: '160px', minWidth: '160px' }}
                >
                  {col.label}
                </th>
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
                  <img src={no_data} className="img-fluid" style={{ maxHeight: '120px' }} />
                  <br />
                  No hay datos para mostrar
                </td>
              </tr>
            )}
          </tbody>
        </CTable>

        <CRow className="align-items-center">
          <CCol xs={12} md={4}>
            <div className="d-flex align-items-center gap-2 text-muted small font-poppins">
              Ver
              <CFormSelect
                size="sm"
                style={{ width: '70px' }}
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

          <CCol xs={12} md={8} className="d-flex justify-content-md-end mt-2 mt-md-0 font-poppins">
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
                  key={p}
                  active={p === currentPage}
                  onClick={() => setParams((prev) => ({ ...prev, page: p }))}
                  style={{ cursor: 'pointer' }}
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
