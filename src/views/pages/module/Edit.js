import { useState } from 'react'
import {
  CCard,
  CFormInput,
  CCol,
  CButton,
  CForm,
  CFormCheck,
  CFormFeedback,
  CFormLabel,
  CInputGroup,
  CInputGroupText,
  CDropdown,
  CDropdownToggle,
  CDropdownMenu,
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
  CirclePile,
  Search,
  ChevronsLeft,
  ChevronsRight,
  Link,
  ListTree,
} from 'lucide-react'
import { Toast } from '@/components/Toast'
import Swal from 'sweetalert2'
import * as FaIcons from 'react-icons/fa'
import LoadingForm from '@/components/LoadingForm'
import Select from 'react-select'
import { getSelectStyles } from '@/components/StyleManagementCollection'
import { confirmLeave } from '@/components/ConfirmDialog'
import { useSelector } from 'react-redux'
import noOptions from '@/utils/noOptions'
import { customFilterOption } from '@/utils/filterOption'
import { notifyHiddenError } from '@/utils/notifyHiddenError'

const Edit = ({ module, onChangeView, onSubmit, errors, roles }) => {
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
  const [searchTerm, setSearchTerm] = useState('')
  const [iconOpen, setIconOpen] = useState(false)
  const [currentPage, setCurrentPage] = useState(1)
  const iconsPerPage = 80
  const [formData, setFormData] = useState({
    name: '',
    icon: '',
    has_submodules: true,
    url: '',
    permission_id: '',
  })

  const storedData = () => ({
    name: module.name || '',
    icon: module.icon || '',
    has_submodules: module.has_submodules ?? true,
    url: module.url || '',
    permission_id: module.permission_id || '',
  })

  const changedData = () => {
    const stored = storedData()
    return Object.fromEntries(
      Object.keys(stored)
        .filter((key) => formData[key] !== stored[key])
        .map((key) => [
          key,
          ['url', 'permission_id'].includes(key) && formData[key] === '' ? null : formData[key],
        ]),
    )
  }

  useEffect(() => {
    if (module) {
      setFormData(storedData())
    }
  }, [module])

  const hasChanges = !!module && Object.keys(changedData()).length > 0

  const handleSubmit = async (event) => {
    event.preventDefault()
    if (!hasChanges) {
      Toast.fire({ icon: 'info', title: 'No hay cambios para guardar' })
      return
    }
    Swal.fire({
      title: 'Editar Módulo',
      html: `<div style="font-size:14px">
              Se guardará la nueva información del módulo en el sistema.<br/>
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
          const response = await onSubmit(module.id, changedData())
          setValidated(true)
          Toast.fire({
            icon: 'success',
            title: response.message,
          })
          setFormData({
            name: '',
            icon: '',
            has_submodules: true,
            url: '',
            permission_id: '',
          })
          onChangeView({ name: 'list', title: 'Listar Módulos' })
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
            'icon',
            'has_submodules',
            'url',
            'permission_id',
          ])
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

  const filteredIcons = Object.keys(FaIcons).filter((iconName) =>
    iconName.toLowerCase().includes(searchTerm.toLowerCase()),
  )

  const indexOfLastIcon = currentPage * iconsPerPage
  const indexOfFirstIcon = indexOfLastIcon - iconsPerPage
  const currentIcons = filteredIcons.slice(indexOfFirstIcon, indexOfLastIcon)

  const totalPages = Math.ceil(filteredIcons.length / iconsPerPage)

  const handleSearch = (e) => {
    setSearchTerm(e.target.value)
    setCurrentPage(1)
  }

  if (!module || !Array.isArray(roles)) {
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
        <span className="fw-bold fs-5 font-montserrat">Editar Módulo</span>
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
        <CCol md={4} className="feedback-room">
          <CFormLabel className="d-flex gap-2 font-inter align-items-center">
            <CirclePile size={15} />
            Icono
            <span className="required-mark">*</span>
          </CFormLabel>
          <CDropdown
            className="w-100"
            autoClose="outside"
            visible={iconOpen}
            onShow={() => setIconOpen(true)}
            onHide={() => setIconOpen(false)}
          >
            <CInputGroup
              className={`${errorsOf('icon') ? 'is-invalid' : ''}
                          ${!errorsOf('icon') && formData.icon && showValid('icon') ? 'is-valid' : ''}`}
            >
              <CInputGroupText
                className={`
                  bg-white
                  ${errorsOf('icon') ? 'border-danger text-danger' : ''}
                  ${!errorsOf('icon') && formData.icon && showValid('icon') ? 'border-success text-success' : ''}
                `}
              >
                {formData.icon ? (
                  (() => {
                    const Icon = FaIcons[formData.icon]
                    return <Icon size={20} className="text-primary" />
                  })()
                ) : (
                  <Search size={18} className="text-muted" />
                )}
              </CInputGroupText>

              <CDropdownToggle
                caret={false}
                className={`
                  form-control text-start font-montserrat d-flex align-items-center justify-content-between input-custom
                  ${errorsOf('icon') ? 'is-invalid' : ''}
                  ${!errorsOf('icon') && formData.icon && showValid('icon') ? 'is-valid' : ''}
                `}
                variant="outline"
              >
                <span className="text-truncate">{formData.icon || 'Selecciona un icono...'}</span>
              </CDropdownToggle>
            </CInputGroup>
            <CDropdownMenu className="w-100 p-3 shadow border-0 rounded-3 dropdown-scroll">
              <CFormInput
                placeholder="Filtrar íconos..."
                className="mb-3 sticky-top shadow-sm"
                value={searchTerm}
                onChange={handleSearch}
                onClick={(e) => e.stopPropagation()}
              />
              <div className="d-flex flex-wrap align-content-start gap-2 justify-content-center mb-3 min-h-150">
                {currentIcons.length > 0 ? (
                  currentIcons.map((iconName) => {
                    const IconComponent = FaIcons[iconName]
                    return (
                      <CButton
                        key={iconName}
                        variant="ghost"
                        className={`icon-picker-item rounded-3 ${formData.icon === iconName ? 'bg-primary text-white' : 'btn-light'}`}
                        title={iconName}
                        onClick={() => {
                          setFormData({ ...formData, icon: iconName })
                          setIconOpen(false)
                        }}
                      >
                        <IconComponent size={22} />
                      </CButton>
                    )
                  })
                ) : (
                  <div className="text-muted small p-4">No se encontraron iconos.</div>
                )}
              </div>
              {totalPages > 1 && (
                <div
                  className="d-flex align-items-center justify-content-between border-top pt-2"
                  onClick={(e) => e.stopPropagation()}
                >
                  <CButton
                    size="sm"
                    variant="ghost"
                    disabled={currentPage === 1}
                    onClick={() => setCurrentPage((prev) => prev - 1)}
                  >
                    <ChevronsLeft size={16} />
                  </CButton>

                  <span className="text-muted small font-poppins">
                    Pág. <strong>{currentPage}</strong> de {totalPages}
                  </span>

                  <CButton
                    size="sm"
                    variant="ghost"
                    disabled={currentPage === totalPages}
                    onClick={() => setCurrentPage((prev) => prev + 1)}
                  >
                    <ChevronsRight size={16} />
                  </CButton>
                </div>
              )}
            </CDropdownMenu>
          </CDropdown>
          {errorsOf('icon') && (
            <div className="invalid-feedback d-block">
              {errors.icon.map((error, index) => (
                <div key={index} className="d-flex align-items-center gap-1">
                  <BadgeAlert size={13} />
                  <small className="font-inter">{error}</small>
                </div>
              ))}
            </div>
          )}
          {!errorsOf('icon') && formData.icon && showValid('icon') && (
            <div className="valid-feedback d-block">
              <div className="d-flex align-items-center gap-1">
                <BadgeCheck size={13} />
                <small className="font-inter">Dato válido</small>
              </div>
            </div>
          )}
        </CCol>
        <CCol md={4} className="feedback-room">
          <CFormLabel
            htmlFor="field-has_submodules"
            className="d-flex gap-2 font-inter align-items-center"
          >
            <ListTree size={15} /> ¿Tiene submódulos?
          </CFormLabel>
          <div className="px-2 border rounded-3 d-flex align-items-center bg-white input-box">
            <CFormCheck
              id="field-has_submodules"
              name="has_submodules"
              label={
                <span className="font-montserrat">Selecciona si el módulo agrupa submódulos</span>
              }
              checked={formData.has_submodules}
              onChange={(e) =>
                setFormData((prev) => ({
                  ...prev,
                  has_submodules: e.target.checked,
                  ...(e.target.checked ? { url: '', permission_id: '' } : {}),
                }))
              }
            />
          </div>
          {errorsOf('has_submodules') && (
            <div className="invalid-feedback d-block">
              {errorsOf('has_submodules').map((error, index) => (
                <div key={index} className="d-flex align-items-center gap-1">
                  <BadgeAlert size={13} />
                  <small className="font-inter">{error}</small>
                </div>
              ))}
            </div>
          )}
        </CCol>
        {!formData.has_submodules && (
          <>
            <CCol md={4}>
              <CFormLabel
                htmlFor="field-url"
                className="d-flex gap-2 font-inter align-items-center"
              >
                <Link size={15} />
                URL
                <span className="required-mark">*</span>
              </CFormLabel>
              <CFormInput
                id="field-url"
                type="text"
                name="url"
                value={formData.url}
                onChange={(e) => {
                  let value = e.target.value
                  value = value.replace(/^\/+/, '')
                  value = '/' + value
                  handleChange({
                    target: {
                      name: 'url',
                      value,
                    },
                  })
                }}
                invalid={!!errorsOf('url')}
                valid={!errorsOf('url') && formData.url !== '' && showValid('url')}
                className="font-montserrat input-custom"
              />
              <CFormFeedback invalid>
                {errorsOf('url')?.map((error, index) => (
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
            <CCol md={8}>
              <CFormLabel
                htmlFor="field-permission_id"
                className="d-flex gap-2 font-inter align-items-center"
              >
                <CirclePile size={15} />
                Permiso Asociado
                <span className="required-mark">*</span>
              </CFormLabel>
              <Select
                inputId="field-permission_id"
                noOptionsMessage={noOptions('permisos')}
                name="permission_id"
                placeholder="Seleccione un permiso"
                options={roles.map((role) => ({
                  label: role.name,
                  options: role.permissions?.map((perm) => ({
                    value: perm.id,
                    label: `${perm.title} (${perm.name})`,
                  })),
                }))}
                value={roles
                  .flatMap((role) => role.permissions || [])
                  .map((perm) => ({
                    value: perm.id,
                    label: `${perm.title} (${perm.name})`,
                  }))
                  .find((opt) => opt.value == formData.permission_id)}
                onChange={(selected) =>
                  setFormData((prev) => ({
                    ...prev,
                    permission_id: selected?.value || '',
                  }))
                }
                isSearchable
                filterOption={customFilterOption}
                className="w-100 font-montserrat"
                classNamePrefix="react-select"
                menuPortalTarget={document.body}
                menuPosition="fixed"
                styles={getSelectStyles({
                  isInvalid: !!errorsOf('permission_id'),
                  isValid:
                    !errorsOf('permission_id') &&
                    formData.permission_id !== '' &&
                    showValid('permission_id'),
                })}
              />
              <CFormFeedback invalid className={!!errorsOf('permission_id') ? 'd-block' : 'd-none'}>
                {errorsOf('permission_id')?.map((error, index) => (
                  <div key={index} className="d-flex align-items-center gap-1">
                    <BadgeAlert size={13} />
                    <small className="font-inter">{error}</small>
                  </div>
                ))}
              </CFormFeedback>
              <CFormFeedback
                valid
                className={
                  !errorsOf('permission_id') &&
                  formData.permission_id !== '' &&
                  showValid('permission_id')
                    ? 'd-block'
                    : 'd-none'
                }
              >
                <div className="d-flex align-items-center gap-1">
                  <BadgeCheck size={13} />
                  <small className="font-inter">Dato válido</small>
                </div>
              </CFormFeedback>
            </CCol>
          </>
        )}
        <div className="d-flex justify-content-between align-items-center gap-2 mt-4 mt-md-5">
          <CButton
            className="d-flex align-items-center gap-2 font-poppins  btn-primary-revolve me-2"
            onClick={() =>
              confirmLeave(hasChanges, () =>
                onChangeView({ name: 'list', title: 'Listar Módulos' }),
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
