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
import { useEffect } from 'react'
import {
  UserRound,
  AtSign,
  Lock,
  Save,
  ArrowLeftCircle,
  BadgeCheck,
  BadgeAlert,
  Eye,
  EyeOff,
  Info,
} from 'lucide-react'
import { Toast } from '@/components/Toast'
import { changedFields } from '@/utils/changedFields'
import Swal from 'sweetalert2'
import { confirmLeave } from '@/components/ConfirmDialog'
import LoadingForm from '@/components/LoadingForm'
import { useSelector } from 'react-redux'
import { notifyHiddenError } from '@/utils/notifyHiddenError'

const Edit = ({ user, onChangeView, onSubmit, errors }) => {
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

  useEffect(() => {
    if (user) {
      setFormData({
        employee_id: user.employee.id || '',
        password: '',
        password_confirmation: '',
      })
    }
  }, [user])

  const [showPassword, setShowPassword] = useState(false)
  const [showPasswordConfir, setShowPasswordConfir] = useState(false)

  const hasChanges =
    Object.keys(
      changedFields({ employee_id: formData.employee_id }, { employee_id: user?.employee?.id }),
    ).length > 0 ||
    formData.password !== '' ||
    formData.password_confirmation !== ''

  const handleSubmit = async (event) => {
    event.preventDefault()
    if (!hasChanges) {
      Toast.fire({ icon: 'info', title: 'No hay cambios para guardar' })
      return
    }
    Swal.fire({
      title: 'Editar Usuario',
      html: `<div style="font-size:14px">
              Se guardará la nueva información del usuario en el sistema.<br/>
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
          const response = await onSubmit(user.id, {
            ...changedFields(
              { employee_id: formData.employee_id },
              { employee_id: user.employee.id },
            ),
            ...(formData.password
              ? {
                  password: formData.password,
                  password_confirmation: formData.password_confirmation,
                }
              : {}),
          })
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
          if (error?.offline) return
          if (error.errors?.fields) {
            Toast.fire({
              icon: 'info',
              title: error.errors.fields[0],
            })
            return
          }
          notifyHiddenError(error.errors, ['employee_id', 'password', 'password_confirmation'])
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

  if (!user) {
    return (
      <LoadingForm
        title="Cargando formulario"
        subtitle="Un momento mientras se carga la información del usuario..."
        height="400px"
      />
    )
  }

  return (
    <CCard className="mb-4 p-3 p-md-4 shadow-sm border-0 animate-fade-in">
      <div className="d-flex align-items-center mb-3">
        <IoMdArrowDropright className="text-kanri-red" size={35} />
        <span className="fw-bold fs-5 font-montserrat">Editar Usuario</span>
      </div>
      <CForm className="row g-3 needs-validation px-0 py-3 p-md-4" onSubmit={handleSubmit}>
        <CCol md={8}>
          <CFormLabel
            htmlFor="field-employee_id"
            className="d-flex gap-2 font-inter align-items-center"
          >
            <UserRound size={15} /> Empleado
            <span className="required-mark">*</span>
          </CFormLabel>
          <CFormInput
            id="field-employee_id"
            type="text"
            name="employee_id"
            placeholder={
              `${user?.employee?.person.names ?? ''} ${user?.employee?.person.last_names ?? ''}`.trim() +
              ` | ${user?.employee?.person.document ?? 'N/A'}` +
              ` | ${user?.employee?.position?.name ?? 'N/A'}`
            }
            disabled
            invalid={!!errorsOf('employee_id')}
            valid={
              !errorsOf('employee_id') && formData.employee_id !== '' && showValid('employee_id')
            }
            className="font-montserrat input-custom"
          />
          <CFormFeedback invalid>
            {errorsOf('employee_id')?.map((error, index) => (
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
            htmlFor="field-username"
            className="d-flex gap-2 font-inter align-items-center"
          >
            <AtSign size={15} /> Usuario
          </CFormLabel>
          <CFormInput
            id="field-username"
            type="text"
            value={user?.username ? `@${user.username}` : ''}
            disabled
            className="font-montserrat input-custom"
          />
        </CCol>
        <CCol md={6}>
          <CFormLabel
            htmlFor="field-password"
            className="d-flex gap-2 font-inter align-items-center"
          >
            <Lock size={15} /> Contraseña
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
        <CCol md={12} className="mb-4 pt-md-4 -mt-2">
          <div className="p-2 rounded-3 shadow-sm font-inter alert-note fs-xs mt-n30">
            <div className="d-flex align-items-center gap-2 mb-1 fw-bold">
              <Info size={16} />
              <span>Actualización de contraseña</span>
            </div>
            <p className="m-0 text-muted">
              Si desea actualizar la contraseña, ingrese la contraseña y confirmación. De lo
              contrario, deje los campos vacíos.
            </p>
          </div>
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

export default Edit
