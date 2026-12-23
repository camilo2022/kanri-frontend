import { useState, useMemo, useEffect } from 'react'
import { confirmLeave } from '@/components/ConfirmDialog'
import {
  CCard,
  CFormTextarea,
  CCol,
  CButton,
  CForm,
  CFormFeedback,
  CFormLabel,
  CRow,
  CProgressBar,
  CProgress,
  CSpinner,
} from '@coreui/react'
import Select from 'react-select'
import { getSelectStyles } from '@/components/StyleManagementCollection'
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
import RuleCapacitiesField, {
  capacitiesFromSettings,
  emptyCapacity,
} from '@/components/RuleCapacitiesField'
import LoadingForm from '@/components/LoadingForm'
import { useSelector } from 'react-redux'
import noOptions from '@/utils/noOptions'
import { customFilterOption } from '@/utils/filterOption'
import { notifyHiddenError } from '@/utils/notifyHiddenError'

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
  required,
}) => {
  const selectOptions = options.map((o) => ({ value: o.id, label: o.name }))
  const isInvalid = !!error
  const isValid = !error && value !== '' && validated

  return (
    <div className="mb-2">
      <div className="d-flex align-items-center justify-content-between mb-1">
        <CFormLabel className="d-flex gap-2 font-inter align-items-center mb-0">
          {Icon && <Icon size={15} />} {label}
          {required && <span className="required-mark">*</span>}
        </CFormLabel>
        {rightElement}
      </div>
      <Select
        noOptionsMessage={noOptions('opciones')}
        name={name}
        value={selectOptions.find((opt) => String(opt.value) === String(value)) ?? null}
        onChange={(selected) =>
          onChange({ target: { name, value: selected ? String(selected.value) : '' } })
        }
        options={selectOptions}
        isDisabled={disabled}
        isClearable
        isSearchable
        filterOption={customFilterOption}
        className="w-100 font-montserrat"
        placeholder={placeholder ?? 'Seleccione una opción'}
        menuPortalTarget={document.body}
        menuPosition="fixed"
        styles={getSelectStyles({ isInvalid, isValid })}
      />
      <CFormFeedback invalid className={isInvalid ? 'd-block' : 'd-none'}>
        {error?.map((msg, i) => (
          <div key={i} className="d-flex align-items-center gap-1 mt-1">
            <BadgeAlert size={13} />
            <small className="font-inter ws-pre-line">{msg}</small>
          </div>
        ))}
      </CFormFeedback>
      <CFormFeedback valid className={isValid ? 'd-block' : 'd-none'}>
        <div className="d-flex align-items-center gap-1 mt-1 text-success">
          <BadgeCheck size={13} />
          <small className="font-inter">Dato válido</small>
        </div>
      </CFormFeedback>
    </div>
  )
}

const measurementOf = (processes, scope) => {
  const process = processes?.find((item) => item.id === Number(scope.process || 0))
  const subprocess = process?.subprocesses?.find(
    (item) => item.id === Number(scope.subprocess || 0),
  )
  const operation = subprocess?.operations?.find((item) => item.id === Number(scope.operation || 0))
  return (
    operation?.settings?.productivity_measurement ||
    subprocess?.settings?.productivity_measurement ||
    process?.settings?.productivity_measurement
  )
}

