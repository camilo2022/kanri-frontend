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
import { Save, ArrowLeftCircle, BadgeCheck, BadgeAlert, TextInitial, ListTree } from 'lucide-react'
import { Toast } from '@/components/Toast'
import { changedFields } from '@/utils/changedFields'
import Swal from 'sweetalert2'
import { confirmLeave } from '@/components/ConfirmDialog'
import LoadingForm from '@/components/LoadingForm'
import Select from 'react-select'
import { getSelectStyles } from '@/components/StyleManagementCollection'
import { useSelector } from 'react-redux'
import noOptions from '@/utils/noOptions'
import { customFilterOption } from '@/utils/filterOption'
import { notifyHiddenError } from '@/utils/notifyHiddenError'

const Edit = ({ typology, onChangeView, onSubmit, errors, processes }) => {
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
    if (typology) {
      setFormData({
        name: typology.name || '',
        description: typology.description || '',
        processes: typology.processes.map((p) => ({ value: p.id, label: p.name })),
        code: typology.settings.code || '',
      })
    }
  }, [typology])

  const isInvalid = Object.keys(errors).some((key) => key.startsWith('processes'))
  const isValid =
    !Object.keys(errors).some((key) => key.startsWith('processes')) &&
    formData?.processes?.length > 0 &&
    showValid('processes')

  const hasChanges =
    !!typology &&
    Object.keys(
      changedFields(
        {
          name: formData.name,
          description: formData.description,
          processes: formData.processes?.map((p) => p.value),
          settings: { code: formData.code },
        },
        { ...typology, processes: typology.processes.map((p) => p.id) },
      ),
    ).length > 0

  const handleSubmit = async (event) => {
    event.preventDefault()
    if (!hasChanges) {
      Toast.fire({ icon: 'info', title: 'No hay cambios para guardar' })
      return
    }
    Swal.fire({
      title: 'Editar Tipología',
      html: `<div style="font-size:14px">
              Se guardará la nueva información la tipología en el sistema.<br/>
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
            typology.id,
            changedFields(
              {
                name: formData.name,
                description: formData.description,
                processes: formData.processes.map((p) => p.value),
                settings: { code: formData.code },
              },
              { ...typology, processes: typology.processes.map((p) => p.id) },
            ),
          )
          setValidated(true)
          Toast.fire({
            icon: 'success',
            title: response.message,
          })
          onChangeView({ name: 'list', title: 'Listar Tipologías' })
        } catch (error) {
          if (error?.offline) return
          if (error.errors?.fields) {
            Toast.fire({
              icon: 'info',
              title: error.errors.fields[0],
            })
            return
          }
          notifyHiddenError(error.errors, ['name', 'description', 'settings.code'])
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
      [name]: value.toUpperCase(),
    }))
  }

  if (!typology || !Array.isArray(processes)) {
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
        <span className="fw-bold fs-5 font-montserrat">Editar Tipología</span>
      </div>
      <CForm className="row g-3 needs-validation px-0 py-3 p-md-4" onSubmit={handleSubmit}>
        <CCol md={4}>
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
        <CCol md={4}>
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
        <CCol md={4}>
          <CFormLabel htmlFor="field-code" className="d-flex gap-2 font-inter align-items-center">
            <TextInitial size={15} /> Código
            <span className="required-mark">*</span>
          </CFormLabel>
          <CFormInput
            id="field-code"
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
        <CCol md={12}>
          <CFormLabel
            htmlFor="field-processes"
            className="d-flex gap-2 font-inter align-items-center"
          >
            <ListTree size={15} /> Procesos Asociados
            <span className="required-mark">*</span>
          </CFormLabel>
          <Select
            inputId="field-processes"
            noOptionsMessage={noOptions('procesos')}
            isMulti
            name="processes"
            value={formData.processes}
            onChange={(selectedOptions) => {
              setFormData({
                ...formData,
                processes: selectedOptions,
              })
            }}
            options={processes.map((p) => ({ value: p.id, label: p.name }))}
            isDisabled={!processes}
            isSearchable
            filterOption={customFilterOption}
            className="font-montserrat"
            placeholder="Selecciona uno o varios..."
            styles={getSelectStyles({ isInvalid: isInvalid, isValid: isValid, isMulti: true })}
          />
          <CFormFeedback invalid className={isInvalid ? 'd-block' : 'd-none'}>
            {Object.keys(errors)
              .filter((key) => key.startsWith('processes'))
              .map((e) => (
                <div key={e} className="d-flex align-items-center gap-1">
                  <BadgeAlert size={13} />
                  <small className="font-inter">
                    {e.includes('.') ? `Elemento ${+e.split('.')[1] + 1}. ` : ''}
                    {errorsOf(e)}
                  </small>
                </div>
              ))}
          </CFormFeedback>
          <CFormFeedback valid className={isValid ? 'd-block' : 'd-none'}>
            <div className="d-flex align-items-center gap-1">
              <BadgeCheck size={13} />
              <small className="font-inter">Dato válido</small>
            </div>
          </CFormFeedback>
        </CCol>
        <div className="d-flex justify-content-between align-items-center gap-2 mt-4 mt-md-5">
          <CButton
            className="d-flex align-items-center gap-2 font-poppins btn-primary-revolve me-2"
            onClick={() =>
              confirmLeave(hasChanges, () =>
                onChangeView({ name: 'list', title: 'Listar Tipologías' }),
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
