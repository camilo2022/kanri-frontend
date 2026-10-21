import api from '../../../API/api'
import { getConfig } from '../../../axiosConfig'
import { useState, useMemo, useEffect } from 'react'
import {
  CCard,
  CFormInput,
  CCol,
  CButton,
  CForm,
  CFormFeedback,
  CFormLabel,
  CRow,
  CFormSelect,
  CProgressBar,
  CProgress,
} from '@coreui/react'
import { IoMdArrowDropright } from 'react-icons/io'
import {
  Save,
  ArrowLeftCircle,
  BadgeCheck,
  BadgeAlert,
  ListChecks,
  Wrench,
  RotateCcw,
  Settings2,
} from 'lucide-react'
import { Toast } from '@/components/Toast'
import Swal from 'sweetalert2'
import LoadingForm from '@/components/LoadingForm'

const SelectField = ({
  label,
  icon: Icon,
  name,
  value,
  onChange,
  options,
  error,
  validated,
  disabled,
  placeholder,
  rightElement,
}) => (
  <div className="mb-2">
    <div className="d-flex align-items-center justify-content-between mb-1">
      <CFormLabel className="d-flex gap-2 font-inter align-items-center mb-0">
        {Icon && <Icon size={15} />} {label}
      </CFormLabel>
      {rightElement}
    </div>
    <CFormSelect
      name={name}
      value={value}
      onChange={onChange}
      disabled={disabled}
      invalid={!!error}
      valid={!error && value !== '' && validated}
      className="font-montserrat input-custom border-1"
      style={{ borderRadius: '8px' }}
    >
      <option value="">{placeholder ?? 'Seleccione una opción'}</option>
      {options.map((o) => (
        <option key={o.id} value={o.id}>
          {o.name}
        </option>
      ))}
    </CFormSelect>
    <CFormFeedback invalid>
      {error?.map((msg, i) => (
        <div key={i} className="d-flex align-items-center gap-1 mt-1">
          <BadgeAlert size={13} />
          <small className="font-inter" style={{ whiteSpace: 'pre-line' }}>
            {msg}
          </small>
        </div>
      ))}
    </CFormFeedback>
    <CFormFeedback valid>
      <div className="d-flex align-items-center gap-1 mt-1 text-success">
        <BadgeCheck size={13} />
        <small className="font-inter">Dato Válido</small>
      </div>
    </CFormFeedback>
  </div>
)

