import { useState } from 'react'
import {
  CCard,
  CFormInput,
  CCol,
  CButton,
  CForm,
  CFormFeedback,
  CFormLabel,
  CFormCheck,
  CSpinner,
} from '@coreui/react'
import { IoMdArrowDropright } from 'react-icons/io'
import { useEffect } from 'react'
import { Save, ArrowLeftCircle, BadgeCheck, BadgeAlert, TextInitial } from 'lucide-react'
import { Toast } from '@/components/Toast'
import Swal from 'sweetalert2'
import LoadingForm from '@/components/LoadingForm'
import Select from 'react-select'
import { getSelectStyles } from '@/components/StyleManagementCollection'
import { useSelector } from 'react-redux'

const Edit = ({ fetchCatalog, supply_type, supply, onChangeView, onSubmit, errors, models }) => {
  const saving = useSelector((state) => state.saving)
  const [validated, setValidated] = useState(false)
  const [sentData, setSentData] = useState(null)
  const isChanged = (key) =>
    !!sentData &&
    String(key)
      .split('.')
      .some((part) => part in formData && formData[part] !== sentData[part])
  const errorsOf = (key) => (isChanged(key) ? undefined : errors?.[key])
  const showValid = (key) => validated && !isChanged(key)
  const [formData, setFormData] = useState({})
  const [catalogsData, setCatalogsData] = useState({})
  const [catalogsReady, setCatalogsReady] = useState(false)

  useEffect(() => {
    if (supply) {
      const aux =
        supply_type?.settings?.form
          ?.filter((item) => item.type === 'selectdinamic')
          ?.reduce((acc, item) => {
            const value = supply[item.field]

            acc[item.field] = item.cardinality === 'multiple' ? (value ?? []) : (value ?? null)

            return acc
          }, {}) ?? {}
      setFormData({
        name: supply.name || '',
        description: supply.description || '',
        supply_type_id: supply_type.id,
        values: supply.settings.values || {},
        class: aux,
      })
    }
  }, [supply, supply_type])

  useEffect(() => {
    if (!supply_type?.settings) {
      setCatalogsReady(true)
      return
    }

    const loadAllCatalogs = async () => {
      const modelsToLoad = new Set()
      const dependentFieldsAux = []
      const settings = supply_type?.settings || []

      for (const field of settings?.form || []) {
        const param =
          field.param || Object.values(models).find((item) => item.model === field.model)?.param

        if (field.type === 'selectdinamic' && !param && !catalogsData[field.model]) {
          modelsToLoad.add(field.model)
        }

        if (field.type === 'selectdinamic' && param && !catalogsData[field.model]) {
          const aux = Object.values(models).find((item) => item.model === param)
          dependentFieldsAux.push({
            model: field.model,
            dependency: { model: param, param: field[aux.field] },
          })
        }
      }

      await Promise.allSettled([
        ...[...modelsToLoad].map((model) => loadCatalog(model)),
        ...dependentFieldsAux.map((depent) => loadCatalog(depent.model, depent.dependency)),
      ])
      setCatalogsReady(true)
    }

    loadAllCatalogs()
  }, [supply_type?.settings])

  const getCatalog = async (key, dependencyValue = null) => {
    try {
      let url = Object.entries(models).find(([_, value]) => value.model === key)?.[1]?.url

      if (dependencyValue) {
        const aux = Object.values(models).find((value) => value.model === dependencyValue.model)
        url = url.replace(`{${aux.field}}`, dependencyValue.param)
      }

      return await fetchCatalog(url)
    } catch (error) {
      throw error
    }
  }

  const loadCatalog = async (key, dependencyValue = null) => {
    const cacheKey = dependencyValue ? `${dependencyValue.model}_${dependencyValue.value}` : key
    if (catalogsData[cacheKey]) return
    const res = await getCatalog(key, dependencyValue)
    const aux = Array.isArray(
      res.data[Object.entries(models).find(([_, value]) => value.model === key)[0]],
    )
      ? res.data[Object.entries(models).find(([_, value]) => value.model === key)[0]].reduce(
          (acc, item) => {
            acc[item.id] = {
              id: item.id,
              ...(!item.person ? { name: item.name } : { person: item.person }),
            }
            return acc
          },
          {},
        )
      : {}

    setCatalogsData((prev) => ({
      ...prev,
      [key]: aux,
    }))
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

  const handleSubmit = async (event) => {
    event.preventDefault()
    Swal.fire({
      title: 'Editar Insumo',
      html: `<div style="font-size:14px">
              Se guardará la nueva información del insumo en el sistema.<br/>
              <strong>¿Deseas continuar?</strong>
            </div>`,
      icon: 'question',
      showCancelButton: true,
      confirmButtonColor: '#3085d6',
      cancelButtonColor: '#d33',
      confirmButtonText: 'Si, actualizar',
      cancelButtonText: 'Cancelar',
    }).then(async (result) => {
      if (result.isConfirmed) {
        setSentData(formData)
        try {
          const response = await onSubmit(supply.id, {
            ...formData,
            settings: {
              ['values']: { ...formData.values },
            },
          })
          setValidated(true)
          Toast.fire({
            icon: 'success',
            title: response.message,
          })
          setFormData({
            name: '',
            description: '',
            supply_type_id: supply_type.id,
          })
          onChangeView({ name: 'list', title: 'Listar Insumos' })
        } catch (error) {
          setValidated(true)
        }
      } else {
        Toast.fire({
          icon: 'error',
          title: 'Acción cancelada',
        })
      }
    })
  }

  const handleChange = (e, ind, type) => {
    const { name, value } = e.target
    if (!type) {
      setFormData((prev) => ({
        ...prev,
        [name]: value.toUpperCase(),
      }))
    }

    if (!!type) {
      setFormData((prev) => ({
        ...prev,
        values: {
          ...prev.values,
          [name]: value.toUpperCase(),
        },
      }))
    }
  }

  if (!supply || !catalogsReady) {
    return (
      <LoadingForm
        title="Cargando formulario"
        subtitle="Un momento mientras se carga la información..."
        height="400px"
      />
    )
  }

  const normalize = (title = '') => {
    return title.charAt(0).toUpperCase() + title.slice(1).toLowerCase()
  }

  const customFilterOption = (option, rawInput) => {
    const words = rawInput.toLowerCase().split(' ')
    const label = option.label.toLowerCase()
    return words.every((word) => label.includes(word))
  }

  return (
    <CCard className="mb-4 p-3 p-md-4 shadow-sm border-0 animate-fade-in">
      <div className="d-flex align-items-center mb-3">
        <IoMdArrowDropright className="text-kanri-red" size={35} />
        <span className="fw-bold fs-5 font-montserrat">Editar Insumo</span>
      </div>
      <CForm className="row g-3 needs-validation px-0 py-3 p-md-4" onSubmit={handleSubmit}>
        <CCol md={6}>
          <CFormLabel className="d-flex gap-2 font-inter align-items-center">
            <TextInitial size={15} /> Nombre
            <span className="required-mark">*</span>
          </CFormLabel>
          <CFormInput
            type="text"
            name="name"
            value={formData.name}
            onChange={handleChange}
            invalid={!!errorsOf('name')}
            valid={!errorsOf('name') && formData.name !== '' && showValid('name')}
            className="font-montserrat custom-input"
          />
          <CFormFeedback invalid>
            {errorsOf('name')?.map((error, index) => (
              <div key={index} className="d-flex align-items-center gap-1">
                <BadgeAlert size={13} />
                <small className="font-inter">{error}</small>
              </div>
            ))}
          </CFormFeedback>
          <CFormFeedback valid>
            <div className="d-flex align-items-center gap-1">
              <BadgeCheck size={13} />
              <small className="font-inter">Dato Válido</small>
            </div>
          </CFormFeedback>
        </CCol>
        <CCol md={6}>
          <CFormLabel className="d-flex gap-2 font-inter align-items-center">
            <TextInitial size={15} /> Descripción
            <span className="required-mark">*</span>
          </CFormLabel>
          <CFormInput
            type="text"
            name="description"
            value={formData.description}
            onChange={handleChange}
            invalid={!!errorsOf('description')}
            valid={
              !errorsOf('description') && formData.description !== '' && showValid('description')
            }
            className="font-montserrat custom-input"
          />
          <CFormFeedback invalid>
            {errorsOf('description')?.map((error, index) => (
              <div key={index} className="d-flex align-items-center gap-1">
                <BadgeAlert size={13} />
                <small className="font-inter">{error}</small>
              </div>
            ))}
          </CFormFeedback>
          <CFormFeedback valid>
            <div className="d-flex align-items-center gap-1">
              <BadgeCheck size={13} />
              <small className="font-inter">Dato Válido</small>
            </div>
          </CFormFeedback>
        </CCol>
        {supply_type?.settings?.form?.map((input) => {
          const options =
            input?.type === 'select'
              ? Object.values(input?.options || {}).map((opt) => ({
                  value: opt.trim(),
                  label: opt.trim(),
                }))
              : Object.values(catalogsData?.[input?.model] || {}).map((opt) => {
                  const optionPath = Object.entries(models).find(
                    ([_, value]) => value?.model === input?.model,
                  )?.[1]?.option
                  return {
                    value: opt.id,
                    label: dataGet(optionPath, opt, ''),
                  }
                })
          const isInvalid = !!errorsOf(
            !input?.model ? `values.${input?.field}` : `class.${input?.field}`,
          )
          const isValid =
            !errorsOf(!input?.model ? `values.${input?.field}` : `class.${input?.field}`) &&
            formData?.[!input?.model ? `values` : `class`]?.[input?.field] &&
            showValid(!input?.model ? `values.${input?.field}` : `class.${input?.field}`)
          return (
            <CCol md={6} key={input?.id}>
              <CFormLabel className="d-flex gap-2 font-inter align-items-center">
                <TextInitial size={15} /> {normalize(input?.label)}
                <span className="required-mark">*</span>
              </CFormLabel>
              {input?.type !== 'select' && input?.type !== 'selectdinamic' ? (
                input?.type === 'textarea' ? (
                  <CFormTextarea
                    rows={1}
                    name={`${input?.field}`}
                    value={formData?.[`${input?.field}`]}
                    onChange={(e) => handleChange(e, input?.cardinality, input?.type)}
                    invalid={
                      !!errorsOf(!input?.model ? `values.${input?.field}` : `class.${input?.field}`)
                    }
                    valid={
                      !errorsOf(
                        !input?.model ? `values.${input?.field}` : `class.${input?.field}`,
                      ) &&
                      formData?.[!input?.model ? `values` : `class`][input?.field] &&
                      showValid(!input?.model ? `values.${input?.field}` : `class.${input?.field}`)
                    }
                    placeholder="Ingrese..."
                    className="font-montserrat custom-input"
                  />
                ) : input?.type === 'boolean' ? (
                  <CFormCheck
                    name={`${input?.field}`}
                    value={formData?.[`${input?.field}`]}
                    onChange={handleChange}
                    checked={formData?.[`${input?.field}`]}
                    className="font-montserrat custom-input"
                  />
                ) : (
                  <CFormInput
                    type={input?.type}
                    name={`${input?.field}`}
                    value={formData?.[!input?.model ? `values` : `class`]?.[`${input?.field}`]}
                    onChange={(e) => handleChange(e, input?.cardinality, input?.type)}
                    invalid={
                      !!errorsOf(!input?.model ? `values.${input?.field}` : `class.${input?.field}`)
                    }
                    valid={
                      !errorsOf(
                        !input?.model ? `values.${input?.field}` : `class.${input?.field}`,
                      ) &&
                      formData?.[!input?.model ? `values` : `class`]?.[input?.field] &&
                      showValid(!input?.model ? `values.${input?.field}` : `class.${input?.field}`)
                    }
                    placeholder="Ingrese..."
                    className="font-montserrat custom-input"
                  />
                )
              ) : (
                <Select
                  isMulti={input?.cardinality === 'multiple'}
                  name={`${input?.field}`}
                  value={
                    input?.cardinality === 'multiple'
                      ? options.filter((opt) =>
                          (formData?.class?.[input.field] ?? []).includes(opt.value),
                        )
                      : (options.find(
                          (opt) => String(opt.value) === String(formData?.class?.[input.field]),
                        ) ?? null)
                  }
                  options={options}
                  isDisabled={!options}
                  onChange={(selectedOptions) => {
                    setFormData((prev) => ({
                      ...prev,
                      class: {
                        ...prev.class,
                        [input.field]:
                          input.cardinality === 'multiple'
                            ? (selectedOptions ?? []).map((item) => item.value)
                            : (selectedOptions?.value ?? null),
                      },
                    }))
                  }}
                  isSearchable
                  filterOption={customFilterOption}
                  className="font-montserrat"
                  placeholder={
                    input?.cardinality === 'multiple'
                      ? 'Selecciona uno o varios...'
                      : 'Seleccione una opción'
                  }
                  menuPortalTarget={document.body}
                  menuPosition="fixed"
                  styles={getSelectStyles({
                    isInvalid: isInvalid,
                    isValid: isValid,
                    isMulti: true,
                  })}
                />
              )}
              {errorsOf(!input?.model ? `values.${input?.field}` : `class.${input?.field}`) && (
                <div className="invalid-feedback d-block">
                  {errorsOf(!input?.model ? `values.${input?.field}` : `class.${input?.field}`).map(
                    (error, index) => (
                      <div key={index} className="d-flex align-items-center gap-1">
                        <BadgeAlert size={13} />
                        <small className="font-inter">{error}</small>
                      </div>
                    ),
                  )}
                </div>
              )}
              {!errorsOf(!input?.model ? `values.${input?.field}` : `class.${input?.field}`) &&
                formData?.[!input?.model ? `values` : `class`]?.[input?.field] &&
                showValid(!input?.model ? `values.${input?.field}` : `class.${input?.field}`) && (
                  <div className="valid-feedback d-block">
                    <div className="d-flex align-items-center gap-1">
                      <BadgeCheck size={13} />
                      <small className="font-inter">Dato válido</small>
                    </div>
                  </div>
                )}
            </CCol>
          )
        })}
        <div className="d-flex justify-content-between align-items-center gap-2 mt-4 mt-md-5">
          <CButton
            className="d-flex align-items-center gap-2 font-poppins  btn-primary-revolve me-2"
            onClick={() => onChangeView({ name: 'list', title: 'Listar Insumos' })}
          >
            <ArrowLeftCircle size={16} /> Volver
          </CButton>
          <CButton
            className="d-flex align-items-center gap-2 font-poppins btn-primary-add "
            type="submit"
            disabled={saving}
          >
            {saving ? <CSpinner size="sm" /> : <Save size={16} />} Guardar
          </CButton>
        </div>
      </CForm>
    </CCard>
  )
}

export default Edit
