import { useState, useEffect } from 'react'
import { Toast } from '@/components/Toast'
import { IoMdArrowDropright } from 'react-icons/io'
import {
  ArrowLeftCircle,
  ClipboardX,
  ClipboardCheck,
  Factory,
  Layers,
  BetweenHorizontalStart,
  TextInitial,
} from 'lucide-react'
import { CCol, CForm, CFormLabel, CFormInput, CCard, CButton, CRow, CBadge } from '@coreui/react'
import Swal from 'sweetalert2'
import LoadingForm from '@/components/LoadingForm'
import TableDinamicComponent from '@/components/TableDinamicComponent'
import TableStaticComponent from '@/components/TableStaticComponent'
import { confirmLeave } from '@/components/ConfirmDialog'

const Settings = ({ fetchCatalog, process, onChangeView, errors, setting, models }) => {
  const [dirty, setDirty] = useState({})
  const hasChanges = Object.values(dirty).some(Boolean)
  const handleDirty = (key, value) =>
    setDirty((prev) => (prev[key] === value ? prev : { ...prev, [key]: value }))
  const [catalogsData, setCatalogsData] = useState({})
  const [validated, setValidated] = useState({})

  const getCatalog = async (key, params = {}) => {
    try {
      const url = Object.entries(models).find(([_, value]) => value.model === key)?.[1]?.url
      return await fetchCatalog(url, params)
    } catch (error) {
      throw error
    }
  }

  const loadCatalog = async (key /*, form*/) => {
    /*const catalog = CATALOGS[field.source.name]

    if (!catalog) return

    if (field.depends_on) {
      params[field.depends_on] = form[field.depends_on]
    }
    */
    const params = {}
    if (catalogsData[key]) return

    const res = await getCatalog(key, params)

    setCatalogsData((prev) => ({
      ...prev,
      [key]: res.data[Object.entries(models).find(([_, value]) => value.model === key)[0]],
    }))
  }

  useEffect(() => {
    const loadAllCatalogs = async () => {
      const schema = process?.settings?.schema || {}

      const modelsToLoad = new Set()

      if (schema.dinamic) {
        for (const field of schema?.dinamic?.body || []) {
          if (field.type === 'selectdinamic' && !catalogsData[field.model]) {
            modelsToLoad.add(field.model)
          }
        }
      }

      if (schema.static) {
        for (const row of schema?.static?.body || []) {
          for (const field of row || []) {
            if (field.type === 'selectdinamic' && !catalogsData[field.model]) {
              modelsToLoad.add(field.model)
            }
          }
        }
      }
      for (const model of modelsToLoad) {
        await loadCatalog(model)
      }
    }

    loadAllCatalogs()
  }, [process])

  const handleSubmitEdit = async (index, data, message = true) => {
    if (message) {
      const result = await Swal.fire({
        title: 'Actualizar Estructura',
        html: `<div style="font-size:14px">
                Se guardará la información de la estructura en el sistema.<br/>
                <strong>¿Deseas continuar?</strong>
              </div>`,
        icon: 'question',
        showCancelButton: true,
        confirmButtonColor: '#3085d6',
        cancelButtonColor: '#d33',
        confirmButtonText: 'Sí, guardar',
        cancelButtonText: 'Cancelar',
      })

      if (!result.isConfirmed) {
        Toast.fire({
          icon: 'info',
          title: 'Acción cancelada',
        })
        return false
      }
    }

    try {
      const currentStructure = process?.settings?.schema
      const newStructure = { ...currentStructure }
      newStructure[index] = data
      const updatedProcess = {
        ...process,
        settings: {
          ...process.settings,
          schema: newStructure,
        },
      }

      const response = await setting(process.id, updatedProcess)

      setValidated((prev) => ({
        ...prev,
        [index]: true,
      }))

      Toast.fire({
        icon: 'success',
        title: response.message,
      })

      return true
    } catch (error) {
      setValidated((prev) => ({
        ...prev,
        [index]: true,
      }))

      return false
    }
  }

  if (!process) {
    return (
      <LoadingForm
        title="Cargando información"
        subtitle="Un momento mientras se carga la información..."
        height="400px"
      />
    )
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

  return (
    <div className="animate-fade-in">
      <CCard className="mb-4 p-3 shadow-sm border-0">
        <div className="d-flex flex-wrap align-items-center justify-content-between gap-2 mb-4">
          <div className="d-flex flex-wrap align-items-center row-gap-2">
            <div className="d-flex align-items-center">
              <IoMdArrowDropright className="text-kanri-red" size={35} />
              <span className="fw-bold fs-5 font-montserrat">Información del Proceso</span>
            </div>
            <div className="d-flex flex-wrap gap-2 ms-md-3">
              {process?.settings?.in_technical_sheet && (
                <CBadge
                  color="success"
                  variant="outline"
                  className="p-2 d-flex align-items-center gap-1 font-inter"
                >
                  <ClipboardCheck size={14} /> Pertenece a Ficha Técnica
                </CBadge>
              )}
              {process?.settings?.in_production_order && (
                <CBadge
                  color="primary"
                  variant="outline"
                  className="p-2 d-flex align-items-center gap-1 font-inter"
                >
                  <Factory size={14} /> Pertenece a Orden de Producción
                </CBadge>
              )}
              {!process?.settings?.in_technical_sheet &&
                !process?.settings?.in_production_order && (
                  <CBadge
                    color="secondary"
                    variant="outline"
                    className="p-2 d-flex align-items-center gap-1 font-inter"
                  >
                    <ClipboardX size={14} /> Proceso General
                  </CBadge>
                )}
            </div>
          </div>
          <CButton
            className="d-flex align-items-center gap-2 font-poppins btn-primary-revolve me-2"
            onClick={() =>
              confirmLeave(hasChanges, () =>
                onChangeView({ name: 'list', title: 'Listar Procesos' }),
              )
            }
          >
            <ArrowLeftCircle size={16} /> Volver
          </CButton>
        </div>
        <CRow>
          <CCol md={12}>
            <CForm className="row g-3 needs-validation px-0 py-3 p-md-4">
              <CCol md={4}>
                <CFormLabel
                  htmlFor="field-name"
                  className="d-flex gap-2 font-inter align-items-center"
                >
                  <TextInitial size={15} /> Nombre
                </CFormLabel>
                <CFormInput
                  id="field-name"
                  type="text"
                  name="name"
                  value={process?.name}
                  disabled
                  className="font-montserrat custom-input"
                />
              </CCol>
              <CCol md={8}>
                <CFormLabel
                  htmlFor="field-description"
                  className="d-flex gap-2 font-inter align-items-center"
                >
                  <TextInitial size={15} /> Descripción
                </CFormLabel>
                <CFormInput
                  id="field-description"
                  type="text"
                  name="description"
                  value={process?.description}
                  disabled
                  className="font-montserrat custom-input"
                />
              </CCol>
            </CForm>
          </CCol>
          <CCol md={12}>
            <div className="mb-3 mt-3 px-0 px-md-4">
              <h6 className="mb-3 fw-bold d-flex align-items-center gap-2 font-poppins">
                <BetweenHorizontalStart className="text-kanri-red" size={18} />
                Configuración de Estructura
              </h6>
              <div className="mb-5 shadow-sm border-start border-4 rounded-end bg-kanri-gray-50">
                <div className="p-3 d-flex align-items-center gap-2 border-bottom bg-white rounded-top">
                  <Layers size={18} className="text-muted" />
                  <span className="fw-semibold font-poppins text-dark">Tabla Dinámica</span>
                </div>
                <div className="p-3">
                  <TableDinamicComponent
                    onDirtyChange={handleDirty}
                    data={process?.settings?.schema?.dinamic}
                    handleSubmitEdit={handleSubmitEdit}
                    errors={errors}
                    validated={validated['dinamic']}
                    setValidated={setValidated}
                    catalogsData={catalogsData}
                    models={models}
                    dataGet={dataGet}
                  />
                </div>
              </div>

              <div className="mb-4 shadow-sm border-start border-4 rounded-end bg-kanri-gray-50">
                <div className="p-3 d-flex align-items-center gap-2 border-bottom bg-white rounded-top">
                  <Layers size={18} className="text-muted" />
                  <span className="fw-semibold font-poppins text-dark">Tabla Estática</span>
                </div>
                <div className="p-3">
                  <TableStaticComponent
                    onDirtyChange={handleDirty}
                    data={process?.settings?.schema?.static}
                    handleSubmitEdit={handleSubmitEdit}
                    errors={errors}
                    validated={validated['static']}
                    setValidated={setValidated}
                    catalogsData={catalogsData}
                    models={models}
                    dataGet={dataGet}
                  />
                </div>
              </div>
            </div>
          </CCol>
        </CRow>
      </CCard>
    </div>
  )
}

export default Settings
