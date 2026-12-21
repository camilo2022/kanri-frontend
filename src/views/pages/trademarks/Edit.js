import { useState } from 'react'
import {
  CCard,
  CFormInput,
  CCol,
  CButton,
  CForm,
  CFormFeedback,
  CFormLabel,
  CSpinner,
} from '@coreui/react'
import { IoMdArrowDropright } from 'react-icons/io'
import { useEffect } from 'react'
import { Save, ArrowLeftCircle, BadgeCheck, BadgeAlert, TextInitial } from 'lucide-react'
import { Toast } from '@/components/Toast'
import { changedFields } from '@/utils/changedFields'
import { revokePreview } from '@/utils/revokePreview'
import Swal from 'sweetalert2'
import Select from 'react-select'
import { getSelectStyles } from '@/components/StyleManagementCollection'
import LoadingForm from '@/components/LoadingForm'
import { confirmLeave } from '@/components/ConfirmDialog'
import { useSelector } from 'react-redux'
import LoadingImage from '@/components/LoadingImage'
import noOptions from '@/utils/noOptions'
import { customFilterOption } from '@/utils/filterOption'
import { notifyHiddenError } from '@/utils/notifyHiddenError'

const ERROR_KEYS = {
  logo: ['logo', 'logo.file'],
  cover: ['cover', 'cover.file'],
  code: ['code', 'settings.code'],
}

