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
import {
  Save,
  ArrowLeftCircle,
  BadgeCheck,
  BadgeAlert,
  TextInitial,
  ListChecks,
} from 'lucide-react'
import { Toast } from '@/components/Toast'
import { changedFields } from '@/utils/changedFields'
import { confirmAction, confirmLeave } from '@/components/ConfirmDialog'
import LoadingForm from '@/components/LoadingForm'
import { useSelector } from 'react-redux'
import { notifyHiddenError } from '@/utils/notifyHiddenError'

const Edit = ({ size, onChangeView, onSubmit, errors }) => {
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
    if (size) {
      setFormData({
        name: size.name || '',
        description: size.description || '',
        code: size.settings.code || '',
        finished_product: !!size.settings.finished_product,
      })
    }
  }, [size])

  const hasChanges =
    Object.keys(
      changedFields(
        {
          name: formData.name,
          description: formData.description,
          settings: { code: formData.code, finished_product: formData.finished_product },
        },
        size,
      ),
    ).length > 0

  const handleSubmit = async (event) => {
    event.preventDefault()
    const confirmed = await confirmAction({
      title: 'Editar Talla',
      html: 'Se guardará la nueva información de la talla en el sistema.',
      confirmText: 'Sí, actualizar',
    })
    if (!confirmed) return
    try {
      const inf = {
        name: formData.name,
        description: formData.description,
        settings: {
          code: formData.code,
          finished_product: formData.finished_product,
        },
      }
      const response = await onSubmit(size.id, changedFields(inf, size))
      setValidated(true)
      Toast.fire({
        icon: 'success',
        title: response.message,
      })
      setFormData({
        name: '',
        description: '',
        finished_product: false,
      })
      onChangeView({ name: 'list', title: 'Listar Tallas' })
    } catch (error) {
      if (error?.offline) return
      if (error.errors?.fields) {
        Toast.fire({
          icon: 'info',
          title: error.errors.fields[0],
        })
        return
      }
      notifyHiddenError(error.errors, [
        'name',
        'description',
        'settings.code',
        'settings.finished_product',
      ])
      setSentData(formData)
      setValidated(true)
    }
  }

  const handleChange = (e) => {
    const { name, value } = e.target

    setFormData((prev) => ({
      ...prev,
      [name]: value.toUpperCase(),
    }))
  }

  if (!size) {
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
        <span className="fw-bold fs-5 font-montserrat">Editar Talla</span>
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
        <CCol md={6}>
          <CFormLabel htmlFor="field-code" className="d-flex gap-2 font-inter align-items-center">
            <TextInitial size={15} /> Código
            <span className="required-mark">*</span>
          </CFormLabel>
          <CFormInput
            id="field-code"
            maxLength={10}
            type="text"
            name="code"
            value={formData.code}
            onChange={handleChange}
            invalid={!!errorsOf('settings.code')}
            valid={!errorsOf('settings.code') && formData.code !== '' && showValid('settings.code')}
            className="font-montserrat custom-input"
          />
          <CFormFeedback invalid>
            {errorsOf('settings.code')?.map((error, index) => (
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
          <CFormLabel className="d-flex gap-2 font-inter align-items-center">
            <ListChecks size={15} /> ¿Aplica a Producto Terminado?
          </CFormLabel>
          <div className="px-2 border rounded-3 d-flex align-items-center bg-white input-box">
            <CFormCheck
              id="field-finished-product"
              name="finished_product"
              label={
                <span className="font-montserrat">
                  Selecciona si la talla aplica a producto terminado
                </span>
              }
              checked={formData.finished_product}
              onChange={(e) => {
                setFormData((prev) => ({
                  ...prev,
                  finished_product: e.target.checked,
                }))
              }}
              valid={formData.finished_product && showValid('finished_product')}
            />
          </div>
          <CFormFeedback
            invalid
            className={!!errorsOf('settings.finished_product') ? 'd-block' : 'd-none'}
          >
            {errorsOf('settings.finished_product')?.map((error, index) => (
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
        <div className="d-flex justify-content-between align-items-center gap-2 mt-4 mt-md-5">
          <CButton
            className="d-flex align-items-center gap-2 font-poppins  btn-primary-revolve me-2"
            onClick={() =>
              confirmLeave(hasChanges, () => onChangeView({ name: 'list', title: 'Listar Tallas' }))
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
