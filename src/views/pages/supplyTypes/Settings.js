import { useState, useEffect } from 'react'
import { Toast } from '@/components/Toast'
import { IoMdArrowDropright } from 'react-icons/io'
import {
  ArrowLeftCircle,
  BetweenHorizontalStart,
  Trash2,
  GripVertical,
  Plus,
  Edit3,
  BadgeCheck,
  BadgeAlert,
  Info,
  Save,
  TextInitial,
} from 'lucide-react'
import {
  CCol,
  CForm,
  CFormLabel,
  CFormInput,
  CCard,
  CButton,
  CRow,
  CFormFeedback,
  CFormCheck,
} from '@coreui/react'
import Select from 'react-select'
import { getSelectStyles } from '@/components/StyleManagementCollection'
import {
  DndContext,
  DragOverlay,
  closestCenter,
  PointerSensor,
  useSensor,
  useSensors,
} from '@dnd-kit/core'
import { arrayMove, SortableContext, rectSortingStrategy, useSortable } from '@dnd-kit/sortable'
import { CSS } from '@dnd-kit/utilities'
import Swal from 'sweetalert2'
import LoadingForm from '@/components/LoadingForm'
import { confirmLeave } from '@/components/ConfirmDialog'
import FieldRules from '@/components/FieldRules'
import noOptions from '@/utils/noOptions'
import { customFilterOption } from '@/utils/filterOption'

const SortableField = ({ id, disabled, children }) => {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({
    id,
    disabled,
  })

  return children({
    setNodeRef,
    style: {
      transform: CSS.Transform.toString(transform),
      transition: transition ?? 'box-shadow 0.2s ease-in-out',
      opacity: isDragging ? 0.4 : 1,
    },
    handle: { ...attributes, ...listeners },
  })
}

const ConfigFeedback = ({ messages }) =>
  messages ? (
    <CFormFeedback invalid className="d-block" style={{ marginTop: '-0.35rem' }}>
      {messages.map((error, i) => (
        <div key={i} className="d-flex align-items-center gap-1">
          <BadgeAlert size={13} />
          <small className="font-inter fw-lighter">{error}</small>
        </div>
      ))}
    </CFormFeedback>
  ) : null

