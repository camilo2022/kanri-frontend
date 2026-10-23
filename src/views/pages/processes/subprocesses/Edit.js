import { useState, useEffect } from 'react'
import {
  CCard,
  CFormInput,
  CCol,
  CButton,
  CForm,
  CFormFeedback,
  CFormLabel,
  CFormCheck,
} from '@coreui/react'
import { IoMdArrowDropright } from 'react-icons/io'
import {
  Save,
  ArrowLeftCircle,
  BadgeCheck,
  BadgeAlert,
  TextInitial,
  Workflow,
  FileCheckCorner,
} from 'lucide-react'
import { Toast } from '@/components/Toast'
import Swal from 'sweetalert2'
import LoadingForm from '@/components/LoadingForm'

const Edit = ({ process, subprocess, onChangeView, onSubmit, errors }) => {
  const [validated, setValidated] = useState(false)
  const [formData, setFormData] = useState({})

  useEffect(() => {
    if (subprocess) {
      setFormData({
        process_id: process.id,
        name: subprocess.name || '',
        description: subprocess.description || '',
        operations: subprocess.settings.operations,
        in_technical_sheet: subprocess.settings.in_technical_sheet || false,
        in_production_order: subprocess.settings.in_production_order || false,
      })
    }
  }, [subprocess])

  const handleSubmit = async (event) => {
    event.preventDefault()
    Swal.fire({
      title: 'Editar Subproceso',
      html: `<div style="font-size:14px">
              Se guardará la nueva información del subproceso en el sistema.<br/>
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
        try {
          const inf = {
            process_id: formData.process_id,
            name: formData.name,
            description: formData.description,
            settings: {
              operations: formData.operations,
              in_technical_sheet: formData.in_technical_sheet,
              in_production_order: formData.in_production_order,
            },
          }
          const response = await onSubmit(subprocess?.id, inf)
          setValidated(true)
          Toast.fire({
            icon: 'success',
            title: response.message,
          })
          setFormData({})
          onChangeView({ name: 'list', title: 'Listar Subprocesos' })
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

  const handleChange = (e) => {
    const { name, value } = e.target

    setFormData((prev) => ({
      ...prev,
      [name]: value.toUpperCase(),
    }))
  }

  if (!(subprocess && formData)) {
    return (
      <LoadingForm
        title="Cargando información del subproceso"
        subtitle="Un momento mientras se obtienen los datos..."
        height="400px"
      />
    )
  }

  return (
    <CCard className="mb-4 p-3 p-md-4 shadow-sm border-0 animate-fade-in">
      <div className="d-flex align-items-center mb-3">
        <IoMdArrowDropright className="text-kanri-red" size={35} />
        <span className="fw-bold fs-5 font-montserrat">Editar Subproceso</span>
      </div>
      <CForm className="row g-3 needs-validation px-0 py-3 p-md-4" onSubmit={handleSubmit}>
        <CCol md={4}>
          <CFormLabel className="d-flex gap-2 font-inter align-items-center">
            <TextInitial size={15} /> Nombre
            <span className="required-mark">*</span>
          </CFormLabel>
          <CFormInput
            type="text"
            name="name"
            value={formData.name}
            onChange={handleChange}
            invalid={!!errors?.name}
            valid={!errors?.name && formData.name !== '' && validated}
            className="font-montserrat input-custom"
          />
          <CFormFeedback invalid>
            {errors?.name?.map((error, index) => (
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
        <CCol md={4}>
          <CFormLabel className="d-flex gap-2 font-inter align-items-center">
            <TextInitial size={15} /> Descripción
            <span className="required-mark">*</span>
          </CFormLabel>
          <CFormInput
            type="text"
            name="description"
            value={formData.description}
            onChange={handleChange}
            invalid={!!errors?.description}
            valid={!errors?.description && formData.description !== '' && validated}
            className="font-montserrat custom-input"
          />
          <CFormFeedback invalid>
            {errors?.description?.map((error, index) => (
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
        <CCol md={4}>
          <CFormLabel className="d-flex gap-2 font-inter align-items-center">
            <Workflow size={15} /> ¿Tiene Operaciones?
          </CFormLabel>
          <div className="px-2 border rounded-3 d-flex align-items-center bg-white input-box">
            <CFormCheck
              name="operations"
              label={
                <span className="font-montserrat">Selecciona si el proceso tiene operaciones</span>
              }
              checked={formData.operations}
              onChange={(e) => {
                setFormData((prev) => ({
                  ...prev,
                  operations: e.target.checked,
                }))
              }}
              valid={formData.operations && validated}
            />
          </div>
          <CFormFeedback valid>
            <div className="d-flex align-items-center gap-1">
              <BadgeCheck size={13} />
              <small className="font-inter">Dato Válido</small>
            </div>
          </CFormFeedback>
        </CCol>

        <CCol md={6}>
          <CFormLabel className="d-flex gap-2 font-inter align-items-center">
            <FileCheckCorner size={15} /> ¿Pertenece a la ficha técnica?
          </CFormLabel>
          <div className="px-2 border rounded-3 d-flex align-items-center bg-white input-box">
            <CFormCheck
              name="in_technical_sheet"
              label={
                <span className="font-montserrat">
                  Selecciona si el subproceso pertenece a la ficha tecnica
                </span>
              }
              checked={formData.in_technical_sheet}
              onChange={(e) => {
                setFormData((prev) => ({
                  ...prev,
                  in_technical_sheet: e.target.checked,
                }))
              }}
              valid={formData.in_technical_sheet && validated}
            />
          </div>
          <CFormFeedback valid>
            <div className="d-flex align-items-center gap-1">
              <BadgeCheck size={13} />
              <small className="font-inter">Dato Válido</small>
            </div>
          </CFormFeedback>
        </CCol>
        <CCol md={6}>
          <CFormLabel className="d-flex gap-2 font-inter align-items-center">
            <FileCheckCorner size={15} /> ¿Pertenece a la orden de producción?
          </CFormLabel>
          <div className="px-2 border rounded-3 d-flex align-items-center bg-white input-box">
            <CFormCheck
              name="in_production_order"
              label={
                <span className="font-montserrat">
                  Selecciona si el subproceso pertenece a la orden de producción
                </span>
              }
              checked={formData.in_production_order}
              onChange={(e) => {
                setFormData((prev) => ({
                  ...prev,
                  in_production_order: e.target.checked,
                }))
              }}
              valid={formData.in_production_order && validated}
            />
          </div>
          <CFormFeedback valid>
            <div className="d-flex align-items-center gap-1">
              <BadgeCheck size={13} />
              <small className="font-inter">Dato Válido</small>
            </div>
          </CFormFeedback>
        </CCol>
        <div className="d-flex justify-content-between align-items-center gap-2 mt-4">
          <CButton
            className="d-flex align-items-center gap-2 font-poppins  btn-primary-revolve me-2"
            onClick={() => {
              onChangeView({ name: 'list', title: 'Listar Subprocesos' })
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
      </CForm>
    </CCard>
  )
}

export default Edit
