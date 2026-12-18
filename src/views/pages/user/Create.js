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
  CInputGroupText,
  CSpinner,
} from '@coreui/react'
import { IoMdArrowDropright } from 'react-icons/io'
import {
  UserRound,
  Lock,
  Save,
  ArrowLeftCircle,
  BadgeCheck,
  BadgeAlert,
  Eye,
  EyeOff,
} from 'lucide-react'
import { Toast } from '@/components/Toast'
import Swal from 'sweetalert2'
import { confirmLeave } from '@/components/ConfirmDialog'
import useFormChanges from '@/hooks/useFormChanges'
import Select from 'react-select'
import { getSelectStyles } from '@/components/StyleManagementCollection'
import LoadingForm from '@/components/LoadingForm'
import { useSelector } from 'react-redux'
import noOptions from '@/utils/noOptions'

const Create = ({ onChangeView, onSubmit, errors, employees }) => {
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
  const [formData, setFormData] = useState({
    employee_id: '',
    password: '',
    password_confirmation: '',
  })

  const hasChanges = useFormChanges(formData)
  const [showPassword, setShowPassword] = useState(false)
  const [showPasswordConfir, setShowPasswordConfir] = useState(false)
  const isInvalid = !!errorsOf('employee_id')
  const isValid =
    !errorsOf('employee_id') && formData.employee_id !== '' && showValid('employee_id')

  const handleSubmit = async (event) => {
    event.preventDefault()
    Swal.fire({
      title: 'Crear usuario',
      html: `<div style="font-size:14px">
              Se guardará la información del usuario en el sistema.<br/>
              <strong>¿Deseas continuar?</strong>
            </div>`,
      icon: 'question',
      showCancelButton: true,
      confirmButtonColor: '#3085d6',
      cancelButtonColor: '#d33',
      confirmButtonText: 'Si, crear',
      cancelButtonText: 'Cancelar',
    }).then(async (result) => {
      if (result.isConfirmed) {
        try {
          const response = await onSubmit(formData)
          setValidated(true)
          Toast.fire({
            icon: 'success',
            title: response.message,
          })
          setFormData({
            employee_id: '',
            password: '',
            password_confirmation: '',
          })
          onChangeView({ name: 'list', title: 'Listar Usuarios', id: null })
        } catch (error) {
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

  const customFilterOption = (option, rawInput) => {
    const words = rawInput.toLowerCase().split(' ')
    const label = option.label.toLowerCase()
    return words.every((word) => label.includes(word))
  }

  if (!Array.isArray(employees)) {
    return (
      <LoadingForm
        title="Cargando formulario"
        subtitle="Un momento mientras se carga el formulario..."
        height="400px"
      />
    )
  }

  return (
    <CCard className="mb-4 p-3 p-md-4 shadow-sm border-0 animate-fade-in">
      <div className="d-flex align-items-center mb-3">
        <IoMdArrowDropright className="text-kanri-red" size={35} />
        <span className="fw-bold fs-5 font-montserrat">Crear Usuario</span>
      </div>
      <CForm className="row g-3 needs-validation px-0 py-3 p-md-4" onSubmit={handleSubmit}>
        <CCol md={12}>
          <CFormLabel
            htmlFor="field-employee_id"
            className="d-flex gap-2 font-inter align-items-center"
          >
            <UserRound size={15} /> Empleado
            <span className="required-mark">*</span>
          </CFormLabel>
          <Select
            inputId="field-employee_id"
            noOptionsMessage={noOptions('empleados')}
            name="employee_id"
            value={
              Array.isArray(employees)
                ? (employees
                    ?.map((employee) => ({
                      value: employee.id,
                      label: `${employee?.person?.names || ''} ${employee?.person?.last_names || ''} | ${employee?.person?.document || ''} | ${employee?.position?.name || ''}`,
                    }))
                    .find((opt) => opt.value === formData.employee_id) ?? null)
                : null
            }
            onChange={(selected) =>
              handleChange({
                target: {
                  name: 'employee_id',
                  value: selected?.value || '',
                },
              })
            }
            invalid={!!errorsOf('employee_id')}
            valid={
              !errorsOf('employee_id') && formData.employee_id !== '' && showValid('employee_id')
            }
            options={
              Array.isArray(employees)
                ? employees
                    .filter((employee) => employee.position)
                    .map((employee) => ({
                      value: employee.id,
                      label: `${employee?.person?.names || ''} ${employee?.person?.last_names || ''} | ${employee?.person?.document || ''} | ${employee?.position?.name || ''}`,
                    }))
                : []
            }
            isDisabled={!Array.isArray(employees)}
            isSearchable
            filterOption={customFilterOption}
            className="w-100 font-montserrat"
            placeholder={'Seleccione un empleado'}
            menuPortalTarget={document.body}
            menuPosition="fixed"
            styles={getSelectStyles({ isInvalid: isInvalid, isValid: isValid })}
          />
          <CFormFeedback invalid className={isInvalid ? 'd-block' : 'd-none'}>
            {errorsOf('employee_id')?.map((error, index) => (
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
        </CCol>
        <CCol md={6} className="mb-4">
          <CFormLabel
            htmlFor="field-password"
            className="d-flex gap-2 font-inter align-items-center"
          >
            <Lock size={15} /> Contraseña
            <span className="required-mark">*</span>
          </CFormLabel>
          <CInputGroup>
            <CFormInput
              type={showPassword ? 'text' : 'password'}
              id="field-password"
              name="password"
              value={formData.password}
              onChange={handleChange}
              invalid={!!errorsOf('password')}
              valid={!errorsOf('password') && formData.password !== '' && showValid('password')}
              className="font-montserrat input-custom"
            />
            <CInputGroupText
              className="cursor-pointer rounded-end"
              role="button"
              tabIndex={0}
              aria-label={showPassword ? 'Ocultar contraseña' : 'Mostrar contraseña'}
              onClick={() => {
                if (!formData.password) return
                setShowPassword(!showPassword)
              }}
              onKeyDown={(e) => {
                if (e.key !== 'Enter' && e.key !== ' ') return
                e.preventDefault()
                if (!formData.password) return
                setShowPassword(!showPassword)
              }}
            >
              {showPassword ? <EyeOff size={15} /> : <Eye size={15} />}
            </CInputGroupText>
            <CFormFeedback invalid>
              {errorsOf('password')?.map((error, index) => (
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
        <CCol md={6} className="mb-4">
          <CFormLabel
            htmlFor="field-password_confirmation"
            className="d-flex gap-2 font-inter align-items-center"
          >
            <Lock size={15} /> Confirmar contraseña
            <span className="required-mark">*</span>
          </CFormLabel>
          <CInputGroup>
            <CFormInput
              type={showPasswordConfir ? 'text' : 'password'}
              id="field-password_confirmation"
              name="password_confirmation"
              value={formData.password_confirmation}
              onChange={handleChange}
              invalid={!!errorsOf('password_confirmation') || !!errorsOf('password')}
              valid={
                !errorsOf('password_confirmation') &&
                formData.password_confirmation !== '' &&
                !errorsOf('password') &&
                showValid('password_confirmation')
              }
              className="font-montserrat input-custom"
            />
            <CInputGroupText
              className="cursor-pointer rounded-end"
              role="button"
              tabIndex={0}
              aria-label={showPasswordConfir ? 'Ocultar contraseña' : 'Mostrar contraseña'}
              onClick={() => {
                if (!formData.password_confirmation) return
                setShowPasswordConfir(!showPasswordConfir)
              }}
              onKeyDown={(e) => {
                if (e.key !== 'Enter' && e.key !== ' ') return
                e.preventDefault()
                if (!formData.password_confirmation) return
                setShowPasswordConfir(!showPasswordConfir)
              }}
            >
              {showPasswordConfir ? <EyeOff size={15} /> : <Eye size={15} />}
            </CInputGroupText>
            <CFormFeedback invalid>
              {[
                ...(errorsOf('password_confirmation') || []),
                ...(errorsOf('password')?.filter(
                  (error) => error === 'Las contraseñas no coinciden.',
                ) || []),
              ].map((error, index) => (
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
        <div className="d-flex justify-content-between align-items-center gap-2 mb-4">
          <CButton
            className="d-flex align-items-center gap-2 font-poppins  btn-primary-revolve me-2"
            onClick={() =>
              confirmLeave(hasChanges, () =>
                onChangeView({ name: 'list', title: 'Listar Usuarios', id: null }),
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

export default Create