const Settings = ({ fetchCatalog, supply_type, onChangeView, errors, setting, models }) => {
  const [catalogsData, setCatalogsData] = useState({})
  const [paramsReady, setParamsReady] = useState(false)
  const [validated, setValidated] = useState(false)
  const [editingIndex, setEditingIndex] = useState(null)
  const [structure, setStructure] = useState([])
  const [sortedForm, setSortedForm] = useState(null)
  const [activeId, setActiveId] = useState(null)

  const sensors = useSensors(
    useSensor(PointerSensor, {
      activationConstraint: {
        distance: 5,
      },
    }),
  )

  const getParamConfig = (field) => {
    const param =
      field?.param || Object.values(models).find((item) => item.model === field?.model)?.param
    return param ? Object.values(models).find((item) => item.model === param) : null
  }

  const handleAddField = () => {
    const currentForm = structure?.length ? structure : supply_type?.settings?.form || []
    const ids = new Set(currentForm.map((v) => v.id))
    let newId = 1
    while (ids.has(newId)) newId++
    setStructure([
      ...currentForm,
      {
        id: newId,
        label: '',
        field: '',
        type: '',
        rules: [],
      },
    ])
    setEditingIndex(currentForm.length)
  }

  const handleRemoveField = async (index) => {
    const result = await Swal.fire({
      title: 'Eliminar Elemento',
      html: `<div style="font-size:14px">
               Se eliminará el elemento de la estructura.<br/>
               <strong>¿Deseas continuar?</strong>
             </div>`,
      icon: 'warning',
      showCancelButton: true,
      confirmButtonColor: '#3085d6',
      cancelButtonColor: '#d33',
      confirmButtonText: 'Sí, eliminar',
      cancelButtonText: 'Cancelar',
    })

    if (!result.isConfirmed) {
      Toast.fire({
        icon: 'info',
        title: 'Acción cancelada',
      })
      return false
    }
    const currentForm = structure.length ? structure : supply_type?.settings?.form || []

    const updated = currentForm.filter((_, i) => i !== index)

    const success = await handleSubmitEdit(updated, false)

    setTimeout(() => {
      if (success) {
        setValidated(false)
        setStructure(updated)
        if (editingIndex === index) {
          setEditingIndex(null)
        }
      }
    }, 1000)
  }

  const handleChangeField = (index, key, value) => {
    const newSchema = structure.map((item, i) =>
      i === index
        ? {
            ...item,
            [key]: value,
          }
        : item,
    )
    setStructure(newSchema)
  }

  const getCatalog = async (key, params = {}) => {
    try {
      const url = Object.entries(models).find(([_, value]) => value.model === key)?.[1]?.url
      return await fetchCatalog(url, params)
    } catch (error) {
      throw error
    }
  }

  const loadCatalog = async (key) => {
    const params = {}
    if (catalogsData[key]) return

    const res = await getCatalog(key, params)

    setCatalogsData((prev) => ({
      ...prev,
      [key]: res.data[Object.entries(models).find(([_, value]) => value.model === key)[0]],
    }))
  }

  useEffect(() => {
    if (!supply_type) return

    const loadStructureCatalogs = async () => {
      const fields = structure.length ? structure : supply_type?.settings?.form || []
      const paramsToLoad = new Set(
        fields.map((field) => getParamConfig(field)?.model).filter(Boolean),
      )

      await Promise.allSettled([...paramsToLoad].map((param) => loadCatalog(param)))
      setParamsReady(true)
    }

    loadStructureCatalogs()
  }, [structure, models, supply_type])

  const handleSubmitEdit = async (data, message = true) => {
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
      const updatedSettings = {
        ...supply_type,
        settings: {
          ...supply_type.settings,
          form: data,
        },
      }
      const response = await setting(supply_type.id, updatedSettings)

      setValidated(true)

      Toast.fire({
        icon: 'success',
        title: response.message,
      })
      setTimeout(() => {
        setValidated(false)
      }, 2510)

      return true
    } catch (error) {
      if (error?.offline) return
      setValidated(true)
      return false
    }
  }

  const handleDragEnd = ({ active, over }) => {
    setActiveId(null)
    if (!over || active.id === over.id) return

    const form = sortedForm || supply_type.settings.form
    setSortedForm(
      arrayMove(
        form,
        form.findIndex((field) => field.id === active.id),
        form.findIndex((field) => field.id === over.id),
      ),
    )
  }

  if (!supply_type || !paramsReady) {
    return (
      <LoadingForm
        title="Cargando información"
        subtitle="Un momento mientras se carga la información..."
        height="400px"
      />
    )
  }

  const savedForm = supply_type.settings.form || []
  const hasChanges =
    (editingIndex !== null && JSON.stringify(structure) !== JSON.stringify(savedForm)) ||
    (!!sortedForm &&
      JSON.stringify(sortedForm.map((field) => field.id)) !==
        JSON.stringify(savedForm.map((field) => field.id)))

  const fieldTypes = [
    {
      name: 'Texto y Contenido',
      options: [
        { value: 'text', label: 'Texto Corto (text)' },
        { value: 'textarea', label: 'Área de Texto (textarea)' },
      ],
    },
    {
      name: 'Números y Medidas',
      options: [{ value: 'number', label: 'Número (number)', rule: 'numeric' }],
    },
    {
      name: 'Fechas y Tiempo',
      options: [
        { value: 'date', label: 'Fecha (date)' },
        { value: 'datetime', label: 'Fecha y Hora (datetime)' },
      ],
    },
    {
      name: 'Especiales',
      options: [
        { value: 'boolean', label: 'Si / No (Switch/Check)' },
        { value: 'select', label: 'Select estático (opciones definidas)' },
        { value: 'selectdinamic', label: 'Select dinámico (dependiente de modelo)' },
        { value: 'photo', label: 'Foto (imagen)' },
        { value: 'associated', label: 'Asociado a (depende de otro campo)' },
      ],
    },
  ]

  const updateRules = (index, newRules, model = '') => {
    setStructure((prev) => {
      const newSchema = prev.map((item, i) =>
        i === index
          ? model !== ''
            ? {
                ...item,
                model: models[model].model,
                path: models[model].option,
                param: models[model].param,
                rules: newRules,
              }
            : { ...item, rules: newRules }
          : item,
      )
      return newSchema
    })
  }

  const updateField = (index, key, value, is_field = false) => {
    const newSchema = structure.map((item, i) => {
      if (i !== index) return item

      if (key === 'cardinality') {
        return {
          ...item,
          cardinality: value,
        }
      }

      if (is_field) {
        return {
          ...item,
          [key]: value,
        }
      }

      if (key === 'field') {
        return {
          ...item,
          field: value,
        }
      }

      if (key === 'options') {
        const options = Object.fromEntries(
          value.split(',').map((option) => {
            const trimmed = option.trim()
            return [trimmed, trimmed]
          }),
        )

        const rules = item.rules || []
        const exists = rules.some((r) => r.startsWith(`in:`))
        const updatedRules = exists
          ? rules.map((r) => (r.startsWith(`in:`) ? `in:${value}` : r))
          : [...rules, `in:${value}`]
        return {
          ...item,
          options,
          rules: updatedRules,
        }
      }

      const rules = item.rules || []

      const exists = rules.some((r) => r.startsWith(`${key}:`))
      const updatedRules = exists
        ? rules.map((r) => (r.startsWith(`${key}:`) ? `${key}:${value}` : r))
        : [...rules, `${key}:${value}`]
      return {
        ...item,
        rules: updatedRules,
      }
    })

    setStructure(newSchema)
  }

  const fieldTypeOptions = fieldTypes.map((group) => ({
    label: group.name,
    options: group.options,
  }))

  const fieldTypeValues = fieldTypes.flatMap((group) => group.options)

  const cardinalityOptions = [
    { value: 'single', label: 'Un solo valor' },
    { value: 'multiple', label: 'Varios valores' },
  ]

  const photoCardinalityOptions = [
    { value: 'single', label: 'Una sola foto' },
    { value: 'multiple', label: 'Varias fotos' },
  ]

  const associatedOptions = [
    ...Object.entries(models)
      .filter(([key, value]) => !value.param && key !== 'employees')
      .map(([key, value]) => ({ value: key, label: value.label })),
    { value: 'photo', label: 'FOTO' },
  ]

  const isPhotoField = (field) =>
    field?.type === 'photo' || (field?.type === 'associated' && !field?.model)

  const configErrors = (index, name) =>
    validated ? errors?.errors?.[`settings.form.${index}.${name}`] : undefined

  const originOptions = (index) =>
    (editingIndex != null ? structure : sortedForm || supply_type?.settings?.form || [])
      .filter(
        (other, i) =>
          i !== index &&
          other.type !== 'photo' &&
          other.type !== 'associated' &&
          other.cardinality === 'multiple' &&
          other.field,
      )
      .map((other) => ({ value: other.field, label: other.label || other.field }))

  const typeOptionsFor = (index, field) =>
    originOptions(index).length || field.type === 'associated'
      ? fieldTypeOptions
      : fieldTypeOptions.map((group) => ({
          ...group,
          options: group.options.filter((option) => option.value !== 'associated'),
        }))

  const setFieldKeys = (index, keys) => {
    setStructure((prev) =>
      prev.map((item, i) =>
        i === index
          ? Object.fromEntries(
              Object.entries({ ...item, ...keys }).filter(([, value]) => value !== undefined),
            )
          : item,
      ),
    )
  }

  const requiredRules = (field) =>
    (field.rules || []).filter((rule) => rule === 'required' || rule === 'nullable')

  return (
    <div className="animate-fade-in">
      <CCard className="mb-4 p-3 shadow-sm border-0">
        <div className="d-flex flex-wrap align-items-center justify-content-between gap-2">
          <div className="d-flex align-items-center">
            <IoMdArrowDropright className="text-kanri-red" size={35} />
            <span className="fw-bold fs-5 font-montserrat">Configuración del Tipo de Insumo</span>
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
                  value={supply_type?.name}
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
                  value={supply_type?.description}
                  disabled
                  className="font-montserrat custom-input"
                />
              </CCol>
            </CForm>
          </CCol>
        </CRow>
        <CCol md={12}>
          <div className="mb-3 mt-3 px-4">
            <h6 className="mb-3 fw-bold d-flex align-items-center gap-2 font-poppins">
              <span style={{ position: 'relative', width: 20, height: 20 }}>
                <BetweenHorizontalStart className="text-kanri-red" size={18} />
              </span>
              Configuración de Estructura
            </h6>
            <small className="text-muted">
              Configura los datos que el usuario deberá llenar para este tipo de insumo.
            </small>
            <div className="mt-3 shadow-sm border-start border-4 rounded-end bg-kanri-gray-50">
              <div className="d-flex flex-column gap-3 max-w-4xl mx-auto p-2 p-md-4">
                <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-3">
                  <CButton
                    color="primary"
                    size="sm"
                    className="d-flex align-items-center gap-2 px-3 shadow-sm font-inter"
                    onClick={handleAddField}
                    disabled={editingIndex != null || !!sortedForm}
                  >
                    <Plus size={16} />
                    Añadir Campo
                  </CButton>

                  {(editingIndex !== null || !!sortedForm) && (
                    <div className="d-flex align-items-center gap-2">
                      <CButton
                        size="sm"
                        className="d-flex align-items-center gap-2 font-inter btn-save-structure"
                        onClick={async () => {
                          if (sortedForm) {
                            const success = await handleSubmitEdit(sortedForm)
                            if (success) setSortedForm(null)
                            return
                          }
                          const success = await handleSubmitEdit(structure)
                          setTimeout(() => {
                            if (success) {
                              setEditingIndex(null)
                              setValidated(true)
                            }
                          }, 1000)
                        }}
                      >
                        <Save size={16} />
                        Guardar Estructura
                      </CButton>
                      <CButton
                        color="secondary"
                        size="sm"
                        className="d-flex align-items-center gap-2 px-3 shadow-sm font-inter"
                        onClick={() => {
                          setEditingIndex(null)
                          setStructure([])
                          setSortedForm(null)
                          setValidated(false)
                        }}
                      >
                        Cancelar
                      </CButton>
                    </div>
                  )}
                </div>
                {(() => {
                  const fields =
                    editingIndex != null
                      ? structure
                      : sortedForm || supply_type?.settings?.form || []

                  return fields?.length > 0 ? (
                    <DndContext
                      sensors={sensors}
                      collisionDetection={closestCenter}
                      onDragStart={({ active }) => setActiveId(active.id)}
                      onDragEnd={handleDragEnd}
                      onDragCancel={() => setActiveId(null)}
                    >
                      <SortableContext
                        items={fields.map((field) => field.id)}
                        strategy={rectSortingStrategy}
                      >
                        <div className="row g-3">
                          {fields.map((field, index) => (
                            <SortableField
                              key={field.id}
                              id={field.id}
                              disabled={editingIndex !== null}
                            >
                              {({ setNodeRef, style, handle }) => (
                                <div ref={setNodeRef} className="col-12 col-xl-6" style={style}>
                                  <div
                                    className="preview-cell bg-white border rounded-3 shadow-sm hover-shadow-md h-100 position-relative"
                                    style={{ borderLeft: '5px solid #0934a8' }}
                                  >
                                    {editingIndex === null && !sortedForm && (
                                      <div
                                        className="edit-overlay d-flex gap-1 position-absolute"
                                        style={{
                                          top: '5px',
                                          right: '5px',
                                          zIndex: 9999,
                                        }}
                                      >
                                        <button
                                          type="button"
                                          className="btn text-primary btn-sm shadow-sm d-flex align-items-center justify-content-center border floating-action-btn size-32"
                                          onClick={() => {
                                            const deepCopy = supply_type.settings.form.map(
                                              (field) => ({
                                                ...field,
                                              }),
                                            )
                                            setStructure(deepCopy)
                                            setEditingIndex(index)
                                          }}
                                        >
                                          <Edit3 size={12} />
                                        </button>

                                        <button
                                          type="button"
                                          className="btn text-danger btn-sm shadow-sm d-flex align-items-center justify-content-center border floating-action-btn size-32"
                                          onClick={() => handleRemoveField(index)}
                                        >
                                          <Trash2 size={12} />
                                        </button>
                                      </div>
                                    )}
                                    <div
                                      className="p-3 border-kanri h-100"
                                      style={{
                                        opacity: editingIndex !== index ? 0.6 : 1,
                                        pointerEvents: editingIndex !== index ? 'none' : 'auto',
                                        filter: editingIndex !== index ? 'grayscale(0.5)' : 'none',
                                        backgroundColor:
                                          editingIndex !== index
                                            ? 'var(--kanri-gray-50)'
                                            : 'transparent',
                                      }}
                                    >
                                      <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-3">
                                        <div className="d-flex align-items-center gap-2">
                                          <div
                                            {...handle}
                                            className={`text-muted ${editingIndex === null ? 'cursor-grab' : ''}`}
                                            style={{
                                              pointerEvents: 'auto',
                                              touchAction: 'none',
                                              cursor: editingIndex === null ? 'grab' : 'default',
                                            }}
                                          >
                                            <GripVertical size={20} />
                                          </div>
                                          <span className="badge bg-light text-primary border fw-bold font-poppins">
                                            Campo #{index + 1}
                                          </span>
                                        </div>
                                      </div>
                                      <div className="row g-3">
                                        <div className="col-12">
                                          <div className="row g-3">
                                            <div className="col-md-6">
                                              <label className="text-muted fw-bold fs-2xs">
                                                NOMBRE VISIBLE
                                              </label>
                                              <CFormInput
                                                aria-label={`Nombre visible del campo ${index + 1}`}
                                                size="sm"
                                                className="font-montserrat fw-semibold custom-input"
                                                value={field.label}
                                                onChange={(e) =>
                                                  handleChangeField(
                                                    index,
                                                    'label',
                                                    e.target.value.toUpperCase(),
                                                  )
                                                }
                                                invalid={
                                                  !!errors?.errors?.[
                                                    `settings.form.${index}.label`
                                                  ] && validated
                                                }
                                                valid={
                                                  !errors?.errors?.[
                                                    `settings.form.${index}.label`
                                                  ] &&
                                                  field?.label !== '' &&
                                                  editingIndex === index &&
                                                  validated
                                                }
                                              />
                                              <CFormFeedback invalid>
                                                {errors?.errors?.[
                                                  `settings.form.${index}.label`
                                                ]?.map((error, i) => (
                                                  <div
                                                    key={i}
                                                    className="d-flex align-items-center gap-1"
                                                  >
                                                    <BadgeAlert size={13} />
                                                    <small className="font-inter fw-lighter">
                                                      {error}
                                                    </small>
                                                  </div>
                                                ))}
                                              </CFormFeedback>
                                              <CFormFeedback valid>
                                                <div className="d-flex align-items-center gap-1">
                                                  <BadgeCheck size={13} />
                                                  <small className="font-inter fw-lighter">
                                                    Dato válido
                                                  </small>
                                                </div>
                                              </CFormFeedback>
                                            </div>
                                            <div className="col-md-6">
                                              <label className="text-muted fw-bold fs-2xs">
                                                NOMBRE VALOR
                                              </label>
                                              <CFormInput
                                                aria-label={`Nombre del valor del campo ${index + 1}`}
                                                size="sm"
                                                className="font-inter text-primary custom-input fs-xs"
                                                value={field.field}
                                                onChange={(e) =>
                                                  handleChangeField(
                                                    index,
                                                    'field',
                                                    e.target.value.toLowerCase(),
                                                  )
                                                }
                                                invalid={
                                                  !!errors?.errors?.[
                                                    `settings.form.${index}.field`
                                                  ] && validated
                                                }
                                                valid={
                                                  !errors?.errors?.[
                                                    `settings.form.${index}.field`
                                                  ] &&
                                                  field?.label !== '' &&
                                                  editingIndex === index &&
                                                  validated
                                                }
                                              />
                                              <CFormFeedback invalid>
                                                {errors?.errors?.[
                                                  `settings.form.${index}.field`
                                                ]?.map((error, i) => (
                                                  <div
                                                    key={i}
                                                    className="d-flex align-items-center gap-1"
                                                  >
                                                    <BadgeAlert size={13} />
                                                    <small className="font-inter fw-lighter">
                                                      {error}
                                                    </small>
                                                  </div>
                                                ))}
                                              </CFormFeedback>
                                              <CFormFeedback valid>
                                                <div className="d-flex align-items-center gap-1">
                                                  <BadgeCheck size={13} />
                                                  <small className="font-inter fw-lighter">
                                                    Dato válido
                                                  </small>
                                                </div>
                                              </CFormFeedback>
                                            </div>
                                          </div>
                                        </div>
                                        <div className="col-12 border-top pt-3">
                                          <label className="text-muted fw-bold fs-2xs">
                                            TIPO DE DATO
                                          </label>
                                          <Select
                                            aria-label={`Tipo de dato del campo ${index + 1}`}
                                            noOptionsMessage={noOptions('tipos de dato')}
                                            value={
                                              fieldTypeValues.find(
                                                (opt) => String(opt.value) === String(field.type),
                                              ) ?? null
                                            }
                                            onChange={(selected) => {
                                              const newType = selected.value
                                              const newSchema = structure.map((item, i) =>
                                                i === index
                                                  ? {
                                                      id: item.id,
                                                      label: item.label,
                                                      field: item.field,
                                                      type: newType,
                                                      rules: selected.rule ? [selected.rule] : [],
                                                      ...(newType === 'photo' ||
                                                      newType === 'associated'
                                                        ? { cardinality: 'single' }
                                                        : {}),
                                                    }
                                                  : item,
                                              )
                                              setStructure(newSchema)
                                            }}
                                            options={typeOptionsFor(index, field)}
                                            isSearchable
                                            filterOption={customFilterOption}
                                            className="w-100 font-montserrat fs-xs"
                                            placeholder="Seleccione un tipo de dato"
                                            menuPortalTarget={document.body}
                                            menuPosition="fixed"
                                            styles={getSelectStyles({
                                              isInvalid:
                                                !!errors?.errors?.[`settings.form.${index}.type`] &&
                                                validated,
                                              isValid:
                                                !errors?.errors?.[`settings.form.${index}.type`] &&
                                                field?.label !== '' &&
                                                editingIndex === index &&
                                                validated,
                                            })}
                                          />
                                          <CFormFeedback
                                            invalid
                                            className={
                                              !!errors?.errors?.[`settings.form.${index}.type`] &&
                                              validated
                                                ? 'd-block'
                                                : 'd-none'
                                            }
                                          >
                                            {errors?.errors?.[`settings.form.${index}.type`]?.map(
                                              (error, i) => (
                                                <div
                                                  key={i}
                                                  className="d-flex align-items-center gap-1"
                                                >
                                                  <BadgeAlert size={13} />
                                                  <small className="font-inter fw-lighter">
                                                    {error}
                                                  </small>
                                                </div>
                                              ),
                                            )}
                                          </CFormFeedback>
                                          <CFormFeedback
                                            valid
                                            className={
                                              !errors?.errors?.[`settings.form.${index}.type`] &&
                                              field?.label !== '' &&
                                              editingIndex === index &&
                                              validated
                                                ? 'd-block'
                                                : 'd-none'
                                            }
                                          >
                                            <div className="d-flex align-items-center gap-1">
                                              <BadgeCheck size={13} />
                                              <small className="font-inter fw-lighter">
                                                Dato válido
                                              </small>
                                            </div>
                                          </CFormFeedback>
                                          <CRow className="g-2">
                                            <CCol
                                              md={
                                                getParamConfig(field)
                                                  ? 4
                                                  : field?.type === 'selectdinamic'
                                                    ? 8
                                                    : 12
                                              }
                                              className={
                                                field?.type === 'photo' ||
                                                field?.type === 'associated'
                                                  ? 'd-none'
                                                  : ''
                                              }
                                            >
                                              <FieldRules
                                                type={field.type}
                                                element={field}
                                                field={field.rules}
                                                index={index}
                                                editingIndex={editingIndex}
                                                ind={'dinamic'}
                                                updateField={updateField}
                                                updateRules={updateRules}
                                                errors={errors?.errors}
                                                validated={validated}
                                                models={models}
                                                basePath={`settings.form.${index}`}
                                                clave={'supply'}
                                                itemRequired={false}
                                                inline
                                              />
                                            </CCol>
                                            {getParamConfig(field) && (
                                              <CCol md={4}>
                                                <div className="d-flex flex-column gap-2 mt-3">
                                                  <label className="text-muted fw-bold fs-2xs">
                                                    {getParamConfig(field).label.toUpperCase()}
                                                  </label>
                                                  <Select
                                                    aria-label={`${getParamConfig(field).label} del campo ${index + 1}`}
                                                    noOptionsMessage={noOptions('opciones')}
                                                    value={
                                                      (
                                                        catalogsData[
                                                          getParamConfig(field).model
                                                        ]?.map((item) => ({
                                                          value: item.id,
                                                          label: item.name,
                                                        })) || []
                                                      ).find(
                                                        (opt) =>
                                                          String(opt.value) ===
                                                          String(
                                                            field[getParamConfig(field).field] ||
                                                              '',
                                                          ),
                                                      ) ?? null
                                                    }
                                                    onChange={(selected) => {
                                                      updateField(
                                                        index,
                                                        getParamConfig(field).field,
                                                        String(selected.value),
                                                        true,
                                                      )
                                                    }}
                                                    options={
                                                      catalogsData[
                                                        getParamConfig(field).model
                                                      ]?.map((item) => ({
                                                        value: item.id,
                                                        label: item.name,
                                                      })) || []
                                                    }
                                                    isSearchable
                                                    filterOption={customFilterOption}
                                                    className="w-100 font-montserrat fs-xs"
                                                    placeholder="Seleccione una opción"
                                                    menuPortalTarget={document.body}
                                                    menuPosition="fixed"
                                                    styles={getSelectStyles({
                                                      isInvalid:
                                                        !!errors?.errors?.[
                                                          `settings.form.${index}.${getParamConfig(field).field}`
                                                        ] && validated,
                                                      isValid:
                                                        !errors?.errors?.[
                                                          `settings.form.${index}.${getParamConfig(field).field}`
                                                        ] &&
                                                        !!field[getParamConfig(field).field] &&
                                                        editingIndex === index &&
                                                        validated,
                                                    })}
                                                  />
                                                  <CFormFeedback
                                                    invalid
                                                    className={
                                                      !!errors?.errors?.[
                                                        `settings.form.${index}.${getParamConfig(field).field}`
                                                      ] && validated
                                                        ? 'd-block'
                                                        : 'd-none'
                                                    }
                                                    style={{ marginTop: '-0.35rem' }}
                                                  >
                                                    {errors?.errors?.[
                                                      `settings.form.${index}.${getParamConfig(field).field}`
                                                    ]?.map((error, i) => (
                                                      <div
                                                        key={i}
                                                        className="d-flex align-items-center gap-1"
                                                      >
                                                        <BadgeAlert size={13} />
                                                        <small className="font-inter fw-lighter">
                                                          {error}
                                                        </small>
                                                      </div>
                                                    ))}
                                                  </CFormFeedback>
                                                  <CFormFeedback
                                                    valid
                                                    className={
                                                      !errors?.errors?.[
                                                        `settings.form.${index}.${getParamConfig(field).field}`
                                                      ] &&
                                                      !!field[getParamConfig(field).field] &&
                                                      editingIndex === index &&
                                                      validated
                                                        ? 'd-block'
                                                        : 'd-none'
                                                    }
                                                    style={{ marginTop: '-0.35rem' }}
                                                  >
                                                    <div className="d-flex align-items-center gap-1">
                                                      <BadgeCheck size={13} />
                                                      <small className="font-inter fw-lighter">
                                                        Dato válido
                                                      </small>
                                                    </div>
                                                  </CFormFeedback>
                                                </div>
                                              </CCol>
                                            )}
                                            <CCol
                                              md={4}
                                              className={
                                                field?.type === 'selectdinamic' ? '' : 'd-none'
                                              }
                                            >
                                              {field?.type === 'selectdinamic' && (
                                                <div className="d-flex flex-column gap-2 mt-3">
                                                  <label className="text-muted fw-bold fs-2xs">
                                                    CANTIDAD DE VALORES
                                                  </label>
                                                  <Select
                                                    aria-label={`Cantidad de valores del campo ${index + 1}`}
                                                    noOptionsMessage={noOptions('opciones')}
                                                    value={
                                                      cardinalityOptions.find(
                                                        (opt) =>
                                                          String(opt.value) ===
                                                          String(field.cardinality || ''),
                                                      ) ?? null
                                                    }
                                                    onChange={(selected) => {
                                                      updateField(
                                                        index,
                                                        'cardinality',
                                                        selected.value,
                                                      )

                                                      /*ind !== 'static'
                                                    ? updateField(index, 'options', newOptions.join(','))
                                                    : updateFieldStatic('options', newOptions.join(','))*/
                                                    }}
                                                    options={cardinalityOptions}
                                                    isSearchable
                                                    filterOption={customFilterOption}
                                                    className="w-100 font-montserrat fs-xs"
                                                    placeholder="Seleccione una opción"
                                                    menuPortalTarget={document.body}
                                                    menuPosition="fixed"
                                                    styles={getSelectStyles()}
                                                  />
                                                </div>
                                              )}
                                            </CCol>
                                            {field?.type === 'associated' && (
                                              <CCol md={isPhotoField(field) ? 4 : 6}>
                                                <div className="d-flex flex-column gap-2 mt-3">
                                                  <label className="text-muted fw-bold fs-2xs">
                                                    ASOCIADO A
                                                  </label>
                                                  <Select
                                                    aria-label={`Asociado a, campo ${index + 1}`}
                                                    value={
                                                      originOptions(index).find(
                                                        (opt) => opt.value === field.associated_to,
                                                      ) ?? null
                                                    }
                                                    onChange={(selected) =>
                                                      setFieldKeys(index, {
                                                        associated_to: selected.value,
                                                      })
                                                    }
                                                    options={originOptions(index)}
                                                    noOptionsMessage={() =>
                                                      'No hay campos de varios valores en el formulario'
                                                    }
                                                    className="w-100 font-montserrat fs-xs"
                                                    placeholder="Seleccione un campo"
                                                    menuPortalTarget={document.body}
                                                    menuPosition="fixed"
                                                    styles={getSelectStyles({
                                                      isInvalid: !!configErrors(
                                                        index,
                                                        'associated_to',
                                                      ),
                                                    })}
                                                  />
                                                  <ConfigFeedback
                                                    messages={configErrors(index, 'associated_to')}
                                                  />
                                                </div>
                                              </CCol>
                                            )}
                                            {field?.type === 'associated' && (
                                              <CCol md={isPhotoField(field) ? 4 : 6}>
                                                <div className="d-flex flex-column gap-2 mt-3">
                                                  <label className="text-muted fw-bold fs-2xs">
                                                    QUÉ SE ASOCIA
                                                  </label>
                                                  <Select
                                                    aria-label={`Qué se asocia, campo ${index + 1}`}
                                                    noOptionsMessage={noOptions('opciones')}
                                                    value={
                                                      associatedOptions.find((opt) =>
                                                        field.model
                                                          ? models[opt.value]?.model === field.model
                                                          : opt.value === 'photo',
                                                      ) ?? null
                                                    }
                                                    onChange={(selected) =>
                                                      setFieldKeys(
                                                        index,
                                                        selected.value === 'photo'
                                                          ? {
                                                              model: undefined,
                                                              path: undefined,
                                                              finished_product: undefined,
                                                              rules: requiredRules(field),
                                                            }
                                                          : {
                                                              model: models[selected.value].model,
                                                              path: models[selected.value].option,
                                                              finished_product: undefined,
                                                              rules: [
                                                                ...requiredRules(field),
                                                                `exists:subitems,id,item_id,${models[selected.value].model}::ITEM_ID`,
                                                              ],
                                                            },
                                                      )
                                                    }
                                                    options={associatedOptions}
                                                    isSearchable
                                                    filterOption={customFilterOption}
                                                    className="w-100 font-montserrat fs-xs"
                                                    placeholder="Seleccione una opción"
                                                    menuPortalTarget={document.body}
                                                    menuPosition="fixed"
                                                    styles={getSelectStyles({
                                                      isInvalid: !!configErrors(index, 'model'),
                                                    })}
                                                  />
                                                  <ConfigFeedback
                                                    messages={configErrors(index, 'model')}
                                                  />
                                                </div>
                                              </CCol>
                                            )}
                                            {isPhotoField(field) && (
                                              <CCol md={field.type === 'associated' ? 4 : 6}>
                                                <div className="d-flex flex-column gap-2 mt-3">
                                                  <label className="text-muted fw-bold fs-2xs">
                                                    CANTIDAD DE FOTOS
                                                  </label>
                                                  <Select
                                                    aria-label={`Cantidad de fotos del campo ${index + 1}`}
                                                    noOptionsMessage={noOptions('opciones')}
                                                    value={
                                                      photoCardinalityOptions.find(
                                                        (opt) => opt.value === field.cardinality,
                                                      ) ?? null
                                                    }
                                                    onChange={(selected) =>
                                                      setFieldKeys(index, {
                                                        cardinality: selected.value,
                                                      })
                                                    }
                                                    options={photoCardinalityOptions}
                                                    className="w-100 font-montserrat fs-xs"
                                                    placeholder="Seleccione una opción"
                                                    menuPortalTarget={document.body}
                                                    menuPosition="fixed"
                                                    styles={getSelectStyles({
                                                      isInvalid: !!configErrors(
                                                        index,
                                                        'cardinality',
                                                      ),
                                                    })}
                                                  />
                                                  <ConfigFeedback
                                                    messages={configErrors(index, 'cardinality')}
                                                  />
                                                </div>
                                              </CCol>
                                            )}
                                            {field?.model === models.sizes?.model &&
                                              (field?.type === 'selectdinamic' ||
                                                field?.type === 'associated') && (
                                                <CCol md={12}>
                                                  <div className="d-flex align-items-center justify-content-between mt-3 p-2 rounded bg-white border">
                                                    <span className="small font-inter fw-medium text-secondary fs-xs">
                                                      Solo tallas que no son de producto terminado
                                                    </span>
                                                    <CFormCheck
                                                      aria-label={`Solo tallas que no son de producto terminado, campo ${index + 1}`}
                                                      checked={field.finished_product === false}
                                                      invalid={
                                                        !!configErrors(index, 'finished_product')
                                                      }
                                                      onChange={(e) =>
                                                        setFieldKeys(index, {
                                                          finished_product: e.target.checked
                                                            ? false
                                                            : undefined,
                                                        })
                                                      }
                                                    />
                                                  </div>
                                                  <ConfigFeedback
                                                    messages={configErrors(
                                                      index,
                                                      'finished_product',
                                                    )}
                                                  />
                                                </CCol>
                                              )}
                                          </CRow>
                                          <div
                                            className={`d-flex align-items-center justify-content-between mt-3 p-2 rounded mb-2 ${
                                              validated && editingIndex === index
                                                ? 'border border-success bg-success bg-opacity-10'
                                                : 'bg-white border'
                                            }`}
                                          >
                                            <span className="small font-inter fw-medium text-secondary fs-xs">
                                              ¿Es obligatorio?
                                            </span>
                                            <CFormCheck
                                              aria-label={`Es obligatorio el campo ${index + 1}`}
                                              checked={field.rules.includes('required')}
                                              valid={validated && editingIndex === index}
                                              onChange={(e) => {
                                                const isChecked = e.target.checked
                                                const cleanedRules = (field.rules || []).filter(
                                                  (rule) =>
                                                    rule !== 'required' && rule !== 'nullable',
                                                )
                                                const newRules = [
                                                  ...cleanedRules,
                                                  ...(isChecked ? ['required'] : ['nullable']),
                                                ]
                                                updateRules(index, newRules)
                                              }}
                                            />
                                          </div>
                                        </div>
                                      </div>
                                    </div>
                                  </div>
                                </div>
                              )}
                            </SortableField>
                          ))}
                        </div>
                      </SortableContext>
                      <DragOverlay>
                        {activeId !== null &&
                          (() => {
                            const index = fields.findIndex((field) => field.id === activeId)
                            const field = fields[index]
                            return (
                              <div
                                className="bg-white border rounded-3 shadow p-3 d-flex align-items-center gap-3"
                                style={{ borderLeft: '5px solid #0934a8', cursor: 'grabbing' }}
                              >
                                <GripVertical size={20} className="text-muted" />
                                <span className="badge bg-light text-primary border fw-bold font-poppins">
                                  Campo #{index + 1}
                                </span>
                                <span className="font-montserrat fw-semibold">{field?.label}</span>
                                <span className="text-muted fs-xs font-inter ms-auto">
                                  {
                                    fieldTypes
                                      .flatMap((group) => group.options)
                                      .find((option) => option.value === field?.type)?.label
                                  }
                                </span>
                              </div>
                            )
                          })()}
                      </DragOverlay>
                    </DndContext>
                  ) : (
                    <div className="p-5 text-center bg-light rounded-bottom">
                      <div className="mb-3">
                        <Info size={40} className="text-muted opacity-50" />
                      </div>

                      <h6 className="font-montserrat fw-bold text-secondary">
                        Aún no hay columnas definidas
                      </h6>

                      <p className="text-muted font-inter small mb-0">
                        Utiliza el botón "Agregar Columna" para empezar a construir la estructura
                        dinámica.
                      </p>
                    </div>
                  )
                })()}
              </div>
            </div>
          </div>
        </CCol>
      </CCard>
    </div>
  )
}

export default Settings
