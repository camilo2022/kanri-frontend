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
} from 'lucide-react'
import { Toast } from '@/components/Toast'
import Swal from 'sweetalert2'
import * as FaIcons from 'react-icons/fa'
import LoadingForm from '@/components/LoadingForm'
import { useSelector } from 'react-redux'

const Edit = ({ module, onChangeView, onSubmit, errors }) => {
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
  const [currentPage, setCurrentPage] = useState(1)
  const iconsPerPage = 80
  const [formData, setFormData] = useState({
    name: '',
    icon: '',
  })

  const changedData = () =>
    Object.fromEntries(
      ['name', 'icon']
        .filter((key) => formData[key] !== (module[key] || ''))
        .map((key) => [key, formData[key]]),
    )

  useEffect(() => {
    if (module) {
      setFormData({
        name: module.name || '',
        icon: module.icon || '',
      })
    }
  }, [module])

  const handleSubmit = async (event) => {
    event.preventDefault()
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
      confirmButtonText: 'Si, actualizar',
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
          })
          onChangeView({ name: 'list', title: 'Listar Módulos' })
        } catch (error) {
          if (error.errors?.fields) {
            Toast.fire({
              icon: 'info',
              title: error.errors.fields[0],
            })
            return
          }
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

  if (!module) {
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
        <CCol md={6}>
          <CFormLabel className="d-flex gap-2 font-inter align-items-center">
            <TextInitial size={15} /> Nombre
          </CFormLabel>
          <CFormInput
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
              <small className="font-inter">Dato Válido</small>
            </div>
          </CFormFeedback>
        </CCol>
        <CCol md={6}>
          <CFormLabel className="d-flex gap-2 font-inter align-items-center">
            <CirclePile size={15} />
            Icono
          </CFormLabel>
          <CDropdown className="w-100" autoClose="outside">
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
                {formData.icon || 'Selecciona un icono...'}
              </CDropdownToggle>
            </CInputGroup>
            <CDropdownMenu className="w-100 p-3 shadow border-0 rounded-3 dropdown-scroll">
              <CFormInput
                placeholder="Escribe para filtrar (ej: home, user...)"
                className="mb-3 sticky-top shadow-sm"
                value={searchTerm}
                onChange={handleSearch}
                onClick={(e) => e.stopPropagation()}
              />
              <div className="d-flex flex-wrap gap-2 justify-content-center mb-3 min-h-150">
                {currentIcons.length > 0 ? (
                  currentIcons.map((iconName) => {
                    const IconComponent = FaIcons[iconName]
                    return (
                      <CButton
                        key={iconName}
                        variant="ghost"
                        className={`p-2 rounded-3 ${formData.icon === iconName ? 'bg-primary text-white' : 'btn-light'}`}
                        title={iconName}
                        onClick={() => setFormData({ ...formData, icon: iconName })}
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
        <div className="d-flex justify-content-between align-items-center gap-2 mt-4 mt-md-5">
          <CButton
            className="d-flex align-items-center gap-2 font-poppins  btn-primary-revolve me-2"
            onClick={() => onChangeView({ name: 'list', title: 'Listar Módulos' })}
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
