import { useState } from 'react'
import { CCard, CButton, CPopover, CSpinner } from '@coreui/react'
import Select from 'react-select'
import { getSelectStyles, thStyle } from '@/components/StyleManagementCollection'
import { IoMdArrowDropright } from 'react-icons/io'
import { useEffect } from 'react'
import { ArrowLeftCircle, Save, BadgeAlert } from 'lucide-react'
import LoadingForm from '@/components/LoadingForm'
import { useRef } from 'react'
import InformationTechnicalSheet from '@/components/InformationTechnicalSheet'
import TechnicalSheetDetail from '@/components/TechnicalSheetDetail'
import Swal from 'sweetalert2'
import { Toast } from '@/components/Toast'
import {
  automaticDetails,
  defaultDetails,
  syncAutomaticDetails,
} from '@/utils/technicalSheetStatus'
import { useSelector } from 'react-redux'
import noOptions from '@/utils/noOptions'
import { confirmLeave } from '@/components/ConfirmDialog'
import useFormChanges from '@/hooks/useFormChanges'
import { customFilterOption } from '@/utils/filterOption'

export const Create = ({
  fetchCatalog,
  product,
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
  fetchSupplies,
  onChangeView,
  create,
  errors,
  models,
  statusCollection,
  statusTechnical,
  typologies,
  fetchTypologies,
}) => {
  const saving = useSelector((state) => state.saving)
  const [editingField, setEditingField] = useState(null)
  const inputRefs = useRef({})
  const [formData, setFormData] = useState({ status: 'Pendiente' })
  const [photoDPreview, setPhotoDPreview] = useState(null)
  const [photoTPreview, setPhotoTPreview] = useState(null)
  const [details, setDetails] = useState({})
  const [validated, setValidated] = useState(false)
  const [editingSupplies, setEditingSupplies] = useState(null)
  const [tecSupplies, setTecSupplies] = useState({})
  const [dinamicValues, setDinamicValues] = useState({})
  const [staticValues, setStaticValues] = useState({})
  const [openPopoverSupply, setOpenPopoverSupply] = useState({
    id: null,
  })
  const [catalogsData, setCatalogsData] = useState({})
  const [catalogsReady, setCatalogsReady] = useState(false)
  const [dependentFields, setDependentFields] = useState({})
  const { product_id: _productId, ...editableData } = formData
  const hasChanges = useFormChanges({
    ...editableData,
    photo_d: photoDPreview?.file?.name,
    photo_t: photoTPreview?.file?.name,
    staticValues,
    dinamicValues,
    tecSupplies,
  })

  useEffect(() => {
    if (!processes) return

    const aux_details = {}

    Object.values(processes).forEach((process) => {
      aux_details[process.id] = {
        model_id: process.id,
        model_type: 'App\\Models\\Process',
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
      const defaults = defaultDetails(process, 'Pendiente')
      Object.assign(
        aux_details,
        defaults,
        automaticDetails(process, 'Pendiente', undefined, defaults),
      )
    })

    setDetails({ ...aux_details })
  }, [processes])

  useEffect(() => {
    if (!processes) return

    const { details: synced } = syncAutomaticDetails(
      details,
      processes,
      undefined,
      formData.wash_tone_id,
    )

    if (synced !== details) setDetails(synced)
  }, [details, processes, formData.wash_tone_id])

  useEffect(() => {
    if (!product) return

    setFormData((prev) => ({
      ...prev,
      product_id: product.id,
    }))
  }, [product])

  useEffect(() => {
    if (!details) return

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

  const getCatalog = async (key, modelParam = null, dependencyValue = null) => {
    try {
      let url = Object.entries(models).find(([_, value]) => value.model === key)?.[1]?.url

      if (modelParam && dependencyValue && url.includes(`{${modelParam}}`)) {
        url = url.replace(`{${modelParam}}`, dependencyValue)
      }

      return await fetchCatalog(url)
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
                ...(!item.person ? { ...item } : { person: item.person }),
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
      throw error.response?.data || { message: 'Error desconocido' }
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

  const handleSubmit = async (data) => {
    Swal.fire({
      title: 'Crear Ficha Técnica',
      html: `<div style="font-size:14px">
                Se guardará la información de la ficha técnica del producto en el sistema.<br/>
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
          const response = await create({
            ...data,
            photo_d: { ...photoDPreview },
            photo_t: { ...photoTPreview },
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
            supplies: Object.values(tecSupplies)
              .map((item) => item?.id)
              .filter(Boolean),
          })
          setValidated(true)
          Toast.fire({
            icon: 'success',
            title: response.message,
          })
          onChangeView({ name: 'back', title: 'Listar Productos' })
        } catch {
          setValidated(true)
          Toast.fire({
            icon: 'error',
            title: 'Acción no realizada: hay errores. Revisa los campos marcados.',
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

  if (!product || !processes || !catalogsReady) {
    return (
      <LoadingForm
        title="Cargando formulario"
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
          <span className="fw-bold fs-5 font-montserrat">Crear Ficha Técnica</span>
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
            onClick={() =>
              confirmLeave(hasChanges, () =>
                onChangeView({ name: 'back', title: 'Listar Productos' }),
              )
            }
          >
            <ArrowLeftCircle size={16} /> Volver
          </CButton>
        </div>
      </div>
      <div className="p-3">
        <InformationTechnicalSheet
          product={product}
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
          photoDPreview={photoDPreview}
          setPhotoDPreview={setPhotoDPreview}
          photoTPreview={photoTPreview}
          setPhotoTPreview={setPhotoTPreview}
          statusTechnical={statusTechnical}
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
                    className="text-center align-middle text-uppercase text-nowrap w-30"
                    style={thStyle}
                  >
                    Tipo de Insumo
                  </th>
                  <th
                    scope="col"
                    className="text-center align-middle text-uppercase w-30"
                    style={thStyle}
                  >
                    Descripción
                  </th>
                  <th
                    scope="col"
                    className="text-center align-middle text-uppercase"
                    style={thStyle}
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
                              onClick={async () => {
                                await fetchSupplies(supply_type.id)
                                setEditingSupplies(supply_type.id)
                              }}
                            >
                              {tecSupplies[supply_type.id]
                                ? `${tecSupplies?.[supply_type.id]?.name} - ${tecSupplies?.[supply_type.id]?.description}`
                                : 'Seleccione...'}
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
      <TechnicalSheetDetail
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
        typologies={typologies}
        fetchTypologies={fetchTypologies}
      />
    </CCard>
  )
}

export default Create
