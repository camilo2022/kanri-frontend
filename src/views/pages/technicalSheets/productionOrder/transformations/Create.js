import { useState } from 'react'
import { CCard, CButton, CPopover, CSpinner } from '@coreui/react'
import Select from 'react-select'
import { getSelectStyles, thStyle } from '@/components/StyleManagementCollection'
import { IoMdArrowDropright } from 'react-icons/io'
import { useEffect } from 'react'
import { ArrowLeftCircle, Save, BadgeAlert } from 'lucide-react'
import LoadingForm from '@/components/LoadingForm'
import { useRef } from 'react'
import InformationTransformation from '@/components/InformationTransformation'
import TechnicalSheetDetail from '@/components/TechnicalSheetDetail'
import Swal from 'sweetalert2'
import { Toast } from '@/components/Toast'
import TransformationReassignmentCurve from '../../../../../components/TransformationReassignmentCurve'
import { useSelector } from 'react-redux'
import noOptions from '@/utils/noOptions'
import { customFilterOption } from '@/utils/filterOption'

export const Create = ({
  fetchCatalog,
  technical_sheet,
  production_order,
  create,
  fetchCollections,
  collections,
  fetchSubgroups,
  subgroups,
  fetchGarmentTypes,
  garment_types,
  fetchWashTones,
  wash_tones,
  fetchColors,
  colors,
  fetchBackTypes,
  back_types,
  fetchBootTypes,
  boot_types,
  fetchYokeTypes,
  yoke_types,
  fetchWaistbandTypes,
  waistband_types,
  fetchEmployees,
  employees,
  processes,
  supply_types,
  supplies,
  onChangeView,
  errors,
  models,
  statusCollection,
  statusTechnical,
  trademarks,
  categories,
  fetchCategories,
  subcategories,
  fetchSubcategories,
  products,
  fetchProducts,
}) => {
  const saving = useSelector((state) => state.saving)
  const [editingField, setEditingField] = useState(null)
  const inputRefs = useRef({})
  const [formData, setFormData] = useState({})
  const [details, setDetails] = useState({})
  const [tecSupplies, setTecSupplies] = useState({})
  const [validated, setValidated] = useState(false)
  const [catalogsData, setCatalogsData] = useState({})
  const [catalogsReady, setCatalogsReady] = useState(false)
  const [dependentFields, setDependentFields] = useState({})
  const [dinamicValues, setDinamicValues] = useState({})
  const loadedSheet = useRef(null)
  const [staticValues, setStaticValues] = useState({})
  const [openPopoverSupply, setOpenPopoverSupply] = useState({
    id: null,
  })
  const [editingSupplies, setEditingSupplies] = useState(null)
  const [dataNew, setDataNew] = useState(null)
  const [data, setData] = useState([])
  const [hasReassignment, setHasReassignment] = useState(false)
  const [productStara, setProductStara] = useState(null)
  const [formDataStara, setFormDataStara] = useState({})

  useEffect(() => {
    if (!processes || !technical_sheet?.technical_sheet_details) return

    const aux_details = {}
    const detailsMap = technical_sheet?.technical_sheet_details || {}

    Object.values(processes).forEach((process) => {
      const processDetail = detailsMap[process.id]

      if (!processDetail) {
        aux_details[process.id] = {
          model_id: process.id,
          model_type: 'App\\Models\\Process',
          technical_sheet_id: technical_sheet?.id,
          settings: {
            dinamic: {
              ...process?.settings?.schema?.dinamic,
              insert_values: false,
              values: [],
            },
            static: {
              ...process?.settings?.schema?.static,
              insert_values: false,
              values: {},
            },
          },
          status: 'Pendiente',
        }
      } else {
        aux_details[process.id] = {
          ...processDetail,
          settings: {
            dinamic: {
              ...processDetail?.settings?.dinamic,
              insert_values:
                !processDetail?.settings?.dinamic?.body?.length &&
                !processDetail?.settings?.dinamic?.header?.trim()
                  ? false
                  : (processDetail?.settings?.dinamic?.insert_values ?? false),
            },
            static: {
              ...processDetail?.settings?.static,
              insert_values:
                !processDetail?.settings?.static?.body?.length &&
                !processDetail?.settings?.static?.header?.length
                  ? false
                  : (processDetail?.settings?.static?.insert_values ?? false),
            },
          },
        }
      }
      Object.values(process?.subprocesses || {}).forEach((subprocess) => {
        const subDetail = detailsMap[subprocess.id]

        if (!subDetail) return

        aux_details[subprocess.id] = {
          ...subDetail,
          settings: {
            dinamic: {
              ...subDetail?.settings?.dinamic,
              insert_values:
                !subDetail?.settings?.dinamic?.body?.length &&
                !subDetail?.settings?.dinamic?.header?.trim()
                  ? false
                  : (subDetail?.settings?.dinamic?.insert_values ?? false),
            },
            static: {
              ...subDetail?.settings?.static,
              insert_values:
                !subDetail?.settings?.static?.body?.length &&
                !subDetail?.settings?.static?.header?.length
                  ? false
                  : (subDetail?.settings?.static?.insert_values ?? false),
            },
          },
        }

        Object.values(subprocess?.operations || {}).forEach((operation) => {
          const opDetail = detailsMap[operation.id]

          if (!opDetail) return

          aux_details[operation.id] = {
            ...opDetail,
            settings: {
              static: {
                ...opDetail?.settings?.static,
                insert_values:
                  !opDetail?.settings?.static?.body?.length &&
                  !opDetail?.settings?.static?.header?.length
                    ? false
                    : (opDetail?.settings?.static?.insert_values ?? false),
              },
            },
          }
        })
      })
    })

    setDetails({ ...aux_details })
  }, [processes, technical_sheet])

  useEffect(() => {
    if (!details) return

    const resetValues = loadedSheet.current !== technical_sheet
    loadedSheet.current = technical_sheet
    const keepValues = (prev, fresh) =>
      Object.fromEntries(
        Object.entries(fresh).map(([id, rows]) => [id, !resetValues && prev[id] ? prev[id] : rows]),
      )

    setDinamicValues((prev) =>
      keepValues(
        prev,
        Array.isArray(Object.values(details))
          ? Object.values(details).reduce((acc, detail) => {
              const values = detail?.settings?.dinamic?.values ?? {}
              let counter = 1
              acc[detail.model_id] = Object.fromEntries(
                Object.values(values).map((item) => {
                  const id = item.id ?? counter++
                  return [
                    id,
                    structuredClone({
                      ...item,
                      id,
                    }),
                  ]
                }),
              )
              return acc
            }, {})
          : {},
      ),
    )

    setStaticValues((prev) =>
      keepValues(
        prev,
        Array.isArray(Object.values(details))
          ? Object.values(details).reduce((acc, detail) => {
              acc[detail.model_id] = detail?.settings?.static?.values ?? {}
              return acc
            }, {})
          : {},
      ),
    )

    const loadAllCatalogs = async () => {
      const modelsToLoad = new Set()
      const dependentFieldsAux = []
      Object.values(details).forEach(async (detail) => {
        const settings = detail?.settings || {}

        if (settings.dinamic) {
          for (const field of settings?.dinamic?.body || []) {
            if (field.type === 'selectdinamic' && !field.param && !catalogsData[field.model]) {
              modelsToLoad.add(field.model)
            }
            if (field.type === 'selectdinamic' && field.param) {
              dependentFieldsAux.push({
                model: field.model,
                param: field.param,
                field: field.field,
              })
            }
          }
        }

        if (settings.static) {
          for (const row of settings?.static?.body || []) {
            for (const field of row || []) {
              if (field.type === 'selectdinamic' && !field.param && !catalogsData[field.model]) {
                modelsToLoad.add(field.model)
              }
              if (field.type === 'selectdinamic' && field.param) {
                dependentFieldsAux.push({
                  model: field.model,
                  param: field.param,
                  field: field.field,
                })
              }
            }
          }
        }
      })

      if (!Object.keys(details).length) return

      const knownDependencies = catalogsReady
        ? []
        : Object.values(details).flatMap((detail) => {
            const settings = detail?.settings || {}
            const fields = [
              ...(settings.dinamic?.body || []),
              ...(settings.static?.body || []).flat(),
            ]
            const rows = [
              ...Object.values(settings.dinamic?.values || {}),
              settings.static?.values || {},
            ]
            return fields
              .filter((field) => field.type === 'selectdinamic' && field.param)
              .flatMap((field) => {
                const modelParam = Object.values(models).find(
                  (model) => model.model === field.param,
                )?.field
                return rows
                  .filter((row) => row?.[modelParam])
                  .map((row) => [field.model, modelParam, row[modelParam]])
              })
          })

      await Promise.allSettled([
        ...[...modelsToLoad].map((model) => loadCatalog(model)),
        ...knownDependencies.map((args) => loadCatalog(...args)),
      ])
      setCatalogsReady(true)

      setDependentFields(dependentFieldsAux)
    }

    loadAllCatalogs()
  }, [details])

  useEffect(() => {
    if (!production_order) return

    setDataNew([
      {
        production_order_id: production_order.id,
        reassigned_details: [],
        selected_rows: ['NACIONAL', 'MEDELLIN', 'STARA'],
      },
    ])
  }, [production_order])

  useEffect(() => {
    if (!formData.sizes) return

    setData(
      [
        {
          location: 'NACIONAL',
          product_id: null,
        },
        {
          location: 'MEDELLIN',
          product_id: null,
        },
        {
          location: 'STARA',
          product_id: null,
        },
      ].map((item) => ({
        ...item,
        sizes: formData.sizes.reduce((acc, size) => {
          acc[size.id] = {
            id: null,
            size_id: size.id,
            name: size.name,
            quantity: 0,
          }

          return acc
        }, {}),
      })),
    )
  }, [formData.sizes])

  const getCatalog = async (key, modelParam = null, dependencyValue = null) => {
    try {
      let url = Object.entries(models).find(([_, value]) => value.model === key)?.[1]?.url

      if (modelParam && dependencyValue && url.includes(`{${modelParam}}`)) {
        url = url.replace(`{${modelParam}}`, dependencyValue)
      }

      return await fetchCatalog(url, { with_trashed: 1 })
    } catch (error) {
      throw error
    }
  }

  const loadingCatalogs = useRef({})

  const requestCatalog = async (key, modelParam, dependencyValue, cacheKey) => {
    try {
      const res = await getCatalog(key, modelParam, dependencyValue)
      const aux = Array.isArray(
        res.data[Object.entries(models).find(([_, value]) => value.model === key)[0]],
      )
        ? res.data[Object.entries(models).find(([_, value]) => value.model === key)[0]].reduce(
            (acc, item) => {
              acc[item.id] = {
                id: item.id,
                ...(!item.person
                  ? { ...item }
                  : { person: item.person, deleted_at: item.deleted_at }),
              }
              return acc
            },
            {},
          )
        : {}

      setCatalogsData((prev) => ({
        ...prev,
        [cacheKey]: aux,
      }))
    } catch (error) {
      delete loadingCatalogs.current[cacheKey]
    }
  }

  const loadCatalog = (key, modelParam = null, dependencyValue = null) => {
    const cacheKey = dependencyValue ? `${key}_${dependencyValue}` : key
    if (catalogsData[cacheKey]) return
    loadingCatalogs.current[cacheKey] ??= requestCatalog(key, modelParam, dependencyValue, cacheKey)
    return loadingCatalogs.current[cacheKey]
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

  const findTrademarkByCode = (reference) => {
    if (!reference || !trademarks) return null

    reference = reference.toUpperCase()

    const matches = trademarks.filter((trademark) => {
      const validations = trademark.settings?.validations ?? []

      return validations.some((validation) => {
        const match = validation.regex.match(/\/\^([A-Z0-9]+)\[0-9/)

        if (!match) return false

        const prefix = match[1]

        return prefix.startsWith(reference) || reference.startsWith(prefix)
      })
    })

    return matches.length === 1 ? matches[0] : null
  }

  useEffect(() => {
    if (!editingField) return

    const ref = inputRefs.current[editingField]

    if (ref) {
      ref.focus()
      if (typeof ref.openMenu === 'function') {
        ref.openMenu('first')
      }
    }
  }, [editingField])

  /*
  useEffect(() => {
    if (Object.keys(errors).length !== 0) {
      Toast.fire({
        icon: 'error',
        title: errors.message,
      })
    }
  }, [errors])*/

  const buildReassignedOrigins = () =>
    (hasReassignment ? dataNew || [] : [])
      .map((origin) => ({
        production_order_id: origin.production_order_id,
        selected_rows: origin.selected_rows,
        reassigned_details: origin.reassigned_details
          .map((row) => ({
            location: row.location,
            sizes: Object.values(row.sizes)
              .filter(
                (size) =>
                  Number(size.quantity) > 0 &&
                  formData.sizes.some((item) => item.id === size.size_id),
              )
              .map((size) => ({ size_id: size.size_id, quantity: size.quantity })),
          }))
          .filter((row) => row.sizes.length > 0),
      }))
      .filter((origin) => origin.reassigned_details.length > 0)

  const handleSubmit = async () => {
    Swal.fire({
      title: 'Crear Transformación',
      html: `<div style="font-size:14px">
                Se guardará la información de la transformación de la referencia en el sistema.<br/>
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
          const reassignedOrigins = buildReassignedOrigins()

          const data_send = {
            technical_sheet_id: technical_sheet.id,
            product: {
              code: formData.reference,
              trademark_id: formData.trademark_id,
              subcategory_id: formData.subcategory_id,
            },
            technical_sheet: {
              ...formData,
              supplies: Object.values(tecSupplies)
                .map((item) => item?.id)
                .filter(Boolean),
              technical_sheet_details: Object.values(details).map((detail) => {
                const settings = {
                  ...detail.settings,
                  static: {
                    ...detail.settings.static,
                    values: staticValues[detail.model_id] ?? {},
                  },
                }

                if (detail.model_type !== 'App\\Models\\Operation') {
                  settings.dinamic = {
                    ...detail.settings.dinamic,
                    values: Object.values(dinamicValues[detail.model_id] ?? {}),
                  }
                }

                return {
                  ...detail,
                  settings,
                }
              }),
            },
            production_order: {
              cut: 'A',
              status: 'Pendiente',
              production_order_details: [
                ...data
                  .filter((item) => item.product_id !== null)
                  .map((item) => ({
                    destination: item.location,
                    model_type: 'App\\Models\\Product',
                    sizes: Object.values(item.sizes)
                      .filter((size) => size.quantity !== 0)
                      .map((size) => ({
                        id: size.id,
                        size_id: size.size_id,
                        quantity: size.quantity,
                      })),
                  }))
                  .filter((item) => item.sizes.length > 0),
              ],
            },
            ...(productStara
              ? {
                  product_stara: {
                    code: productStara.code,
                    trademark_id: productStara.trademark_id,
                    subcategory_id: formData.subcategory_id,
                  },
                }
              : {}),
            reasigned_curve: reassignedOrigins.length > 0,
            reassigned_origins: reassignedOrigins,
          }

          const response = await create(data_send)
          setValidated(true)
          Toast.fire({
            icon: 'success',
            title: response.message,
          })
          onChangeView({ name: 'back', title: 'Listar Productos' })
        } catch (error) {
          if (error?.offline) return
          setValidated(true)
          Toast.fire({
            icon: 'error',
            title:
              error?.message === 'Error de validación.'
                ? 'Error al guardar: revisa los campos y tablas marcados en rojo.'
                : error?.message || 'Error al guardar la transformación.',
          })
        }
      } else {
        Toast.fire({
          icon: 'info',
          title: 'Acción cancelada',
        })
      }
    })
  }

  useEffect(() => {
    if (!technical_sheet) return

    setTecSupplies({ ...technical_sheet.supplies })
  }, [technical_sheet])

  const handleSupplyChange = async (supply_type, data) => {
    try {
      setTecSupplies((prev) => ({
        ...prev,
        [supply_type]: {
          ...data,
        },
      }))
    } catch (error) {
      if (error?.offline) return
      setValidated(true)
    }
  }

  if (!technical_sheet || !production_order || !catalogsReady) {
    return (
      <LoadingForm
        title="Cargando Información"
        subtitle="Un momento mientras se carga la información..."
        height="400px"
      />
    )
  }

  return (
    <CCard className="mb-4 p-3 p-md-4 shadow-sm border-0 animate-fade-in">
      <div className="d-flex flex-wrap align-items-center justify-content-between gap-2">
        <div className="d-flex align-items-center">
          <IoMdArrowDropright className="text-kanri-red" size={35} />
          <span className="fw-bold fs-5 font-montserrat">Crear Transformación</span>
        </div>
        <div className="d-flex justify-content-end align-items-center mt-3 gap-2">
          <CButton
            className="d-flex align-items-center gap-2 font-poppins btn-primary-add"
            type="submit"
            onClick={() => handleSubmit(formData)}
            disabled={saving}
          >
            {saving ? <CSpinner size="sm" /> : <Save size={16} />} Guardar
          </CButton>
          <CButton
            className="d-flex align-items-center gap-2 font-poppins btn-primary-revolve me-2"
            onClick={() => {
              onChangeView({ name: 'back', title: 'Listar Productos' })
            }}
          >
            <ArrowLeftCircle size={16} /> Volver
          </CButton>
        </div>
      </div>
      <div className="p-3">
        <InformationTransformation
          technical_sheet={technical_sheet}
          fetchCollections={fetchCollections}
          collections={collections}
          fetchSubgroups={fetchSubgroups}
          subgroups={subgroups}
          fetchGarmentTypes={fetchGarmentTypes}
          garment_types={garment_types}
          fetchWashTones={fetchWashTones}
          wash_tones={wash_tones}
          fetchColors={fetchColors}
          colors={colors}
          fetchBackTypes={fetchBackTypes}
          back_types={back_types}
          fetchBootTypes={fetchBootTypes}
          boot_types={boot_types}
          fetchYokeTypes={fetchYokeTypes}
          yoke_types={yoke_types}
          fetchWaistbandTypes={fetchWaistbandTypes}
          waistband_types={waistband_types}
          fetchEmployees={fetchEmployees}
          employees={employees}
          errors={errors}
          validated={validated}
          formData={formData}
          setFormData={setFormData}
          statusTechnical={statusTechnical}
          trademarks={trademarks}
          categories={categories}
          fetchCategories={fetchCategories}
          subcategories={subcategories}
          fetchSubcategories={fetchSubcategories}
          findTrademarkByCode={findTrademarkByCode}
        />
      </div>

      <div className="px-0 py-3 p-md-4">
        <div className="d-flex align-items-center gap-3">
          <div
            style={{
              flex: 0.02,
              height: '2px',
              backgroundColor: 'var(--kanri-gray-200)',
            }}
          />
          <h5 className="mb-0 fw-bold font-montserrat">Tipos de Insumos</h5>
          <div
            style={{
              flex: 1,
              height: '2px',
              backgroundColor: 'var(--kanri-gray-200)',
            }}
          />
        </div>

        <p className="text-muted mt-2 mb-3 font-poppins fs-sm">
          Seleccione el insumo correspondiente para cada tipo de insumo requerido por la ficha
          técnica.
        </p>

        <div className="bg-white border rounded-3 overflow-hidden border-kanri">
          <div className="table-responsive">
            <table className="table table-hover align-middle mb-0 text-center font-inter grid-table-management">
              <thead>
                <tr className="font-poppins">
                  <th
                    scope="col"
                    className="text-center align-middle text-uppercase text-nowrap"
                    style={thStyle}
                  >
                    Tipo de Insumo
                  </th>
                  <th
                    scope="col"
                    className="text-center align-middle text-uppercase"
                    style={thStyle}
                  >
                    Descripción
                  </th>
                  <th
                    scope="col"
                    className="text-center align-middle text-uppercase"
                    style={{ ...thStyle, minWidth: 220 }}
                  >
                    Insumo
                  </th>
                </tr>
              </thead>
              <tbody>
                {supply_types?.map((supply_type) => {
                  const hasError = !!errors?.[`supply.${supply_type.id}`]

                  return (
                    <tr key={supply_type.id} className={hasError ? 'table-row-error' : ''}>
                      <td className="table-cell text-center fw-semibold">{supply_type.name}</td>
                      <td className="table-cell text-center text-muted">
                        {supply_type.description}
                      </td>
                      <td className="table-cell">
                        <div className="d-flex gap-2 align-items-center justify-content-between position-relative">
                          {editingSupplies === supply_type.id ? (
                            <Select
                              noOptionsMessage={noOptions('insumos')}
                              autoFocus
                              value={
                                Object.values(supplies[supply_type.id]).find(
                                  (opt) =>
                                    String(opt.value) ===
                                    String(
                                      supplies[supply_type.id][tecSupplies?.[supply_type.id]?.id]
                                        ?.value || '',
                                    ),
                                ) ?? null
                              }
                              onChange={(selected) => {
                                handleSupplyChange(
                                  supply_type.id,
                                  supplies[supply_type.id][selected.value].data,
                                )
                                setEditingSupplies(null)
                              }}
                              onBlur={() => setEditingSupplies(null)}
                              options={Object.values(supplies[supply_type.id])}
                              isSearchable
                              filterOption={customFilterOption}
                              className="w-100 font-montserrat"
                              placeholder="Seleccione..."
                              menuPortalTarget={document.body}
                              menuPosition="fixed"
                              styles={getSelectStyles()}
                            />
                          ) : (
                            <span
                              className="text-slate editable-span-trigger font-inter"
                              onClick={() => setEditingSupplies(supply_type.id)}
                            >
                              {tecSupplies?.[supply_type.id]?.name || 'Seleccione...'}
                            </span>
                          )}
                          {hasError && (
                            <CPopover
                              visible={openPopoverSupply?.id === supply_type.id}
                              placement="left"
                              onHide={() => setOpenPopoverSupply(null)}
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
                                  {errors?.[`supply.${supply_type.id}`].map((err, i) => (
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
                                className="d-flex align-items-center cursor-pointer"
                                style={{ color: '#ef4444', paddingLeft: '4px' }}
                                onClick={(e) => {
                                  e.stopPropagation()
                                  setOpenPopoverSupply((prev) => {
                                    if (prev?.id === supply_type.id) {
                                      return null
                                    }
                                    return { id: supply_type.id }
                                  })
                                }}
                              >
                                <BadgeAlert size={16} />
                              </span>
                            </CPopover>
                          )}
                        </div>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      <div className="px-0 py-3 p-md-4">
        <div className="d-flex align-items-center gap-3">
          <div
            style={{
              flex: 0.02,
              height: '2px',
              backgroundColor: 'var(--kanri-gray-200)',
            }}
          />
          <h5 className="mb-0 fw-bold font-montserrat">Especificación de Curva</h5>
          <div
            style={{
              flex: 1,
              height: '2px',
              backgroundColor: 'var(--kanri-gray-200)',
            }}
          />
        </div>

        <p className="text-muted mt-2 mb-3 font-poppins fs-sm">
          Reasigne la curva del lote elegido o de otras referencias, o ingrese una curva propia.
        </p>

        <TransformationReassignmentCurve
          production_order={production_order}
          technical_sheet={technical_sheet}
          sizes_now={formData?.sizes}
          trademarks={trademarks}
          errors={
            !!errors
              ? Object.entries(errors)
                  .filter(([key]) =>
                    key.startsWith('production_order_details.App\\Models\\Product'),
                  )
                  .reduce((acc, [key, value]) => {
                    const location = key.split('.')[2]
                    if (location) return { ...acc, [location]: value }
                    return data.reduce(
                      (rows, row) => ({ ...rows, [row.location]: rows[row.location] ?? value }),
                      acc,
                    )
                  }, {})
              : null
          }
          dataNew={dataNew}
          setDataNew={setDataNew}
          data={data}
          setData={setData}
          formData={formData}
          hasReassignment={hasReassignment}
          setHasReassignment={setHasReassignment}
          products={products}
          fetchProducts={fetchProducts}
          productStara={productStara}
          setProductStara={setProductStara}
          formDataStara={formDataStara}
          setFormDataStara={setFormDataStara}
        />
      </div>

      <TechnicalSheetDetail
        technical_sheet={technical_sheet}
        processes={processes}
        errors={errors}
        models={models}
        statusCollection={statusCollection}
        details={details}
        setDetails={setDetails}
        dinamicValues={dinamicValues}
        setDinamicValues={setDinamicValues}
        validated={validated}
        staticValues={staticValues}
        setStaticValues={setStaticValues}
        catalogsData={catalogsData}
        dataGet={dataGet}
        loadCatalog={loadCatalog}
      />
    </CCard>
  )
}

export default Create