const Edit = ({ rule, onChangeView, onSubmit, errors, processes, item, models }) => {
  const [validated, setValidated] = useState(false)
  const [formData, setFormData] = useState({
    name: '',
    process: '',
    subprocess: '',
    operation: '',
    people: '',
    time: '',
    time_unit: 'seg',
  })

  const [productData, setProductData] = useState({})
  const [catalogs, setCatalogs] = useState({})
  const [lockedBy, setLockedBy] = useState({})
  const [initialized, setInitialized] = useState(false)
  const [nameTouched, setNameTouched] = useState(false)

  const isInvalidTime = !!errors?.['settings.time'] || !!errors?.['settings.time_unit']
  const isValidTime =
    !isInvalidTime && formData.time !== '' && formData.time_unit !== '' && validated

  const productFields = useMemo(() => {
    return Object.entries(item?.settings?.weights ?? {})
      .filter(([key]) => models?.[key])
      .sort(([, a], [, b]) => a - b)
      .map(([key]) => ({
        key,
        weight: (item?.settings?.weights ?? {})?.[key] ?? 1,
        ...models[key],
      }))
  }, [item?.settings?.weights, models])

  const pointsCalculated = useMemo(() => {
    const totalPossiblePoints = productFields.reduce((acc, f) => acc + (f.weight || 1), 0)
    const currentPoints = productFields.reduce((acc, f) => {
      return productData[f.key] ? acc + (f.weight || 1) : acc
    }, 0)
    const percentage =
      totalPossiblePoints > 0 ? Math.round((currentPoints / totalPossiblePoints) * 100) : 0

    return { currentPoints, totalPossiblePoints, percentage }
  }, [productFields, productData])

  const getDescendants = (parentKey) =>
    productFields
      .filter((f) => f.param === parentKey)
      .flatMap((f) => [f.key, ...getDescendants(f.key)])

  const toOptions = (key, list) =>
    (list ?? []).map((row) => ({
      id: row['id'],
      name: dataGet(models[key].option ?? 'name', row, '', ' - '),
      raw: row,
    }))

  const relations = useMemo(() => {
    const keys = productFields.map((f) => f.key)
    return Object.fromEntries(
      Object.entries(catalogs).map(([key, options]) => [
        key,
        keys.filter(
          (other) =>
            other !== key &&
            other !== models[key]?.param &&
            options.some((o) => o.raw?.[other] != null || o.raw?.[`${other}_id`] != null),
        ),
      ]),
    )
  }, [catalogs, productFields, models])

  useEffect(() => {
    if (!initialized) return

    const next_locked = {}
    Object.entries(relations).forEach(([key, others]) => {
      const row = catalogs[key]?.find((o) => String(o.id) === String(productData[key]))?.raw
      if (!row) return

      others.forEach((other) => {
        const related_value = getRelatedValue(row, other)
        if (related_value != null && String(related_value) === String(productData[other])) {
          next_locked[other] = key
        }
      })
    })

    setLockedBy(next_locked)
  }, [initialized, relations])

  const loadCatalog = async (key, parentValue = null) => {
    try {
      let url = models[key].url
      if (parentValue) url = url.replace(/\{[^}]+\}/, parentValue)
      const { data } = await api.get(url, { ...getConfig() })
      const list = Array.isArray(data.data) ? data.data : Object.values(data.data ?? {})[0]
      setCatalogs((prev) => ({ ...prev, [key]: toOptions(key, list) }))
    } catch (error) {
      Toast.fire({ icon: 'error', title: `No se pudo cargar ${models[key].label}` })
    }
  }

  const dataGet = (path, data, defaultValue = undefined, separator = ' ') => {
    const getSingleValue = (singlePath) => {
      if (!singlePath) return undefined
      return singlePath
        .replace(/\[(\w+)\]/g, '.$1')
        .replace(/^\./, '')
        .split('.')
        .reduce((acc, key) => (acc === null || acc === undefined ? undefined : acc[key]), data)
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
    productFields.filter((f) => !f.param).forEach((f) => loadCatalog(f.key))
  }, [productFields])

  const handleProductChange = (key) => (e) => {
    const { value } = e.target
    const row = catalogs[key]?.find((o) => String(o.id) === String(value))?.raw

    const autos = {}
    if (row) {
      ;(relations[key] ?? []).forEach((other) => {
        const v = getRelatedValue(row, other)
        if (v != null) autos[other] = String(v)
      })
    }

    const released = Object.keys(lockedBy).filter((k) => lockedBy[k] === key && !(k in autos))
    const changed = [key, ...Object.keys(autos), ...released]
    const toClear = [...released, ...changed.flatMap(getDescendants)]

    setProductData((prev) => {
      const next = { ...prev }
      toClear.forEach((c) => (next[c] = ''))
      next[key] = value
      Object.assign(next, autos)
      return next
    })

    setLockedBy((prev) => {
      const next = Object.fromEntries(Object.entries(prev).filter(([, by]) => by !== key))
      Object.keys(autos).forEach((k) => (next[k] = key))
      return next
    })

    setCatalogs((prev) => {
      const next = { ...prev }
      changed.flatMap(getDescendants).forEach((c) => delete next[c])
      return next
    })

    const loadChildren = (k, v) =>
      v && productFields.filter((f) => f.param === k).forEach((f) => loadCatalog(f.key, v))
    loadChildren(key, value)
    Object.entries(autos).forEach(([k, v]) => loadChildren(k, v))
  }

  const scope_fields = useMemo(
    () =>
      (item?.settings?.scope ?? [])
        .filter((s) => models?.[s.key])
        .map((s) => ({ ...models[s.key], ...s })),
    [item?.settings?.scope, models],
  )

  useEffect(() => {
    if (!rule || !models || initialized) return

    const get_id = (key) => ((rule ?? {})?.[key]?.id != null ? String((rule ?? {})?.[key].id) : '')

    setFormData({
      name: rule.name ?? '',
      ...Object.fromEntries(scope_fields.map((f) => [f.key, get_id(f.key)])),
      people: rule.settings?.people ?? '',
      time: rule.settings?.time ?? '',
      time_unit: rule.settings?.time_unit ?? 'seconds',
    })

    setProductData(Object.fromEntries(productFields.map((f) => [f.key, get_id(f.key)])))

    productFields
      .filter((f) => f.param && get_id(f.param))
      .forEach((f) => loadCatalog(f.key, get_id(f.param)))

    setInitialized(true)
  }, [rule, models, scope_fields, productFields, initialized])

  const scope_options = useMemo(() => {
    const result = {}
    let parent_row = null

    scope_fields.forEach((field, index) => {
      const list = index === 0 ? (processes ?? []) : (parent_row?.[field.nested] ?? [])
      result[field.key] = list
      parent_row = list.find((o) => String(o.id) === String(formData[field.key])) ?? null
    })

    return result
  }, [scope_fields, processes, formData])

  const handleScopeChange = (key) => (e) => {
    const { value } = e.target
    const index = scope_fields.findIndex((f) => f.key === key)
    const next_keys = scope_fields.slice(index + 1).map((f) => f.key)

    setFormData((prev) => {
      const next = { ...prev, [key]: value }
      next_keys.forEach((k) => (next[k] = ''))

      if (index === 0) {
        const selected_row = scope_options[key]?.find((o) => String(o.id) === String(value))
        next.people = selected_row?.settings?.productivity_measurement === 'units' ? 1 : 0
      }

      return next
    })
  }

  const suggestedName = useMemo(() => {
    if(rule) return rule.name

    const find_name = (list, id) => list?.find((o) => String(o.id) === String(id))?.name

    const where_part = scope_fields
      .map((f) => find_name(scope_options[f.key], formData[f.key]))
      .filter(Boolean)
      .join(' · ')

    const product_parts = productFields
      .map((f) => {
        const option_name = find_name(catalogs[f.key], productData[f.key])
        return option_name ? `${f.short ?? f.key.slice(0, 2)} ${option_name}` : null
      })
      .filter(Boolean)

    return [where_part, ...product_parts].filter(Boolean).join(' · ').toUpperCase()
  }, [
    scope_fields,
    scope_options,
    formData,
    formData.operation,
    productFields,
    catalogs,
    productData,
  ])

  useEffect(() => {
    if (!nameTouched) setFormData((prev) => ({ ...prev, name: suggestedName }))
  }, [suggestedName, nameTouched])

  const handleNameChange = (e) => {
    setNameTouched(true)
    handleChange(e)
  }

  const handleSelectChange = (e) => {
    const { name, value } = e.target
    setFormData((prev) => ({ ...prev, [name]: value }))
  }

  const handleChange = (e) => {
    const { name, value } = e.target
    setFormData((prev) => ({
      ...prev,
      [name]: value.toUpperCase(),
    }))
  }

  const handleSubmit = async (event) => {
    event.preventDefault()
    Swal.fire({
      title: 'Editar Regla',
      html: `<div style="font-size:14px">
              Se actualizará la información de la regla en el sistema.<br/>
              <strong>¿Deseas continuar?</strong>
            </div>`,
      icon: 'question',
      showCancelButton: true,
      confirmButtonColor: '#0934a8',
      cancelButtonColor: '#d33',
      confirmButtonText: 'Sí, actualizar',
      cancelButtonText: 'Cancelar',
    }).then(async (result) => {
      if (result.isConfirmed) {
        try {
          const relations = Object.fromEntries(
            Object.entries({
              ...Object.fromEntries(scope_fields.map((f) => [f.key, formData[f.key]])),
              ...productData,
            }).filter(([, value]) => value !== '' && value != null),
          )

          const settings = Object.fromEntries(
            Object.entries({
              people: Number(formData.people),
              time: Number(formData.time),
              time_unit: formData.time_unit,
            }).filter(([key, value]) => value !== ''),
          )

          const inf = {
            name: formData.name,
            relations,
            settings,
          }

          const response = await onSubmit(rule.id, inf)

          setValidated(true)
          Toast.fire({
            icon: 'success',
            title: response.message,
          })
          setTimeout(() => {
            setFormData({
              name: '',
              description: '',
              code: '',
            })
            onChangeView({ name: 'list', title: 'Listar Tipos de Trasero' })
          }, 2510)
        } catch (error) {
          setValidated(true)

          const errors_data = error?.errors ?? error?.response?.data?.errors ?? {}
          const error_keys = Object.keys(errors_data)
          const only_signature = error_keys.length === 1 && error_keys[0] === 'signature'

          Toast.fire({
            icon: 'error',
            title: only_signature ? errors_data.signature[0] : 'Acción cancelada',
          })
        }
      } else {
        Toast.fire({
          icon: 'error',
          title: 'Acción cancelada',
        })
      }
    })
  }

  const getRelatedValue = (row, key) => {
    if (Array.isArray(row?.[key])) return row?.[key].length === 1 ? row?.[key][0]?.id : null
    if (row?.[key] && typeof row?.[key] === 'object') return row?.[key].id
    return row?.[`${key}_id`] ?? null
  }

  if (!rule || !processes || !item) {
    return (
      <LoadingForm
        title="Cargando formulario"
        subtitle="Un momento mientras se carga la información..."
        height="400px"
      />
    )
  }

  return (
    <CForm onSubmit={handleSubmit}>
      <CCard
        className="mb-4 p-4 shadow-sm border-0 animate-fade-in"
        style={{ borderRadius: '12px' }}
      >
        <div className="d-flex align-items-center justify-content-between mb-4 pb-2">
          <div className="d-flex align-items-center gap-2">
            <IoMdArrowDropright style={{ color: '#C21111' }} size={35} />
            <div>
              <h5 className="fw-bold mb-0 font-montserrat" style={{ color: '#1a202c' }}>
                Editar Regla
              </h5>
              <small className="text-muted font-inter">
                Define el alcance, productos asignados y tiempos de ejecución
              </small>
            </div>
          </div>
        </div>

        <CCol md={12} className="mb-5">
          <div
            className="position-relative py-3 px-4 border rounded-3"
            style={{ borderColor: '#e2e8f0' }}
          >
            <div
              className="position-absolute bg-white px-2 py-1 d-flex align-items-center gap-2 fw-bold font-montserrat"
              style={{
                top: '-14px',
                left: '20px',
                fontSize: '0.8rem',
                letterSpacing: '0.5px',
                color: '#0934a8',
              }}
            >
              <ListChecks size={14} /> ¿DÓNDE APLICA?
            </div>
            <CRow className="gx-3 gy-3">
              {scope_fields.map((field, index) => {
                const parent_field = scope_fields[index - 1]
                const waiting = parent_field && !formData[parent_field.key]
                const options = scope_options[field.key] ?? []

                return (
                  <CCol md={12 / Math.min(scope_fields.length, 3) || 4} key={field.key}>
                    <SelectField
                      label={field.label}
                      icon={ListChecks}
                      name={field.key}
                      value={formData[field.key] ?? ''}
                      onChange={handleScopeChange(field.key)}
                      options={options}
                      disabled={waiting || (!!parent_field && options.length === 0)}
                      placeholder={
                        waiting
                          ? `Primero elige ${parent_field.label.toLowerCase()}`
                          : parent_field && options.length === 0
                            ? `Sin ${field.label.toLowerCase()}`
                            : undefined
                      }
                      error={errors?.[`relations.${field.key}`]}
                      validated={validated}
                      rightElement={
                        !field.required && (
                          <span
                            className="badge bg-secondary bg-opacity-10 text-dark font-inter"
                            style={{ fontSize: '0.68rem' }}
                          >
                            Opcional
                          </span>
                        )
                      }
                    />
                  </CCol>
                )
              })}
            </CRow>
          </div>
        </CCol>

        <CCol md={12} className="mb-5">
          <div
            className="position-relative p-4 border rounded-3"
            style={{ borderColor: '#e2e8f0' }}
          >
            <div
              className="position-absolute bg-white px-2 py-1 d-flex align-items-center gap-2 fw-bold font-montserrat"
              style={{
                top: '-14px',
                left: '20px',
                fontSize: '0.8rem',
                letterSpacing: '0.5px',
                color: '#0934a8',
              }}
            >
              <Wrench size={14} /> ¿PARA QUÉ PRODUCTOS?
            </div>

            <div
              className="position-absolute bg-white px-3 py-2 border rounded-3 d-flex align-items-center gap-2 font-montserrat shadow-sm"
              style={{
                top: '-30px',
                right: '20px',
                fontSize: '0.75rem',
                minWidth: '220px',
              }}
            >
              <div className="w-100">
                <div className="d-flex justify-content-between align-items-center gap-2 mb-1">
                  <span className="text-secondary fw-bold" style={{ fontSize: '0.7rem' }}>
                    {pointsCalculated.currentPoints} / {pointsCalculated.totalPossiblePoints} pts
                  </span>
                  <span
                    className="badge bg-primary bg-opacity-10 text-primary fw-bold"
                    style={{ fontSize: '0.68rem' }}
                  >
                    {pointsCalculated.percentage}%
                  </span>
                </div>
                <CProgress height={5} className="rounded-pill">
                  <CProgressBar
                    value={pointsCalculated.percentage}
                    color={pointsCalculated.percentage === 100 ? 'success' : 'primary'}
                    animated={pointsCalculated.percentage > 0 && pointsCalculated.percentage < 100}
                  />
                </CProgress>
              </div>
            </div>

            <CRow className="gx-3 gy-3">
              {productFields.map((f) => {
                const lockedFrom = lockedBy[f.key]
                const waiting = f.param && !productData[f.param]
                const isSelected = !!productData[f.key]

                return (
                  <CCol md={4} key={f.key}>
                    <SelectField
                      label={f.label}
                      icon={Wrench}
                      name={f.key}
                      value={productData[f.key] ?? ''}
                      onChange={handleProductChange(f.key)}
                      options={catalogs[f.key] ?? []}
                      disabled={waiting || !!lockedFrom}
                      placeholder={waiting ? `Primero elige ${models[f.param]?.label}` : undefined}
                      error={errors?.[`relations.${f.key}`]}
                      validated={validated}
                      rightElement={
                        <div className="d-flex gap-1">
                          <span
                            className={`badge font-inter ${
                              isSelected
                                ? 'bg-success text-white fw-semibold'
                                : 'bg-secondary bg-opacity-10 text-dark'
                            }`}
                            style={{ fontSize: '0.7rem' }}
                          >
                            +{f.weight || 1} {f.weight === 1 ? 'punto' : 'puntos'}
                          </span>
                        </div>
                      }
                    />
                  </CCol>
                )
              })}
            </CRow>
          </div>
        </CCol>

        <CCol md={12} className="mb-4">
          <div
            className="position-relative py-3 px-4 border rounded-3"
            style={{ borderColor: '#e2e8f0' }}
          >
            <div
              className="position-absolute bg-white px-2 py-1 d-flex align-items-center gap-2 fw-bold font-montserrat"
              style={{
                top: '-14px',
                left: '20px',
                fontSize: '0.8rem',
                letterSpacing: '0.5px',
                color: '#0934a8',
              }}
            >
              <Settings2 size={14} /> ¿CUÁNTO SE NECESITA?
            </div>
            <CRow className="gx-3 gy-3">
              <CCol md={3}>
                <div className="mb-2">
                  <CFormLabel className="d-flex gap-2 font-inter align-items-center mb-1">
                    <Settings2 size={14} /> N.º de personas
                  </CFormLabel>
                  <CFormInput
                    type="number"
                    min={1}
                    name="people"
                    value={formData.people}
                    onChange={handleSelectChange}
                    invalid={!!errors?.['settings.people']}
                    valid={!errors?.['settings.people'] && validated}
                    className="font-montserrat input-custom border-1"
                    style={{ borderRadius: '8px' }}
                    disabled={
                      processes?.find((item) => item.id === Number(formData.process || 0))?.settings
                        ?.productivity_measurement === 'units' || false
                    }
                  />
                  <CFormFeedback invalid>
                    {errors?.['settings.people']?.map((msg, i) => (
                      <div key={i} className="d-flex align-items-center gap-1 mt-1">
                        <BadgeAlert size={13} />
                        <small className="font-inter" style={{ whiteSpace: 'pre-line' }}>
                          {msg}
                        </small>
                      </div>
                    ))}
                  </CFormFeedback>
                  <CFormFeedback valid>
                    <div className="d-flex align-items-center gap-1 mt-1 text-success">
                      <BadgeCheck size={13} />
                      <small className="font-inter">Dato Válido</small>
                    </div>
                  </CFormFeedback>
                </div>
              </CCol>
              <CCol md={3}>
                <div className="mb-2">
                  <CFormLabel className="d-flex gap-2 font-inter align-items-center mb-1">
                    <Settings2 size={14} /> Tiempo de Ciclo
                  </CFormLabel>

                  <div
                    className="d-flex gap-1 rounded-3"
                    style={{
                      borderRadius: '8px',
                      border: isInvalidTime
                        ? '1px solid #dc3545'
                        : isValidTime
                          ? ' 1px solid #198754'
                          : '1px solid #dbdfe6',
                    }}
                  >
                    <CFormInput
                      type="number"
                      min={0}
                      step="any"
                      name="time"
                      value={formData.time}
                      onChange={handleSelectChange}
                      invalid={!!errors?.['settings.time'] || !!errors?.['settings.time_unit']}
                      valid={
                        !errors?.['settings.time'] && !errors?.['settings.time_unit'] && validated
                      }
                      className="font-montserrat input-custom border-0 bg-transparent shadow-none"
                      placeholder="0"
                    />
                    <div
                      className="d-flex bg-light rounded-2 p-1 border align-items-center me-1 my-auto"
                      style={{ borderRadius: '6px', height: '28px' }}
                    >
                      <button
                        type="button"
                        className={`btn btn-sm px-2 py-0 font-inter fw-bold border-0 transition-all d-flex align-items-center ${
                          formData.time_unit === 'seg'
                            ? 'bg-primary text-white shadow-sm'
                            : 'text-muted bg-transparent'
                        }`}
                        style={{ fontSize: '0.68rem', borderRadius: '4px', height: '20px' }}
                        onClick={() =>
                          handleSelectChange({ target: { name: 'time_unit', value: 'seg' } })
                        }
                      >
                        Seg
                      </button>
                      <button
                        type="button"
                        className={`btn btn-sm px-2 py-0 font-inter fw-bold border-0 transition-all d-flex align-items-center ${
                          formData.time_unit === 'min'
                            ? 'bg-primary text-white shadow-sm'
                            : 'text-muted bg-transparent'
                        }`}
                        style={{ fontSize: '0.68rem', borderRadius: '4px', height: '20px' }}
                        onClick={() =>
                          handleSelectChange({ target: { name: 'time_unit', value: 'min' } })
                        }
                      >
                        Min
                      </button>
                    </div>
                  </div>
                  {isInvalidTime ? (
                    <div className="text-danger mt-1">
                      {[errors?.['settings.time'], errors?.['settings.time_unit']]
                        .flatMap((error) => (error ? (Array.isArray(error) ? error : [error]) : []))
                        .map((msg, i) => (
                          <div key={i} className="d-flex align-items-center gap-1">
                            <BadgeAlert size={13} />
                            <span
                              className="font-inter"
                              style={{ whiteSpace: 'pre-line', fontSize: ' 0.77rem ' }}
                            >
                              {msg}
                            </span>
                          </div>
                        ))}
                    </div>
                  ) : isValidTime ? (
                    <div className="text-success mt-1 d-flex align-items-center gap-1">
                      <BadgeCheck size={13} />
                      <span
                        className="font-inter"
                        style={{ whiteSpace: 'pre-line', fontSize: ' 0.77rem ' }}
                      >
                        Dato válido
                      </span>
                    </div>
                  ) : null}
                </div>
              </CCol>
              <CCol md={6}>
                <div className="mb-2">
                  <CFormLabel className="d-flex gap-2 font-inter align-items-center mb-1">
                    <Settings2 size={14} /> Nombre generado
                  </CFormLabel>

                  <div className="d-flex gap-2">
                    <CFormInput
                      name="name"
                      value={formData.name}
                      onChange={handleNameChange}
                      placeholder="-"
                      invalid={!!errors?.name}
                      valid={!errors?.name && validated}
                      className="font-montserrat input-custom border-1 text-uppercase"
                      style={{ borderRadius: '8px' }}
                    />

                    {nameTouched && (
                      <CButton
                        color="light"
                        className="border d-flex align-items-center"
                        title="Restablecer al nombre sugerido por el sistema"
                        onClick={() => setNameTouched(false)}
                        style={{ borderRadius: '8px' }}
                      >
                        <RotateCcw size={15} />
                      </CButton>
                    )}
                  </div>

                  {errors?.name ? (
                    <div className="text-danger mt-1">
                      {(Array.isArray(errors.name) ? errors.name : [errors.name]).map((msg, i) => (
                        <div key={i} className="d-flex align-items-center gap-1">
                          <BadgeAlert size={13} />
                          <span
                            className="font-inter"
                            style={{ whiteSpace: 'pre-line', fontSize: ' 0.77rem ' }}
                          >
                            {msg}
                          </span>
                        </div>
                      ))}
                    </div>
                  ) : validated ? (
                    <div className="text-success mt-1 d-flex align-items-center gap-1">
                      <BadgeCheck size={13} />
                      <span
                        className="font-inter"
                        style={{ whiteSpace: 'pre-line', fontSize: ' 0.77rem ' }}
                      >
                        Dato válido
                      </span>
                    </div>
                  ) : null}
                </div>
              </CCol>
            </CRow>
          </div>
        </CCol>

        <div className="d-flex justify-content-between align-items-center mt-2">
          <CButton
            className="d-flex align-items-center gap-2 font-poppins btn-primary-revolve me-2"
            onClick={() => {
              onChangeView({ name: 'list', title: 'Listar Reglas' })
            }}
          >
            <ArrowLeftCircle size={16} /> Volver
          </CButton>
          <CButton
            className="d-flex align-items-center gap-2 font-poppins btn-primary-add "
            type="submit"
          >
            <Save size={16} /> Guardar
          </CButton>
        </div>
      </CCard>
    </CForm>
  )
}

export default Edit