const Edit = ({ fetchCatalog, rule, onChangeView, onSubmit, errors, processes, item, models }) => {
  const saving = useSelector((state) => state.saving)
  const [validated, setValidated] = useState(false)
  const [sentData, setSentData] = useState(null)
  const [submitCount, setSubmitCount] = useState(0)
  const isChanged = (key) =>
    !!sentData &&
    String(key)
      .split('.')
      .some((part) => part in formData && formData[part] !== sentData[part])
  const errorsOf = (key) => (isChanged(key) ? undefined : errors?.[key])
  const showValid = (key) => validated && !isChanged(key)
  const [formData, setFormData] = useState({
    name: '',
    process: '',
    subprocess: '',
    operation: '',
    capacities: [emptyCapacity],
  })

  const [productData, setProductData] = useState({})
  const [catalogs, setCatalogs] = useState({})
  const [lockedBy, setLockedBy] = useState({})
  const [initialized, setInitialized] = useState(false)
  const [catalogsReady, setCatalogsReady] = useState(false)
  const [nameTouched, setNameTouched] = useState(false)

  const byLots = measurementOf(processes, formData) === 'lots'

  const productFields = useMemo(() => {
    const weights = item?.settings?.weights ?? {}
    const scope_keys = (item?.settings?.scope ?? []).map((s) => s.key)

    const weighted = Object.entries(weights)
      .filter(([key]) => models?.[key])
      .sort(([, a], [, b]) => a - b)
      .map(([key]) => ({ key, weight: weights[key] ?? 1, ...models[key] }))

    const unweighted = Object.keys(models ?? {})
      .filter((key) => !(key in weights) && !scope_keys.includes(key) && rule?.[key]?.id != null)
      .map((key) => ({ key, weight: 0, ...models[key] }))

    return [...weighted, ...unweighted]
  }, [item?.settings?.weights, item?.settings?.scope, models, rule])

  const optionsOf = (field) => {
    const list = catalogs[field.key] ?? []
    const saved = rule?.[field.key]

    return saved?.id != null && !list.some((o) => String(o.id) === String(saved.id))
      ? [...list, { id: saved.id, name: dataGet(field.option ?? 'name', saved, '', ' - ') }]
      : list
  }

  const pointsCalculated = useMemo(() => {
    const totalPossiblePoints = productFields.reduce((acc, f) => acc + (f.weight ?? 1), 0)
    const currentPoints = productFields.reduce((acc, f) => {
      return productData[f.key] ? acc + (f.weight ?? 1) : acc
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
      const data = await fetchCatalog(url)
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
      capacities: capacitiesFromSettings(rule.settings),
    })

    setProductData(Object.fromEntries(productFields.map((f) => [f.key, get_id(f.key)])))

    Promise.allSettled([
      ...productFields.filter((f) => !f.param).map((f) => loadCatalog(f.key)),
      ...productFields
        .filter((f) => f.param && get_id(f.param))
        .map((f) => loadCatalog(f.key, get_id(f.param))),
    ]).then(() => setCatalogsReady(true))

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

      next.capacities =
        measurementOf(processes, next) === 'lots'
          ? prev.capacities
          : [{ ...(prev.capacities?.[0] ?? emptyCapacity), people: 1 }]

      return next
    })
  }

  const suggestedName = useMemo(() => {
    if (rule) return rule.name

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
    handleChange({
      target: { name: e.target.name, value: e.target.value.replace(/\s*[\r\n]+\s*/g, ' ') },
    })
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
    setSubmitCount((count) => count + 1)
    if (!hasChanges) {
      Toast.fire({ icon: 'info', title: 'No hay cambios para guardar' })
      return
    }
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
          const current = {
            ...Object.fromEntries(scope_fields.map((f) => [f.key, formData[f.key]])),
            ...productData,
          }
          const relations = Object.fromEntries(
            Object.entries(current)
              .filter(([key, value]) => String(value ?? '') !== String(rule?.[key]?.id ?? ''))
              .map(([key, value]) => [key, value === '' || value == null ? null : value]),
          )

          const settings = {
            capacities: formData.capacities.map((capacity) => ({
              people: byLots ? Number(capacity.people) : 1,
              time: Number(capacity.time),
              time_unit: capacity.time_unit,
            })),
          }

          const capacitiesKey = (capacities) =>
            JSON.stringify(
              capacities
                .map((capacity) => ({
                  people: Number(capacity.people),
                  time: Number(capacity.time),
                  time_unit: capacity.time_unit,
                }))
                .sort((a, b) => a.people - b.people),
            )
          const inf = {}
          if (formData.name !== rule.name) inf.name = formData.name
          if (Object.keys(relations).length) inf.relations = relations
          if (
            capacitiesKey(settings.capacities) !==
            capacitiesKey(capacitiesFromSettings(rule.settings))
          ) {
            inf.settings = settings
          }

          const response = await onSubmit(rule.id, inf)

          setValidated(true)
          Toast.fire({
            icon: 'success',
            title: response.message,
          })
          setFormData({
            name: '',
            description: '',
            code: '',
          })
          onChangeView({ name: 'list', title: 'Listar Reglas' })
        } catch (error) {
          if (error?.offline) return
          if (error.errors?.fields) {
            Toast.fire({
              icon: 'info',
              title: error.errors.fields[0],
            })
            return
          }
          notifyHiddenError(error.errors, ['relations.', 'name'])
          setSentData(formData)
          setValidated(true)

          const errors_data = error?.errors ?? error?.response?.data?.errors ?? {}
          const error_keys = Object.keys(errors_data)
          const only_signature = error_keys.length === 1 && error_keys[0] === 'signature'

          if (only_signature) {
            Toast.fire({ icon: 'error', title: errors_data.signature[0] })
          } else if (error_keys.length === 0) {
            Toast.fire({ icon: 'error', title: error?.message ?? 'No se pudo guardar la regla' })
          }
        }
      } else {
        Toast.fire({
          icon: 'info',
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

  const capacitiesKey = (capacities) =>
    JSON.stringify(
      capacities
        .map((capacity) => ({
          people: Number(capacity.people),
          time: Number(capacity.time),
          time_unit: capacity.time_unit,
        }))
        .sort((a, b) => a.people - b.people),
    )
  const hasChanges =
    !!rule &&
    initialized &&
    (formData.name !== rule.name ||
      Object.entries({
        ...Object.fromEntries(scope_fields.map((f) => [f.key, formData[f.key]])),
        ...productData,
      }).some(([key, value]) => String(value ?? '') !== String(rule?.[key]?.id ?? '')) ||
      capacitiesKey(
        formData.capacities.map((capacity) => ({
          people: byLots ? Number(capacity.people) : 1,
          time: Number(capacity.time),
          time_unit: capacity.time_unit,
        })),
      ) !== capacitiesKey(capacitiesFromSettings(rule.settings)))

  if (!rule || !Array.isArray(processes) || !item || !catalogsReady) {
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
      <CCard className="mb-4 p-3 p-md-4 shadow-sm border-0 animate-fade-in rounded-12">
        <div className="d-flex flex-wrap align-items-center justify-content-between gap-2 mb-4 pb-2">
          <div className="d-flex align-items-center gap-2">
            <IoMdArrowDropright className="text-kanri-red" size={35} />
            <div>
              <h5 className="fw-bold mb-0 font-montserrat text-kanri-strong">Editar Regla</h5>
              <small className="text-muted font-inter">
                Define el alcance, productos asignados y tiempos de ejecución
              </small>
            </div>
          </div>
        </div>

        <CCol md={12} className="mb-5">
          <div className="position-relative py-3 px-3 px-md-4 border rounded-3 border-kanri">
            <div className="position-absolute bg-white px-2 py-1 d-flex align-items-center gap-2 fw-bold font-montserrat section-legend-pos-lg fs-xs tracking-wide text-kanri-accent">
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
                      error={errorsOf(`relations.${field.key}`)}
                      required={!!field.required}
                      validated={validated}
                      rightElement={
                        !field.required && (
                          <span className="badge bg-secondary bg-opacity-10 text-dark font-inter fs-2xs">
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
          <div className="position-relative p-3 p-md-4 border rounded-3 border-kanri">
            <div className="position-absolute bg-white px-2 py-1 d-flex align-items-center gap-2 fw-bold font-montserrat section-legend-pos-lg fs-xs tracking-wide text-kanri-accent">
              <Wrench size={14} /> ¿PARA QUÉ PRODUCTOS?
            </div>

            <div
              className="rule-points-box bg-white px-3 py-2 border rounded-3 d-flex align-items-center gap-2 font-montserrat shadow-sm fs-xs"
              style={{ top: '-30px', right: '20px', minWidth: '220px' }}
            >
              <div className="w-100">
                <div className="d-flex justify-content-between align-items-center gap-2 mb-1">
                  <span className="text-secondary fw-bold fs-xs">
                    {pointsCalculated.currentPoints} / {pointsCalculated.totalPossiblePoints} pts
                  </span>
                  <span className="badge bg-primary bg-opacity-10 text-primary fw-bold fs-2xs">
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
                const waiting = f.param && !productData[f.param] && !productData[f.key]
                const isSelected = !!productData[f.key]

                return (
                  <CCol md={4} key={f.key}>
                    <SelectField
                      label={f.label}
                      icon={Wrench}
                      name={f.key}
                      value={productData[f.key] ?? ''}
                      onChange={handleProductChange(f.key)}
                      options={optionsOf(f)}
                      disabled={waiting || !!lockedFrom}
                      placeholder={waiting ? `Primero elige ${models[f.param]?.label}` : undefined}
                      error={errorsOf(`relations.${f.key}`)}
                      validated={validated}
                      rightElement={
                        <div className="d-flex gap-1">
                          <span
                            className={`fs-xs badge font-inter ${
                              isSelected
                                ? 'bg-success text-white fw-semibold'
                                : 'bg-secondary bg-opacity-10 text-dark'
                            }`}
                          >
                            +{f.weight ?? 1} {f.weight === 1 ? 'punto' : 'puntos'}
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
          <div className="position-relative py-3 px-3 px-md-4 border rounded-3 border-kanri">
            <div className="position-absolute bg-white px-2 py-1 d-flex align-items-center gap-2 fw-bold font-montserrat section-legend-pos-lg fs-xs tracking-wide text-kanri-accent">
              <Settings2 size={14} /> ¿CUÁNTO SE NECESITA?
            </div>
            <CRow className="gx-3 gy-3">
              <CCol lg={12}>
                <RuleCapacitiesField
                  key={submitCount}
                  capacities={formData.capacities}
                  onChange={(capacities) => setFormData((prev) => ({ ...prev, capacities }))}
                  errors={errors}
                  byLots={byLots}
                />
              </CCol>
              <CCol lg={12}>
                <div className="bg-white border rounded-3 overflow-hidden border-kanri h-100">
                  <div
                    className="table-card-header px-3 py-2"
                    style={{ borderBottom: '1px solid var(--kanri-gray-200)' }}
                  >
                    <div className="d-flex align-items-center gap-2">
                      <div className="bg-white p-2 rounded shadow-sm">
                        <Settings2 className="text-kanri-red" size={18} />
                      </div>
                      <span
                        className="fw-semibold font-montserrat text-kanri-strong"
                        style={{ fontSize: '.88rem' }}
                      >
                        NOMBRE DE LA REGLA
                      </span>
                    </div>
                  </div>
                  <div className="p-3">
                    <div className="d-flex gap-2">
                      <CFormTextarea
                        name="name"
                        rows={1}
                        value={formData.name}
                        onChange={handleNameChange}
                        ref={(element) => {
                          if (!element) return
                          element.style.height = 'auto'
                          element.style.height = `${element.scrollHeight}px`
                        }}
                        placeholder="-"
                        invalid={!!errorsOf('name')}
                        valid={!errorsOf('name') && showValid('name')}
                        className="font-montserrat input-custom border-1 text-uppercase rounded-3 overflow-hidden"
                        style={{ resize: 'none' }}
                      />

                      {nameTouched && (
                        <CButton
                          color="light"
                          className="border d-flex align-items-center rounded-3"
                          title="Restablecer al nombre sugerido por el sistema"
                          onClick={() => setNameTouched(false)}
                        >
                          <RotateCcw size={15} />
                        </CButton>
                      )}
                    </div>

                    {errorsOf('name') ? (
                      <div className="text-danger mt-1">
                        {(Array.isArray(errors.name) ? errors.name : [errors.name]).map(
                          (msg, i) => (
                            <div key={i} className="d-flex align-items-center gap-1">
                              <BadgeAlert size={13} />
                              <span className="font-inter ws-pre-line fs-xs">{msg}</span>
                            </div>
                          ),
                        )}
                      </div>
                    ) : validated ? (
                      <div className="text-success mt-1 d-flex align-items-center gap-1">
                        <BadgeCheck size={13} />
                        <span className="font-inter ws-pre-line fs-xs">Dato válido</span>
                      </div>
                    ) : null}
                  </div>
                </div>
              </CCol>
            </CRow>
          </div>
        </CCol>

        <div className="d-flex justify-content-between align-items-center gap-2 mt-2">
          <CButton
            className="d-flex align-items-center gap-2 font-poppins btn-primary-revolve me-2"
            onClick={() =>
              confirmLeave(hasChanges, () => onChangeView({ name: 'list', title: 'Listar Reglas' }))
            }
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
      </CCard>
    </CForm>
  )
}

export default Edit
