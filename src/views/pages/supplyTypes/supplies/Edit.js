import { useState, useMemo } from 'react'
import { confirmLeave } from '@/components/ConfirmDialog'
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
import { useEffect, useRef } from 'react'
import { Save, ArrowLeftCircle, BadgeCheck, BadgeAlert, TextInitial, Camera, X } from 'lucide-react'
import { Toast } from '@/components/Toast'
import Swal from 'sweetalert2'
import LoadingForm from '@/components/LoadingForm'
import Select from 'react-select'
import { checkSelectComponents, getSelectStyles } from '@/components/StyleManagementCollection'
import { useSelector } from 'react-redux'
import CellError from '@/components/CellError'
import PhotoViewer from '@/components/PhotoViewer'
import noOptions from '@/utils/noOptions'
import { changedFields } from '@/utils/changedFields'
import { customFilterOption } from '@/utils/filterOption'
import { notifyHiddenError } from '@/utils/notifyHiddenError'

const Thumb = ({ src, onOpen, onRemove }) => (
  <div className="position-relative border rounded-2 overflow-hidden bg-kanri-gray-50 size-72">
    <button
      type="button"
      className="p-0 border-0 w-100 h-100 bg-transparent cursor-zoom-in"
      onClick={onOpen}
    >
      <img src={src} alt="" className="w-100 h-100 object-fit-cover" />
    </button>
    <button
      type="button"
      className="btn btn-light btn-sm position-absolute top-0 end-0 m-1 p-0 d-flex rounded-circle shadow-sm"
      onClick={onRemove}
    >
      <X size={14} />
    </button>
  </div>
)

