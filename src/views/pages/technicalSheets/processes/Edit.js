import { useState } from 'react'
import { CCard, CButton, CSpinner } from '@coreui/react'
import { IoMdArrowDropright } from 'react-icons/io'
import { useEffect } from 'react'
import { ArrowLeftCircle, Save } from 'lucide-react'
import LoadingForm from '@/components/LoadingForm'
import { useRef } from 'react'
import InformationTechnicalSheetProcess from '@/components/InformationTechnicalSheetProcess'
import TechnicalSheetDetail from '@/components/TechnicalSheetDetail'
import Swal from 'sweetalert2'
import { Toast } from '@/components/Toast'
import { useSelector } from 'react-redux'
import { confirmLeave } from '@/components/ConfirmDialog'

export const EditProcess = ({
  fetchCatalog,
  product,
  technical_sheet,
  processes,
  onChangeView,
  edit,
  errors,
  models,
  statusCollection,
  process,
  typologies,
  fetchTypologies,
}) => {
  const saving = useSelector((state) => state.saving)
  const [editingField, setEditingField] = useState(null)
  const inputRefs = useRef({})
  const [formData, setFormData] = useState({
    product_id: product?.id || '',
    collection_id: '',
    subgroup_id: '',
    garment_type_id: '',
    wash_tone_id: '',
    color_id: '',
    back_type_id: '',
    boot_type_id: '',
    yoke_type_id: '',
    waistband_type_id: '',
    date: '',
    measure_of_waistband: '',
    physical_sample: false,
    number_of_buttons: '',
    pattern_maker_id: '',
    observation: '',
    description: '',
    photo_d: '',
    photo_t: '',
    code: '',
    status: '',
  })
  const [photoDPreview, setPhotoDPreview] = useState(null)
  const [photoTPreview, setPhotoTPreview] = useState(null)
  const [details, setDetails] = useState({})
  const [tecSupplies, setTecSupplies] = useState({})
  const [validated, setValidated] = useState(false)
  const [catalogsData, setCatalogsData] = useState({})
  const [catalogsReady, setCatalogsReady] = useState(false)
  const [dependentFields, setDependentFields] = useState({})
  const [dinamicValues, setDinamicValues] = useState({})
  const loadedSheet = useRef(null)
  const [staticValues, setStaticValues] = useState({})
  const locked = ['Aprobado', 'Cancelado'].includes(technical_sheet?.status)
  const savedDetails = technical_sheet?.technical_sheet_details ?? {}
  const sortedJson = (value) =>
    JSON.stringify(value, (_key, item) =>
      item && typeof item === 'object' && !Array.isArray(item)
        ? Object.fromEntries(Object.entries(item).sort(([a], [b]) => (a < b ? -1 : 1)))
        : item,
    )
  const valuesJson = (value) => sortedJson(Object.keys(value ?? {}).length ? value : {})
  const rowsWithoutId = (rows) => Object.values(rows ?? {}).map(({ id: _id, ...row }) => row)
  const hasChanges =
    !!technical_sheet &&
    catalogsReady &&
    Object.entries(savedDetails).some(
      ([id, saved]) =>
        !!details[id] &&
        (details[id].status !== saved.status ||
          valuesJson(staticValues[id]) !== valuesJson(saved.settings?.static?.values) ||
          sortedJson(rowsWithoutId(dinamicValues[id])) !==
            sortedJson(rowsWithoutId(saved.settings?.dinamic?.values))),
    )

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
      if (!process) return

      const editing = processes?.[process.id]
      const scope = new Set([
        Number(process.id),
        ...Object.values(editing?.subprocesses || {}).flatMap((subprocess) => [
          Number(subprocess.id),
          ...Object.keys(subprocess.operations || {}).map(Number),
        ]),
      ])
      const scopedDetails = Object.values(details).filter((detail) =>
        scope.has(Number(detail.model_id)),
      )

      const modelsToLoad = new Set()
      const dependentFieldsAux = []
      scopedDetails.forEach(async (detail) => {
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
        : scopedDetails.flatMap((detail) => {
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
  }, [details, process])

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

  const handleSubmit = async () => {
    Swal.fire({
      title: 'Editar Ficha Técnica',
      html: `<div style="font-size:14px">
                Se guardará la información actualizada de la ficha técnica del producto en el sistema.<br/>
                <strong>¿Deseas continuar?</strong>
              </div>`,
      icon: 'question',
      showCancelButton: true,
      confirmButtonColor: '#3085d6',
      cancelButtonColor: '#d33',
      confirmButtonText: 'Sí, actualizar',
      cancelButtonText: 'Cancelar',
    }).then(async (result) => {
      if (result.isConfirmed) {
        try {
          const response = await edit(technical_sheet.id, {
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
                typology: detail?.typology?.[0]?.id ?? '',
                settings,
              }
            }),
          })
          setValidated(true)
          Toast.fire({
            icon: 'success',
            title: response.message,
          })
          onChangeView({ name: 'back', title: 'Listar Productos' })
        } catch (error) {
          if (error?.offline) return
          if (error?.errors?.fields) {
            Toast.fire({ icon: 'info', title: 'No hay cambios para guardar' })
            return
          }
          setValidated(true)
          Toast.fire({
            icon: 'error',
            title:
              error?.message === 'Error de validación.'
                ? 'Error al guardar: revisa los campos y tablas marcados en rojo.'
                : error?.message || 'Error al guardar los procesos.',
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

  if (!product || !technical_sheet || !process || !catalogsReady) {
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
          <span className="fw-bold fs-5 font-montserrat">Editar Proceso</span>
        </div>
        <div className="d-flex justify-content-end align-items-center mt-3 gap-2">
          {!locked && (
            <CButton
              className="d-flex align-items-center gap-2 font-poppins btn-primary-add"
              type="submit"
              onClick={() => handleSubmit(formData)}
              disabled={saving}
            >
              {saving ? <CSpinner size="sm" /> : <Save size={16} />} Guardar
            </CButton>
          )}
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
        <InformationTechnicalSheetProcess
          product={product}
          technical_sheet={technical_sheet}
          formData={formData}
          setFormData={setFormData}
          photoDPreview={photoDPreview}
          setPhotoDPreview={setPhotoDPreview}
          photoTPreview={photoTPreview}
          setPhotoTPreview={setPhotoTPreview}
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
        process_edit={process}
        typologies={typologies}
        fetchTypologies={fetchTypologies}
        removable={false}
        locked={locked}
      />
    </CCard>
  )
}

export default EditProcess
