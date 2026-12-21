import { useState } from 'react'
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
  CInputGroup,
  CSpinner,
} from '@coreui/react'
import Select from 'react-select'
import { getSelectStyles } from '@/components/StyleManagementCollection'
import { IoMdArrowDropright } from 'react-icons/io'
import { useEffect } from 'react'
import {
  Save,
  ArrowLeftCircle,
  BadgeCheck,
  BadgeAlert,
  TextInitial,
  ListChecks,
  FileCheckCorner,
} from 'lucide-react'
import { Toast } from '@/components/Toast'
import { changedFields } from '@/utils/changedFields'
import Swal from 'sweetalert2'
import LoadingForm from '@/components/LoadingForm'
import { useSelector } from 'react-redux'
import noOptions from '@/utils/noOptions'
import { customFilterOption } from '@/utils/filterOption'
import { notifyHiddenError } from '@/utils/notifyHiddenError'

const FieldErrors = ({ messages }) =>
  messages ? (
    <div className="invalid-feedback d-block">
      {messages.map((error, index) => (
        <div key={index} className="d-flex align-items-center gap-1">
          <BadgeAlert size={13} />
          <small className="font-inter">{error}</small>
        </div>
      ))}
    </div>
  ) : null

const Edit = ({ supply_type, onChangeView, onSubmit, errors }) => {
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
    if (supply_type) {
      setFormData({
        name: supply_type.name || '',
        description: supply_type.description || '',
        settings: supply_type.settings || {},
      })
    }
  }, [supply_type])

  const handleSubmit = async (event) => {
    event.preventDefault()
    if (!hasChanges) {
      Toast.fire({ icon: 'info', title: 'No hay cambios para guardar' })
      return
    }
    Swal.fire({
      title: 'Editar Tipo de Insumo',
      html: `<div style="font-size:14px">
              Se guardará la nueva información del tipo de insumo en el sistema.<br/>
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
          const inf = {
            name: formData.name,
            description: formData.description,
            settings: {
              ...formData.settings,
              has_supplies: formData.settings.has_supplies,
              in_technical_sheet: formData.settings.in_technical_sheet,
              in_production_order: formData.settings.in_production_order,
              paragraph: formData.settings.paragraph,
            },
          }
          const response = await onSubmit(supply_type.id, changedFields(inf, supply_type))
          setValidated(true)
          Toast.fire({
            icon: 'success',
            title: response.message,
          })
          onChangeView({ name: 'list', title: 'Listar Tipos de Insumo' })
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
            'settings.paragraph',
            'name',
            'description',
            'settings.has_supplies',
            'settings.in_technical_sheet',
            'settings.in_production_order',
          ])
          setSentData(formData)
          setValidated(true)
          Toast.fire({
            icon: 'error',
            title: 'La acción no se pudo realizar',
          })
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

  const paragraphOptions = [
    { label: 'TELA', value: 'fabric' },
    { label: 'ROLLO', value: 'roll' },
  ]

  const isInvalidParagraph = !!errorsOf('settings.paragraph')
  const isValidParagraph =
    !errorsOf('settings.paragraph') &&
    formData.settings?.paragraph !== '' &&
    showValid('settings.paragraph')

  if (!supply_type) {
    return (
      <LoadingForm
        title="Cargando formulario"
        subtitle="Un momento mientras se carga la información..."
        height="400px"
      />
    )
  }

  const hasChanges =
    formData.settings !== undefined &&
    Object.keys(
      changedFields(
        {
          name: formData.name,
          description: formData.description,
          settings: {
            ...formData.settings,
            has_supplies: formData.settings.has_supplies,
            in_technical_sheet: formData.settings.in_technical_sheet,
            in_production_order: formData.settings.in_production_order,
            paragraph: formData.settings.paragraph,
          },
        },
        supply_type,
      ),
    ).length > 0

  return (
    <CCard className="mb-4 p-3 p-md-4 shadow-sm border-0 animate-fade-in">
      <div className="d-flex align-items-center mb-3">
        <IoMdArrowDropright className="text-kanri-red" size={35} />
        <span className="fw-bold fs-5 font-montserrat">Editar Tipo de Insumo</span>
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
          <CFormLabel className="d-flex gap-2 font-inter align-items-center">
            <ListChecks size={15} /> ¿Tiene insumos?
          </CFormLabel>
          <div className="px-2 border rounded-3 d-flex align-items-center bg-white input-box">
            <CFormCheck
              id="has_supplies"
              name="has_supplies"
              checked={!!formData?.settings?.has_supplies}
              onChange={(e) => {
                setFormData((prev) => ({
                  ...prev,
                  settings: {
                    ...prev.settings,
                    has_supplies: e.target.checked,
                  },
                }))
              }}
              label={
                <label htmlFor="has_supplies" className="font-montserrat cursor-pointer mb-0">
                  Selecciona si el tipo de insumo tendrá insumos
                </label>
              }
              valid={formData?.settings?.has_supplies && showValid('settings')}
            />
          </div>
          <FieldErrors messages={errorsOf('settings.has_supplies')} />
          <CFormFeedback valid>
            <div className="d-flex align-items-center gap-1">
              <BadgeCheck size={13} />
              <small className="font-inter">Dato válido</small>
            </div>
          </CFormFeedback>
        </CCol>
        <CCol md={6}>
          <CFormLabel className="d-flex gap-2 font-inter align-items-center">
            <FileCheckCorner size={15} /> ¿Pertenece a la ficha técnica?
          </CFormLabel>
          <div className="px-2 border rounded-3 d-flex align-items-center bg-white input-box">
            <CFormCheck
              id="field-in-technical-sheet"
              name="in_technical_sheet"
              label={
                <span className="font-montserrat">Selecciona si pertenece a la ficha tecnica</span>
              }
              checked={!!formData?.settings?.in_technical_sheet}
              onChange={(e) => {
                setFormData((prev) => ({
                  ...prev,
                  settings: {
                    ...prev.settings,
                    in_technical_sheet: e.target.checked,
                  },
                }))
              }}
              valid={formData?.settings?.in_technical_sheet && showValid('settings')}
            />
          </div>
          <FieldErrors messages={errorsOf('settings.in_technical_sheet')} />
          <CFormFeedback valid>
            <div className="d-flex align-items-center gap-1">
              <BadgeCheck size={13} />
              <small className="font-inter">Dato válido</small>
            </div>
          </CFormFeedback>
        </CCol>
        <CCol md={6}>
          <CFormLabel className="d-flex gap-2 font-inter align-items-center">
            <ListChecks size={15} /> ¿Pertenece a la orden de producción?
          </CFormLabel>
          <div className="px-2 border rounded-3 d-flex align-items-center bg-white input-box">
            <CFormCheck
              id="field-in-production-order"
              name="in_production_order"
              label={
                <span className="font-montserrat">
                  Selecciona si pertenece a la orden de producción
                </span>
              }
              checked={!!formData?.settings?.in_production_order}
              onChange={(e) => {
                setFormData((prev) => ({
                  ...prev,
                  settings: {
                    ...prev.settings,
                    in_production_order: e.target.checked,
                    paragraph: '',
                  },
                }))
              }}
              valid={formData?.settings?.in_production_order && showValid('settings')}
            />
          </div>
          <FieldErrors messages={errorsOf('settings.in_production_order')} />
          <CFormFeedback valid>
            <div className="d-flex align-items-center gap-1">
              <BadgeCheck size={13} />
              <small className="font-inter">Dato válido</small>
            </div>
          </CFormFeedback>
        </CCol>
        <CCol md={6}>
          <CFormLabel
            htmlFor="field-paragraph"
            className="d-flex gap-2 font-inter align-items-center"
          >
            <ListChecks size={15} /> ¿A que apartado pertenece?
          </CFormLabel>
          <CInputGroup>
            <Select
              inputId="field-paragraph"
              noOptionsMessage={noOptions('opciones')}
              name="paragraph"
              value={
                paragraphOptions.find(
                  (opt) => String(opt.value) === String(formData?.settings?.paragraph),
                ) ?? null
              }
              onChange={(selected) => {
                setFormData((prev) => ({
                  ...prev,
                  settings: {
                    ...prev.settings,
                    paragraph: selected?.value ?? '',
                  },
                }))
              }}
              options={paragraphOptions}
              isDisabled={!formData.settings?.in_production_order}
              isSearchable
              filterOption={customFilterOption}
              className="w-100 font-montserrat"
              placeholder="Seleccione una opción"
              menuPortalTarget={document.body}
              menuPosition="fixed"
              styles={getSelectStyles({
                isInvalid: isInvalidParagraph,
                isValid: isValidParagraph,
              })}
            />
            <CFormFeedback invalid className={isInvalidParagraph ? 'd-block' : 'd-none'}>
              {errorsOf('settings.paragraph')?.map((error, index) => (
                <div key={index} className="d-flex align-items-center gap-1">
                  <BadgeAlert size={13} />
                  <small className="font-inter ws-pre-line">{error}</small>
                </div>
              ))}
            </CFormFeedback>
            <CFormFeedback valid className={isValidParagraph ? 'd-block' : 'd-none'}>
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
                onChangeView({ name: 'list', title: 'Listar Tipos de Insumo' }),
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