const Edit = ({ trademark, onChangeView, onSubmit, errors, groups }) => {
  const saving = useSelector((state) => state.saving)
  const [previews, setPreviews] = useState({ logo: null, cover: null })

  useEffect(() => () => revokePreview(previews.cover), [previews.cover])
  useEffect(() => () => revokePreview(previews.logo), [previews.logo])
  const [validated, setValidated] = useState(false)
  const [changed, setChanged] = useState({})
  const markChanged = (field) => setChanged((prev) => ({ ...prev, [field]: true }))
  const errorsOf = (field) =>
    changed[field]
      ? undefined
      : (ERROR_KEYS[field] ?? [field]).map((key) => errors?.[key]).find(Boolean)
  const checked = (field) => validated && !changed[field]
  const [formData, setFormData] = useState({})

  useEffect(() => {
    if (trademark) {
      setFormData({
        group_id: trademark.group[0]?.id || '',
        name: trademark.name || '',
        description: trademark.description || '',
        logo: trademark.logo || '',
        cover: trademark.cover || '',
        settings: trademark.settings || '',
        code: trademark.settings?.code || '',
      })
      setPreviews({ logo: trademark?.logo?.path, cover: trademark?.cover?.path })
    }
  }, [trademark])

  const hasChanges =
    !!trademark &&
    (Object.keys(
      changedFields(
        {
          group_id: formData.group_id,
          name: formData.name,
          description: formData.description,
          settings: { code: formData.code },
        },
        { ...trademark, group_id: trademark.group[0]?.id },
      ),
    ).length > 0 ||
      formData.logo?.file instanceof File ||
      formData.cover?.file instanceof File)

  const isInvalid = !!errorsOf('group_id')
  const isValid = !errorsOf('group_id') && formData.group_id !== '' && checked('group_id')

  const logoErrors = errorsOf('logo')
  const isInvalidLogo = !!logoErrors
  const isValidLogo = !logoErrors && formData.logo !== '' && checked('logo')

  const coverErrors = errorsOf('cover')
  const isInvalidCover = !!coverErrors
  const isValidCover = !coverErrors && formData.cover !== '' && checked('cover')

  const handleSubmit = async (event) => {
    event.preventDefault()
    if (!hasChanges) {
      Toast.fire({ icon: 'info', title: 'No hay cambios para guardar' })
      return
    }
    Swal.fire({
      title: 'Editar Marca',
      html: `<div style="font-size:14px">
              Se guardará la nueva información de la marca en el sistema.<br/>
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
          const payload = changedFields(
            {
              group_id: formData.group_id,
              name: formData.name,
              description: formData.description,
              settings: { code: formData.code },
            },
            { ...trademark, group_id: trademark.group[0]?.id },
          )
          if (formData.logo?.file instanceof File) payload.logo = formData.logo
          if (formData.cover?.file instanceof File) payload.cover = formData.cover
          const response = await onSubmit(trademark.id, payload)
          setValidated(true)
          Toast.fire({
            icon: 'success',
            title: response.message,
          })
          setFormData({})
          onChangeView({ name: 'list', title: 'Listar Marcas' })
        } catch (error) {
          if (error.errors?.fields) {
            Toast.fire({
              icon: 'info',
              title: error.errors.fields[0],
            })
            return
          }
          notifyHiddenError(error.errors, [
            'group_id',
            'name',
            'description',
            'logo',
            'cover',
            'settings.code',
          ])
          setChanged({})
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

  const handleChange = (e) => {
    const { name, value } = e.target
    markChanged(name)

    setFormData((prev) => ({
      ...prev,
      [name]: value.toUpperCase(),
    }))
  }

  if (!(trademark && Array.isArray(groups))) {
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
      <div className="d-flex align-items-center">
        <IoMdArrowDropright className="text-kanri-red" size={35} />
        <span className="fw-bold fs-5 font-montserrat">Editar Marca</span>
      </div>
      <CForm className="row g-3 needs-validation px-0 py-3 p-md-4" onSubmit={handleSubmit}>
        <div className="row g-4">
          <CCol md={8} lg={6} className="px-5">
            <CFormLabel
              htmlFor="field-cover"
              className="d-flex gap-2 font-inter align-items-center"
            >
              <TextInitial size={15} /> Portada del Catálogo
            </CFormLabel>
            <label
              htmlFor="field-cover"
              className="upload-area cursor-pointer position-relative rounded-3 d-flex align-items-center justify-content-center bg-light overflow-hidden shadow-sm shadow-hover bg-kanri-gray-50"
              style={{
                height: '400px',
                border: isInvalidCover
                  ? '0.5px solid #dc3545'
                  : isValidCover
                    ? '0.5px solid #198754'
                    : '0.5px solid #ccc',
                boxShadow: isInvalidCover
                  ? '0 0 10px rgba(220, 53, 69, 0.6)'
                  : isValidCover
                    ? '0 0 10px rgba(25, 135, 84, 0.6)'
                    : 'none',
              }}
            >
              {previews.cover ? (
                <LoadingImage
                  src={previews.cover}
                  className="w-100 h-100 object-fit-contain p-1"
                  alt="Cover"
                />
              ) : (
                <div className="text-center p-3">
                  <div className="bg-white rounded-circle shadow-sm d-inline-flex p-3 mb-2">
                    <Save size={24} className="text-primary" />
                  </div>
                  <p className="small mb-0 font-montserrat fw-medium">Subir Portada</p>
                  <small className="text-muted fs-2xs">Recomendado: 800x1200px</small>
                </div>
              )}
              <input
                id="field-cover"
                type="file"
                name="cover"
                onChange={(e) => {
                  const file = e.target.files[0]
                  markChanged('cover')
                  setFormData((prev) => ({
                    ...prev,
                    cover: {
                      file,
                      photo_type_id: 2,
                      photo_subtype_id: 12,
                    },
                  }))

                  setPreviews((prev) => ({
                    ...prev,
                    cover: URL.createObjectURL(file),
                  }))
                }}
                className="visually-hidden"
                accept=".jpg,.jpeg,.png"
              />
            </label>
            <CFormFeedback invalid className={isInvalidCover ? 'd-block' : 'd-none'}>
              {coverErrors?.map((error, index) => (
                <div key={index} className="d-flex align-items-center gap-1">
                  <BadgeAlert size={13} />
                  <small className="font-inter">{error}</small>
                </div>
              ))}
            </CFormFeedback>
            <CFormFeedback valid className={isValidCover ? 'd-block' : 'd-none'}>
              <div className="d-flex align-items-center gap-1">
                <BadgeCheck size={13} />
                <small className="font-inter">Dato válido</small>
              </div>
            </CFormFeedback>
          </CCol>
          <CCol md={4} lg={6} className="px-5">
            <div className="d-flex flex-column gap-3">
              <div>
                <div className="d-flex align-items-center gap-3 mb-2">
                  <label
                    htmlFor="field-logo"
                    className="upload-area cursor-pointer position-relative rounded-circle d-flex align-items-center justify-content-center bg-white shadow-sm overflow-hidden flex-shrink-0"
                    style={{
                      width: '80px',
                      height: '80px',
                      border: isInvalidLogo
                        ? '0.5px solid #dc3545'
                        : isValidLogo
                          ? '0.5px solid #198754'
                          : '0.5px solid #ccc',
                      boxShadow: isInvalidLogo
                        ? '0 0 10px rgba(220, 53, 69, 0.6)'
                        : isValidLogo
                          ? '0 0 10px rgba(25, 135, 84, 0.6)'
                          : 'none',
                    }}
                  >
                    {previews.logo ? (
                      <LoadingImage
                        src={previews.logo}
                        className="w-100 h-100 object-fit-contain p-1"
                        alt="Logo"
                      />
                    ) : (
                      <BadgeCheck size={20} className="text-muted" />
                    )}
                    <input
                      id="field-logo"
                      aria-label="Subir logo de la marca"
                      type="file"
                      name="logo"
                      onChange={(e) => {
                        const file = e.target.files[0]
                        markChanged('logo')
                        setFormData((prev) => ({
                          ...prev,
                          logo: {
                            file,
                            photo_type_id: 2,
                            photo_subtype_id: 11,
                          },
                        }))

                        setPreviews((prev) => ({
                          ...prev,
                          logo: URL.createObjectURL(file),
                        }))
                      }}
                      className="visually-hidden"
                      accept="image/*"
                    />
                  </label>
                  <div>
                    <CFormLabel
                      htmlFor="field-logo"
                      className="d-flex gap-2 font-inter align-items-center"
                    >
                      <TextInitial size={15} /> Logo de la Marca
                      <span className="required-mark">*</span>
                    </CFormLabel>
                    <small className="text-muted font-inter">
                      Click sobre el círculo para subir
                    </small>
                  </div>
                </div>
                <CFormFeedback invalid className={isInvalidLogo ? 'd-block' : 'd-none'}>
                  {logoErrors?.map((error, index) => (
                    <div key={index} className="d-flex align-items-center gap-1">
                      <BadgeAlert size={13} />
                      <small className="font-inter">{error}</small>
                    </div>
                  ))}
                </CFormFeedback>
                <CFormFeedback valid className={isValidLogo ? 'd-block' : 'd-none'}>
                  <div className="d-flex align-items-center gap-1">
                    <BadgeCheck size={13} />
                    <small className="font-inter">Dato válido</small>
                  </div>
                </CFormFeedback>
              </div>
              <div className="w-100">
                <CFormLabel
                  htmlFor="field-name"
                  className="d-flex gap-2 font-inter align-items-center"
                >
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
                  valid={!errorsOf('name') && formData.name !== '' && checked('name')}
                  className="font-montserrat input-custom"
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
              </div>
              <div className="w-100">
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
                    !errorsOf('description') &&
                    formData.description !== '' &&
                    checked('description')
                  }
                  className="font-montserrat input-custom"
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
              </div>
              <div className="w-100">
                <CFormLabel
                  htmlFor="field-group_id"
                  className="d-flex gap-2 font-inter align-items-center"
                >
                  <TextInitial size={15} /> Grupo
                  <span className="required-mark">*</span>
                </CFormLabel>
                <Select
                  inputId="field-group_id"
                  noOptionsMessage={noOptions('grupos')}
                  name="group_id"
                  value={
                    Array.isArray(groups)
                      ? (groups
                          ?.map((group) => ({
                            value: group.id,
                            label: group.name,
                          }))
                          .find((opt) => opt.value === formData.group_id) ?? null)
                      : null
                  }
                  onChange={(selected) => {
                    markChanged('group_id')
                    setFormData((prev) => ({
                      ...prev,
                      ['group_id']: selected?.value,
                    }))
                  }}
                  invalid={!!errorsOf('group_id')}
                  valid={!errorsOf('group_id') && formData.group_id !== '' && checked('group_id')}
                  options={
                    Array.isArray(groups)
                      ? groups.map((group) => ({
                          value: group.id,
                          label: group.name,
                        }))
                      : []
                  }
                  isDisabled={!Array.isArray(groups)}
                  isSearchable
                  filterOption={customFilterOption}
                  className="w-100 font-montserrat"
                  placeholder={'Seleccione un grupo'}
                  menuPortalTarget={document.body}
                  menuPosition="fixed"
                  styles={getSelectStyles({ isInvalid: isInvalid, isValid: isValid })}
                />
                <CFormFeedback invalid className={isInvalid ? 'd-block' : 'd-none'}>
                  {errorsOf('group_id')?.map((error, index) => (
                    <div key={index} className="d-flex align-items-center gap-1">
                      <BadgeAlert size={13} />
                      <small className="font-inter">{error}</small>
                    </div>
                  ))}
                </CFormFeedback>
                <CFormFeedback valid className={isValid ? 'd-block' : 'd-none'}>
                  <div className="d-flex align-items-center gap-1">
                    <BadgeCheck size={13} />
                    <small className="font-inter">Dato válido</small>
                  </div>
                </CFormFeedback>
              </div>
              <div className="w-100">
                <CFormLabel
                  htmlFor="field-code"
                  className="d-flex gap-2 font-inter align-items-center"
                >
                  <TextInitial size={15} /> Código
                  <span className="required-mark">*</span>
                </CFormLabel>
                <CFormInput
                  id="field-code"
                  type="text"
                  name="code"
                  value={formData.code}
                  onChange={handleChange}
                  invalid={!!errorsOf('code')}
                  valid={!errorsOf('code') && formData.code !== '' && checked('code')}
                  className="font-montserrat input-custom"
                />
                <CFormFeedback invalid>
                  {errorsOf('code')?.map((error, index) => (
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
              </div>
            </div>
          </CCol>
        </div>
        <div className="d-flex justify-content-between align-items-center gap-2 mt-4 mt-md-5">
          <CButton
            className="d-flex align-items-center gap-2 font-poppins  btn-primary-revolve me-2"
            onClick={() =>
              confirmLeave(hasChanges, () => onChangeView({ name: 'list', title: 'Listar Marcas' }))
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
