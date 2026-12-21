import { useState } from 'react'
import {
  CCard,
  CFormInput,
  CCol,
  CButton,
  CForm,
  CFormFeedback,
  CFormLabel,
  CInputGroup,
  CSpinner,
} from '@coreui/react'
import Select from 'react-select'
import { getSelectStyles } from '@/components/StyleManagementCollection'
import { IoMdArrowDropright } from 'react-icons/io'
import { useEffect } from 'react'
import { Save, ArrowLeftCircle, BadgeCheck, BadgeAlert, TextInitial } from 'lucide-react'
import { Toast } from '@/components/Toast'
import { changedFields } from '@/utils/changedFields'
import Swal from 'sweetalert2'
import { confirmLeave } from '@/components/ConfirmDialog'
import LoadingForm from '@/components/LoadingForm'
import { useSelector } from 'react-redux'
import noOptions from '@/utils/noOptions'
import { customFilterOption } from '@/utils/filterOption'
import { notifyHiddenError } from '@/utils/notifyHiddenError'

const Edit = ({ roles, permission, onChangeView, onSubmit, errors }) => {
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

  useEffect(() => {
    if (permission) {
      setFormData({
        name: permission.name || '',
        title: permission.title || '',
        description: permission.description || '',
        role_id: permission.roles[0]?.id || '',
      })
    }
  }, [permission])

  const hasChanges =
    !!permission &&
    Object.keys(changedFields(formData, { ...permission, role_id: permission.roles[0]?.id }))
      .length > 0

  const handleSubmit = async (event) => {
    event.preventDefault()
    if (!hasChanges) {
      Toast.fire({ icon: 'info', title: 'No hay cambios para guardar' })
      return
    }
    Swal.fire({
      title: 'Editar Permiso',
      html: `<div style="font-size:14px">
              Se guardará la nueva información del permiso en el sistema.<br/>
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
          const response = await onSubmit(
            permission.id,
            changedFields(formData, { ...permission, role_id: permission.roles[0]?.id }),
          )
          setValidated(true)
          Toast.fire({
            icon: 'success',
            title: response.message,
          })
          setFormData({
            name: '',
            title: '',
            description: '',
            role_id: '',
          })
          onChangeView({ name: 'list', title: 'Listar Permisos' })
        } catch (error) {
          if (error?.offline) return
          if (error.errors?.fields) {
            Toast.fire({
              icon: 'info',
              title: error.errors.fields[0],
            })
            return
          }
          notifyHiddenError(error.errors, ['role_id', 'name', 'title', 'description'])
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

  const handleChange = (e) => {
    const { name, value } = e.target

    setFormData((prev) => ({
      ...prev,
      [name]: value,
    }))
  }

  const roleOptions = Array.isArray(roles)
    ? roles.map((role) => ({ label: role.title, value: role.id }))
    : []

  const isInvalidRole = !!errorsOf('role_id')
  const isValidRole = !errorsOf('role_id') && formData.role_id !== '' && showValid('role_id')

  if (!(Array.isArray(roles) && permission)) {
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
      <div className="d-flex align-items-center mb-3">
        <IoMdArrowDropright className="text-kanri-red" size={35} />
        <span className="fw-bold fs-5 font-montserrat">Editar Permiso</span>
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
            disabled
            onChange={handleChange}
            invalid={!!errorsOf('name')}
            valid={!errorsOf('name') && formData.name !== '' && showValid('name')}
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
        </CCol>
        <CCol md={6}>
          <CFormLabel htmlFor="field-title" className="d-flex gap-2 font-inter align-items-center">
            <TextInitial size={15} /> Título
            <span className="required-mark">*</span>
          </CFormLabel>
          <CFormInput
            id="field-title"
            type="text"
            name="title"
            value={formData.title}
            onChange={handleChange}
            invalid={!!errorsOf('title')}
            valid={!errorsOf('title') && formData.title !== '' && showValid('title')}
            className="font-montserrat input-custom"
          />
          <CFormFeedback invalid>
            {errorsOf('title')?.map((error, index) => (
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
          <CInputGroup>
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
              className="font-montserrat input-custom rounded"
            />
            <CFormFeedback invalid>
              {errorsOf('description')?.map((error, index) => (
                <div key={index} className="d-flex align-items-center gap-1">
                  <BadgeAlert size={13} />
                  <small className="font-inter ws-pre-line">{error}</small>
                </div>
              ))}
            </CFormFeedback>
            <CFormFeedback valid>
              <div className="d-flex align-items-center gap-1">
                <BadgeCheck size={13} />
                <small className="font-inter">Dato válido</small>
              </div>
            </CFormFeedback>
          </CInputGroup>
        </CCol>
        <CCol md={6}>
          <CFormLabel
            htmlFor="field-role_id"
            className="d-flex gap-2 font-inter align-items-center"
          >
            <TextInitial size={15} /> Rol
            <span className="required-mark">*</span>
          </CFormLabel>
          <CInputGroup>
            <Select
              inputId="field-role_id"
              noOptionsMessage={noOptions('roles')}
              name="role_id"
              value={
                roleOptions.find((opt) => String(opt.value) === String(formData.role_id)) ?? null
              }
              onChange={(selected) =>
                handleChange({
                  target: { name: 'role_id', value: String(selected?.value ?? '') },
                })
              }
              options={roleOptions}
              isDisabled={!Array.isArray(roles)}
              isSearchable
              filterOption={customFilterOption}
              className="w-100 font-montserrat"
              placeholder="Seleccione un rol"
              menuPortalTarget={document.body}
              menuPosition="fixed"
              styles={getSelectStyles({ isInvalid: isInvalidRole, isValid: isValidRole })}
            />
            <CFormFeedback invalid className={isInvalidRole ? 'd-block' : 'd-none'}>
              {errorsOf('role_id')?.map((error, index) => (
                <div key={index} className="d-flex align-items-center gap-1">
                  <BadgeAlert size={13} />
                  <small className="font-inter ws-pre-line">{error}</small>
                </div>
              ))}
            </CFormFeedback>
            <CFormFeedback valid className={isValidRole ? 'd-block' : 'd-none'}>
              <div className="d-flex align-items-center gap-1">
                <BadgeCheck size={13} />
                <small className="font-inter">Dato válido</small>
              </div>
            </CFormFeedback>
          </CInputGroup>
        </CCol>
        <div className="d-flex justify-content-between align-items-center gap-2 mt-4 mt-md-5">
          <CButton
            className="d-flex align-items-center gap-2 font-poppins  btn-primary-revolve me-2"
            onClick={() =>
              confirmLeave(hasChanges, () =>
                onChangeView({ name: 'list', title: 'Listar Permisos' }),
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