const PhotoPicker = ({
  id,
  multiple,
  files = [],
  uploads = [],
  onAdd,
  onRemoveUpload,
  onRemoveFile,
}) => {
  const [viewing, setViewing] = useState(null)
  const urls = useMemo(() => uploads.map((file) => URL.createObjectURL(file)), [uploads])
  useEffect(() => () => urls.forEach((url) => URL.revokeObjectURL(url)), [urls])

  return (
    <div className="d-flex flex-wrap align-items-center gap-2">
      {files.map((file, index) => (
        <Thumb
          key={file.id}
          src={file.path}
          onOpen={() => setViewing(index)}
          onRemove={() => onRemoveFile(file.id)}
        />
      ))}
      {uploads.map((file, index) => (
        <Thumb
          key={urls[index]}
          src={urls[index]}
          onOpen={() => setViewing(files.length + index)}
          onRemove={() => onRemoveUpload(index)}
        />
      ))}
      <label
        htmlFor={id}
        className="d-flex flex-column align-items-center justify-content-center gap-1 rounded-2 text-muted cursor-pointer photo-picker-add size-72"
      >
        <Camera size={18} />
        <small className="fs-2xs font-inter">
          {multiple ? 'Agregar' : files.length || uploads.length ? 'Cambiar' : 'Subir'}
        </small>
        <input
          id={id}
          type="file"
          hidden
          multiple={multiple}
          accept=".jpg,.jpeg,.png"
          onChange={(e) => {
            onAdd([...e.target.files])
            e.target.value = ''
          }}
        />
      </label>
      {viewing !== null && (
        <PhotoViewer
          photos={[
            ...files.map((file) => ({ src: file.path, name: file.name })),
            ...uploads.map((file, index) => ({
              src: urls[index],
              name: `${file.name} (se renombra al guardar)`,
            })),
          ]}
          index={viewing}
          onClose={() => setViewing(null)}
        />
      )}
    </div>
  )
}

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
  const requestedCatalogs = useRef({})
  const [catalogsReady, setCatalogsReady] = useState(false)
  const form = supply_type?.settings?.form || []
  const isRoll = supply_type?.settings?.paragraph === 'roll'
  const fabricField = isRoll
    ? form.find((field) => field.type === 'selectdinamic' && field.model === 'App\\Models\\Supply')
    : undefined
  const colorField = isRoll
    ? form.find((field) => field.type === 'selectdinamic' && field.model === 'App\\Models\\Color')
    : undefined
  const isRollColor = (input) => !!fabricField && !!colorField && input?.field === colorField.field
  const MAX_ROLL_COLORS = 4
  const catalogKey = (field) =>
    field.finished_product === false ? `${field.model}:supply` : field.model

  useEffect(() => {
    if (supply) {
      const associated = Object.fromEntries(
        (supply_type?.settings?.form ?? [])
          .filter((item) => item.type === 'associated' && item.model)
          .map((item) => [
            item.field,
            Object.fromEntries(
              (supply.settings?.values?.[item.field] ?? []).map((row) => [row.origin_id, row.ids]),
            ),
          ]),
      )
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
        values: { ...(supply.settings.values || {}), ...associated },
        class: aux,
        photos: {},
        deleted_files: [],
      })
    }
  }, [supply, supply_type])

  useEffect(() => {
    if (!supply_type?.settings) {
      setCatalogsReady(true)
      return
    }

    const loadAllCatalogs = async () => {
      const fieldsToLoad = new Map()
      const dependentFieldsAux = []
      const settings = supply_type?.settings || []

      for (const field of settings?.form || []) {
        const param =
          field.param || Object.values(models).find((item) => item.model === field.model)?.param

        if (
          (field.type === 'selectdinamic' || (field.type === 'associated' && field.model)) &&
          !param &&
          !catalogsData[catalogKey(field)]
        ) {
          fieldsToLoad.set(catalogKey(field), field)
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
        ...[...fieldsToLoad.values()].map((field) => loadCatalog(field.model, null, field)),
        ...dependentFieldsAux.map((depent) => loadCatalog(depent.model, depent.dependency)),
      ])
      setCatalogsReady(true)
    }

    loadAllCatalogs()
  }, [supply_type?.settings])

  const getCatalog = async (key, dependencyValue = null, params) => {
    try {
      let url = Object.entries(models).find(([_, value]) => value.model === key)?.[1]?.url

      if (dependencyValue) {
        const aux = Object.values(models).find((value) => value.model === dependencyValue.model)
        url = url.replace(`{${aux.field}}`, dependencyValue.param)
      }

      return await fetchCatalog(url, params)
    } catch (error) {
      throw error
    }
  }

  const loadCatalog = async (key, dependencyValue = null, field = null) => {
    const cacheKey = dependencyValue
      ? `${dependencyValue.model}_${dependencyValue.value}`
      : field
        ? catalogKey(field)
        : key
    if (catalogsData[cacheKey] || requestedCatalogs.current[`${key}|${cacheKey}`]) return
    requestedCatalogs.current[`${key}|${cacheKey}`] = true
    const res = await getCatalog(
      key,
      dependencyValue,
      field?.finished_product === false ? { is_finished_product: false } : undefined,
    ).catch((error) => {
      delete requestedCatalogs.current[`${key}|${cacheKey}`]
      throw error
    })
    const aux = Array.isArray(
      res.data[Object.entries(models).find(([_, value]) => value.model === key)[0]],
    )
      ? res.data[Object.entries(models).find(([_, value]) => value.model === key)[0]].reduce(
          (acc, item) => {
            acc[item.id] = {
              id: item.id,
              ...(!item.person ? { name: item.name } : { person: item.person }),
              ...(Array.isArray(item.color_id) ? { colors: item.color_id } : {}),
            }
            return acc
          },
          {},
        )
      : {}

    setCatalogsData((prev) => ({
      ...prev,
      [field ? catalogKey(field) : key]: aux,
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

  const originValuesOf = (origin) =>
    [origin?.model ? formData.class?.[origin.field] : formData.values?.[origin?.field]]
      .flat()
      .filter((value) => value !== null && value !== undefined && value !== '')

  const hasChanges = (() => {
    if (!supply || !formData.values) return false
    const associatedFields = form.filter((input) => input.type === 'associated' && input.model)
    const sortedRows = (rows) =>
      [...rows]
        .map((row) => ({ origin_id: row.origin_id, ids: [...row.ids].sort() }))
        .sort((a, b) => String(a.origin_id).localeCompare(String(b.origin_id)))
    const sentValues = {
      ...formData.values,
      ...Object.fromEntries(
        associatedFields.map((input) => [
          input.field,
          sortedRows(
            originValuesOf(form.find((other) => other.field === input.associated_to)).map(
              (originId) => ({
                origin_id: originId,
                ids: formData.values[input.field]?.[originId] ?? [],
              }),
            ),
          ),
        ]),
      ),
    }
    const storedValues = {
      ...(supply.settings?.values || {}),
      ...Object.fromEntries(
        associatedFields.map((input) => [
          input.field,
          sortedRows(supply.settings?.values?.[input.field] ?? []),
        ]),
      ),
    }
    const storedClass = Object.fromEntries(
      form
        .filter((input) => input.type === 'selectdinamic')
        .map((input) => [
          input.field,
          input.cardinality === 'multiple'
            ? (supply[input.field] ?? [])
            : (supply[input.field] ?? null),
        ]),
    )
    const countFiles = (item) =>
      item instanceof File
        ? 1
        : item && typeof item === 'object'
          ? Object.values(item).reduce((total, other) => total + countFiles(other), 0)
          : 0
    return (
      Object.keys(changedFields({ name: formData.name, description: formData.description }, supply))
        .length > 0 ||
      Object.keys(changedFields(sentValues, storedValues)).length > 0 ||
      Object.keys(changedFields(formData.class ?? {}, storedClass)).length > 0 ||
      countFiles(formData.photos) > 0 ||
      (formData.deleted_files?.length ?? 0) > 0
    )
  })()

  const handleSubmit = async (event) => {
    event.preventDefault()
    if (!hasChanges) {
      Toast.fire({ icon: 'info', title: 'No hay cambios para guardar' })
      return
    }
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
      confirmButtonText: 'Sí, actualizar',
      cancelButtonText: 'Cancelar',
    }).then(async (result) => {
      if (result.isConfirmed) {
        try {
          const associatedFields = form.filter(
            (input) => input.type === 'associated' && input.model,
          )
          const sortedRows = (rows) =>
            [...rows]
              .map((row) => ({ origin_id: row.origin_id, ids: [...row.ids].sort() }))
              .sort((a, b) => String(a.origin_id).localeCompare(String(b.origin_id)))
          const sentValues = {
            ...formData.values,
            ...Object.fromEntries(
              associatedFields.map((input) => [
                input.field,
                sortedRows(
                  originValuesOf(form.find((other) => other.field === input.associated_to)).map(
                    (originId) => ({
                      origin_id: originId,
                      ids: formData.values[input.field]?.[originId] ?? [],
                    }),
                  ),
                ),
              ]),
            ),
          }
          const storedValues = {
            ...(supply.settings?.values || {}),
            ...Object.fromEntries(
              associatedFields.map((input) => [
                input.field,
                sortedRows(supply.settings?.values?.[input.field] ?? []),
              ]),
            ),
          }
          const storedClass = Object.fromEntries(
            form
              .filter((input) => input.type === 'selectdinamic')
              .map((input) => [
                input.field,
                input.cardinality === 'multiple'
                  ? (supply[input.field] ?? [])
                  : (supply[input.field] ?? null),
              ]),
          )
          const changedValues = changedFields(sentValues, storedValues)
          const changedClass = changedFields(formData.class ?? {}, storedClass)
          const countFiles = (item) =>
            item instanceof File
              ? 1
              : item && typeof item === 'object'
                ? Object.values(item).reduce((total, other) => total + countFiles(other), 0)
                : 0
          const hasPhotos = countFiles(formData.photos) > 0
          const response = await onSubmit(supply.id, {
            ...changedFields({ name: formData.name, description: formData.description }, supply),
            ...(Object.keys(changedValues).length ? { values: changedValues } : {}),
            ...(Object.keys(changedClass).length ? { class: changedClass } : {}),
            ...(hasPhotos ? { photos: formData.photos } : {}),
            ...(formData.deleted_files?.length ? { deleted_files: formData.deleted_files } : {}),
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
          if (error?.offline) return
          if (error.errors?.fields) {
            Toast.fire({
              icon: 'info',
              title: error.errors.fields[0],
            })
            return
          }
          notifyHiddenError(error.errors, ['name', 'description', 'photos.', 'values.'])
          setSentData(formData)
          setValidated(true)
        }
      } else {
        Toast.fire({
          icon: 'info',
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

  const rollColorOptions = () => {
    const fabric = catalogsData?.[catalogKey(fabricField)]?.[formData.class?.[fabricField.field]]
    return (fabric?.colors ?? []).map((color) => ({ value: color.id, label: color.name }))
  }

  const optionsOf = (input) =>
    isRollColor(input)
      ? rollColorOptions()
      : input?.type === 'select'
        ? Object.values(input.options || {}).map((opt) => ({
            value: opt.trim(),
            label: opt.trim(),
          }))
        : Object.values(catalogsData?.[catalogKey(input ?? {})] || {}).map((opt) => ({
            value: opt.id,
            label: dataGet(
              Object.values(models).find((value) => value?.model === input?.model)?.option,
              opt,
              '',
            ),
          }))

  const optionsWithInactive = (input, selectedIds) => {
    const options = optionsOf(input).map((opt) => ({ ...opt, name: opt.label }))
    const optionPath = Object.values(models).find((value) => value?.model === input?.model)?.option
    const saved =
      (input.type === 'associated'
        ? supply.associated?.[input.field]
        : supply.related?.[input.field]) ?? []
    const inactive = saved
      .filter(
        (item) => selectedIds.includes(item.id) && !options.some((opt) => opt.value === item.id),
      )
      .map((item) => ({
        value: item.id,
        name: dataGet(optionPath, item, ''),
        label: `${dataGet(optionPath, item, '')} (INACTIVO)`,
        inactive: true,
      }))
    return [...inactive, ...options]
  }

  const photosOf = (input, originId) =>
    originId === null
      ? (formData.photos?.[input.field] ?? [])
      : (formData.photos?.[input.field]?.[originId] ?? [])

  const filesOf = (input, originId) =>
    input.cardinality !== 'multiple' && photosOf(input, originId).length
      ? []
      : (supply.files ?? []).filter(
          (file) =>
            file.settings?.field === input.field &&
            (file.settings?.origin_id ?? null) === originId &&
            !formData.deleted_files?.includes(file.id),
        )

  const setPhotos = (input, originId, update) => {
    setFormData((prev) => {
      const current =
        originId === null
          ? (prev.photos[input.field] ?? [])
          : (prev.photos[input.field]?.[originId] ?? [])
      return {
        ...prev,
        photos: {
          ...prev.photos,
          [input.field]:
            originId === null
              ? update(current)
              : { ...prev.photos[input.field], [originId]: update(current) },
        },
      }
    })
  }

  const addPhotos = (input, originId) => (files) =>
    setPhotos(input, originId, (current) =>
      input.cardinality === 'multiple' ? [...current, ...files] : files.slice(0, 1),
    )

  const removePhoto = (input, originId) => (index) =>
    setPhotos(input, originId, (current) => current.filter((_, i) => i !== index))

  const removeFile = (id) =>
    setFormData((prev) => ({ ...prev, deleted_files: [...prev.deleted_files, id] }))

  return (
    <CCard className="mb-4 p-3 p-md-4 shadow-sm border-0 animate-fade-in">
      <div className="d-flex align-items-center mb-3">
        <IoMdArrowDropright className="text-kanri-red" size={35} />
        <span className="fw-bold fs-5 font-montserrat">Editar Insumo</span>
      </div>
      <CForm className="row g-3 needs-validation px-0 py-3 p-md-4" onSubmit={handleSubmit}>
        <CCol md={6}>
          <CFormLabel htmlFor="field-name" className="d-flex gap-2 font-inter align-items-center">
            <TextInitial size={15} /> Nombre
            <span className="required-mark">*</span>
          </CFormLabel>
          <CFormInput
            id="field-name"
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
              <small className="font-inter">Dato válido</small>
            </div>
          </CFormFeedback>
        </CCol>
        <CCol md={6}>
          <CFormLabel
            htmlFor="field-description"
            className="d-flex gap-2 font-inter align-items-center"
          >
            <TextInitial size={15} /> Descripción
            <span className="required-mark">*</span>
          </CFormLabel>
          <CFormInput
            id="field-description"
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
              <small className="font-inter">Dato válido</small>
            </div>
          </CFormFeedback>
        </CCol>
        {supply_type?.settings?.form?.map((input) => {
          if (input.type === 'photo') {
            return (
              <CCol md={6} key={input.id}>
                <CFormLabel className="d-flex gap-2 font-inter align-items-center">
                  <Camera size={15} /> {normalize(input.label)}
                  {input.rules?.includes('required') && <span className="required-mark">*</span>}
                </CFormLabel>
                <div
                  className={`p-2 border rounded-3 bg-white ${errorsOf(`photos.${input.field}`) ? 'border-danger' : ''}`}
                >
                  <PhotoPicker
                    id={`photo-${input.field}`}
                    multiple={input.cardinality === 'multiple'}
                    files={filesOf(input, null)}
                    uploads={photosOf(input, null)}
                    onAdd={addPhotos(input, null)}
                    onRemoveUpload={removePhoto(input, null)}
                    onRemoveFile={removeFile}
                  />
                </div>
                {errorsOf(`photos.${input.field}`) && (
                  <div className="invalid-feedback d-block">
                    {errorsOf(`photos.${input.field}`).map((error, index) => (
                      <div key={index} className="d-flex align-items-center gap-1">
                        <BadgeAlert size={13} />
                        <small className="font-inter">{error}</small>
                      </div>
                    ))}
                  </div>
                )}
              </CCol>
            )
          }

          if (input.type === 'associated') {
            if (
              form.find(
                (other) =>
                  other.type === 'associated' && other.associated_to === input.associated_to,
              ) !== input
            ) {
              return null
            }
            const origin = form.find((other) => other.field === input.associated_to)
            const fields = form.filter(
              (other) => other.type === 'associated' && other.associated_to === input.associated_to,
            )
            const originIds = originValuesOf(origin)
            const originOptions = origin ? optionsWithInactive(origin, originIds) : []
            return (
              <CCol md={12} key={`associated-${input.associated_to}`}>
                <CFormLabel className="d-flex gap-2 font-inter align-items-center">
                  <TextInitial size={15} />{' '}
                  {fields.map((field) => normalize(field.label)).join(' y ')} por{' '}
                  {normalize(origin?.label)}
                  {fields.some((field) => field.rules?.includes('required')) && (
                    <span className="required-mark">*</span>
                  )}
                </CFormLabel>
                {originIds.length === 0 ? (
                  <div className="assoc-empty font-inter">
                    Elija primero {origin?.label?.toLowerCase()}.
                  </div>
                ) : (
                  <div className="assoc-cards">
                    {originIds.map((originId, index) => {
                      const originOption = originOptions.find(
                        (opt) => String(opt.value) === String(originId),
                      )
                      const fieldErrors = (field) =>
                        field.model
                          ? [
                              ...(errorsOf(`values.${field.field}.${index}.origin_id`) ?? []),
                              ...(errorsOf(`values.${field.field}.${index}.ids`) ?? []),
                            ]
                          : (errorsOf(`photos.${field.field}.${originId}`) ?? [])
                      return (
                        <div
                          key={originId}
                          className={`assoc-card ${fields.some((field) => fieldErrors(field).length) ? 'is-invalid' : ''}`}
                        >
                          <div className="assoc-card-head font-poppins">
                            <span className="text-truncate">{originOption?.name ?? originId}</span>
                            {originOption?.inactive && (
                              <span className="chip-inactive font-inter">INACTIVO</span>
                            )}
                            <span className="assoc-card-count font-inter">
                              {fields
                                .map(
                                  (field) =>
                                    `${field.model ? (formData.values?.[field.field]?.[originId] ?? []).length : filesOf(field, originId).length + photosOf(field, originId).length} ${field.label.toLowerCase()}`,
                                )
                                .join(' · ')}
                            </span>
                          </div>
                          <div className="assoc-card-body">
                            {fields.map((field) => {
                              const selectedIds = formData.values?.[field.field]?.[originId] ?? []
                              const fieldOptions = field.model
                                ? optionsWithInactive(field, selectedIds)
                                : []
                              return (
                                <div key={field.field} className="d-flex flex-column gap-1">
                                  <div className="d-flex align-items-center gap-2">
                                    <span className="assoc-label font-inter">{field.label}</span>
                                    <CellError messages={fieldErrors(field)} />
                                  </div>
                                  {field.model ? (
                                    <Select
                                      noOptionsMessage={noOptions('opciones')}
                                      isMulti
                                      options={fieldOptions}
                                      value={fieldOptions.filter((opt) =>
                                        selectedIds.includes(opt.value),
                                      )}
                                      onChange={(selected) =>
                                        setFormData((prev) => ({
                                          ...prev,
                                          values: {
                                            ...prev.values,
                                            [field.field]: {
                                              ...prev.values[field.field],
                                              [originId]: (selected ?? []).map(
                                                (item) => item.value,
                                              ),
                                            },
                                          },
                                        }))
                                      }
                                      components={checkSelectComponents}
                                      closeMenuOnSelect={false}
                                      hideSelectedOptions={false}
                                      isSearchable
                                      filterOption={customFilterOption}
                                      className="font-montserrat w-100 text-start"
                                      placeholder="Seleccione..."
                                      menuPortalTarget={document.body}
                                      menuPosition="fixed"
                                      styles={getSelectStyles({
                                        isInvalid: !!fieldErrors(field).length,
                                        isMulti: true,
                                      })}
                                    />
                                  ) : (
                                    <PhotoPicker
                                      id={`photo-${field.field}-${originId}`}
                                      multiple={field.cardinality === 'multiple'}
                                      files={filesOf(field, originId)}
                                      uploads={photosOf(field, originId)}
                                      onAdd={addPhotos(field, originId)}
                                      onRemoveUpload={removePhoto(field, originId)}
                                      onRemoveFile={removeFile}
                                    />
                                  )}
                                </div>
                              )
                            })}
                          </div>
                        </div>
                      )
                    })}
                  </div>
                )}
                {fields.map(
                  (field) =>
                    errorsOf(`values.${field.field}`) && (
                      <div key={field.field} className="invalid-feedback d-block">
                        {errorsOf(`values.${field.field}`).map((error, index) => (
                          <div key={index} className="d-flex align-items-center gap-1">
                            <BadgeAlert size={13} />
                            <small className="font-inter">{error}</small>
                          </div>
                        ))}
                      </div>
                    ),
                )}
              </CCol>
            )
          }

          const options =
            input.type === 'select'
              ? optionsOf(input)
              : optionsWithInactive(input, [formData.class?.[input.field] ?? []].flat())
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
                {input?.rules?.includes('required') && <span className="required-mark">*</span>}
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
                    aria-label={normalize(input?.label)}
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
                  noOptionsMessage={
                    isRollColor(input)
                      ? () => 'Primero elige una tela con colores'
                      : noOptions('opciones')
                  }
                  isMulti={input?.cardinality === 'multiple'}
                  components={input?.cardinality === 'multiple' ? checkSelectComponents : undefined}
                  closeMenuOnSelect={input?.cardinality !== 'multiple'}
                  hideSelectedOptions={false}
                  isClearable={!input?.rules?.includes('required')}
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
                  isOptionDisabled={(option) =>
                    isRollColor(input) &&
                    (formData?.class?.[input.field] ?? []).length >= MAX_ROLL_COLORS &&
                    !(formData?.class?.[input.field] ?? []).includes(option.value)
                  }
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
                        ...(fabricField && colorField && input.field === fabricField.field
                          ? { [colorField.field]: [] }
                          : {}),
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
            onClick={() =>
              confirmLeave(hasChanges, () =>
                onChangeView({ name: 'list', title: 'Listar Insumos' }),
              )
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
      </CForm>
    </CCard>
  )
}

export default Edit
