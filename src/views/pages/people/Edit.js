import { useState, useEffect } from 'react'
import { confirmLeave } from '@/components/ConfirmDialog'
import {
  CCard,
  CFormInput,
  CInputGroup,
  CCol,
  CButton,
  CForm,
  CFormFeedback,
  CFormLabel,
  CSpinner,
} from '@coreui/react'
import { IoMdArrowDropright } from 'react-icons/io'
import {
  UserRound,
  Save,
  ArrowLeftCircle,
  BadgeCheck,
  BadgeAlert,
  IdCard,
  VenusAndMars,
  Droplets,
  MapPinHouse,
  Phone,
  Mail,
  Globe,
  Map,
  Building2,
  MapPin,
  Camera,
} from 'lucide-react'
import { Toast } from '@/components/Toast'
import { changedFields } from '@/utils/changedFields'
import Swal from 'sweetalert2'
import Select from 'react-select'
import { getPhonePrefixStyles, getSelectStyles } from '@/components/StyleManagementCollection'
import LoadingForm from '@/components/LoadingForm'
import { useSelector } from 'react-redux'
import LoadingImage from '@/components/LoadingImage'
import noOptions from '@/utils/noOptions'
import { customFilterOption } from '@/utils/filterOption'

const isLegalType = (personTypes, id) =>
  Array.isArray(personTypes) &&
  (
    personTypes.find((person_type) => String(person_type.id) === String(id))?.name ?? ''
  ).toUpperCase() === 'JURÍDICA'

const legalName = (person) =>
  [
    person.names,
    (person.last_names ?? '').trim().toUpperCase() === 'NO APLICA' ? '' : person.last_names,
  ]
    .filter((part) => part && String(part).trim() !== '')
    .join(' ')
    .toUpperCase()

const Edit = ({
  person,
  onChangeView,
  onSubmit,
  errors,
  genders,
  bloodTypes,
  personTypes,
  documentTypes,
  fecthDocumentTypes,
  countries,
  departments,
  cities,
  fetchDepartments,
  fetchCities,
}) => {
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
    document: '',
    names: '',
    last_names: '',
    gender_id: '',
    birth_date: '',
    blood_type_id: '',
    document_type_id: '',
    address: '',
    email: '',
    country_id: '',
    department_id: '',
    city_id: '',
    neighborhood: '',
    phone_country_id: '',
    phone: '',
    photo: '',
  })

  const [preview, setPreview] = useState(null)

  useEffect(() => {
    if (person) {
      setFormData({
        document: person.document || '',
        names: isLegalType(personTypes, person.document_type?.person_type?.[0]?.id)
          ? legalName(person)
          : person.names || '',
        last_names: person.last_names || '',
        document_type_id: person.document_type?.id || '',
        person_type_id: person.document_type?.person_type?.[0]?.id || '',
        gender_id: person.gender?.id || '',
        birth_date: person.birth_date || '',
        blood_type_id: person.blood_type?.id || '',
        address: person.address || '',
        email: person.email || '',
        country_id:
          (person.location_type === 'city'
            ? person.location?.department?.country?.id
            : person.location_type === 'department'
              ? person.location?.country?.id
              : person.location_type === 'country'
                ? person.location?.id
                : '') || '',
        department_id:
          (person.location_type === 'city'
            ? person.location?.department?.id
            : person.location_type === 'department'
              ? person.location?.id
              : '') || '',
        city_id: (person.location_type === 'city' ? person.location?.id : '') || '',
        neighborhood: person.neighborhood || '',
        phone_country_id:
          person.phone_country?.id ||
          person.location?.department?.country?.id ||
          person.location?.country?.id ||
          (person.location_type === 'country' ? person.location?.id : '') ||
          '',
        phone: person.phone || '',
        photo: person.photo || '',
      })

      setPreview(person?.photo?.path)
    }
  }, [person, personTypes])

  const isLegal = isLegalType(personTypes, formData.person_type_id)

  const isInvalid = !!errorsOf('photo')
  const isValid = !errorsOf('photo') && showValid('photo')

  const handleFileChange = (e) => {
    const file = e.target.files[0]
    if (file) {
      setFormData({ ...formData, photo: file, photo_type_id: 1, photo_subtype_id: 16 })
      const reader = new FileReader()
      reader.onloadend = () => {
        setPreview(reader.result)
      }
      reader.readAsDataURL(file)
    }
  }

  const handleSubmit = async (event) => {
    event.preventDefault()
    Swal.fire({
      title: 'Editar Persona',
      html: `<div style="font-size:14px">
              Se actualizará la información de la persona en el sistema.<br/>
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
          const data = getChanges(true)
          if ('location_type' in data || 'location_id' in data) Object.assign(data, location)
          if ('phone_country_id' in data) data.phone = formData.phone
          if (formData.photo instanceof File) {
            Object.assign(data, {
              photo: formData.photo,
              photo_type_id: formData.photo_type_id,
              photo_subtype_id: formData.photo_subtype_id,
            })
          }
          const response = await onSubmit(person.id, data)
          setValidated(true)
          Toast.fire({
            icon: 'success',
            title: response.message,
          })
          setFormData({
            document: '',
            names: '',
            last_names: '',
            document_type_id: '',
            person_type_id: '',
            gender_id: '',
            birth_date: '',
            blood_type_id: '',
            address: '',
            email: '',
            country_id: '',
            department_id: '',
            city_id: '',
            neighborhood: '',
            phone_country_id: '',
            phone: '',
            photo: '',
          })
          onChangeView({ name: 'list', title: 'Listar Personas' })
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

  const phoneCountryOptions = (countries ?? [])
    .filter((country) => country.phoneCode)
    .map((country) => ({
      label: country.label,
      value: country.value,
      phoneCode: country.phoneCode,
    }))

  const selectedDepartment = departments?.find(
    (department) => String(department.value) === String(formData.department_id),
  )

  const locationLevel = selectedDepartment?.hasCities
    ? 'city'
    : formData.country_id && departments?.length
      ? 'department'
      : 'country'

  const locationErrors = (level) => [
    ...(errorsOf(`${level}_id`) ?? []),
    ...(locationLevel === level ? (errorsOf('location_id') ?? []) : []),
  ]

  const location = formData.city_id
    ? { location_type: 'city', location_id: formData.city_id }
    : formData.department_id
      ? { location_type: 'department', location_id: formData.department_id }
      : formData.country_id
        ? { location_type: 'country', location_id: formData.country_id }
        : { location_type: '', location_id: '' }

  const getChanges = (forSubmit) =>
    changedFields(
      {
        document_type_id: formData.document_type_id,
        document: formData.document,
        names: formData.names,
        last_names: isLegal && forSubmit ? '' : formData.last_names,
        ...(isLegal
          ? {}
          : {
              gender_id: formData.gender_id,
              birth_date: formData.birth_date,
              blood_type_id: formData.blood_type_id,
            }),
        email: formData.email,
        address: formData.address,
        neighborhood: formData.neighborhood,
        phone_country_id: formData.phone_country_id,
        phone: formData.phone,
        ...location,
      },
      {
        ...person,
        names: isLegal && !forSubmit ? legalName(person) : person.names,
        document_type_id: person.document_type?.id,
        gender_id: person.gender?.id,
        blood_type_id: person.blood_type?.id,
        phone_country_id: person.phone_country?.id,
        location_id: person.location?.id,
      },
    )

  const hasChanges = Object.keys(getChanges(false)).length > 0 || formData.photo instanceof File

  const loadDocumentTypes = (id) => (id ? fecthDocumentTypes(id) : undefined)

  const handleCountryChange = (e) => {
    const { value } = e.target
    setFormData((prev) => ({
      ...prev,
      country_id: value,
      department_id: '',
      city_id: '',
      phone_country_id: value,
    }))
    fetchDepartments(value)
  }

  const handleDepartmentChange = (e) => {
    const { value } = e.target
    setFormData((prev) => ({ ...prev, department_id: value, city_id: '' }))
    const selected = departments?.find((department) => String(department.value) === String(value))
    fetchCities(selected?.hasCities ? value : null)
  }

  const handleChange = (e) => {
    const { name, value } = e.target

    setFormData((prev) => ({
      ...prev,
      [name]: value,
    }))
  }

  if (
    !(
      person &&
      Array.isArray(genders) &&
      Array.isArray(bloodTypes) &&
      Array.isArray(personTypes) &&
      (!person.document_type?.person_type?.[0]?.id || Array.isArray(documentTypes)) &&
      Array.isArray(countries) &&
      (!['city', 'department'].includes(person.location_type) || Array.isArray(departments)) &&
      (person.location_type !== 'city' || Array.isArray(cities))
    )
  ) {
    return (
      <LoadingForm
        title="Cargando formulario"
        subtitle="Un momento mientras se carga la información de la persona..."
        height="400px"
      />
    )
  }

  const personTypeOptions = personTypes.map((person_type) => ({
    label: person_type.name,
    value: person_type.id,
  }))

  const documentTypeOptions = (documentTypes ?? [])
    .filter((document_type) =>
      (document_type.settings?.validations ?? []).some(
        (validation) => !validation.deleted_at && validation.regex,
      ),
    )
    .map((document_type) => ({
      label: document_type.name,
      value: document_type.id,
    }))

  const countryOptions = (countries ?? []).map((country) => ({
    label: country.label,
    value: country.value,
  }))

  const departmentOptions = (departments ?? []).map((department) => ({
    label: department.label,
    value: department.value,
  }))

  const cityOptions = (cities ?? []).map((city) => ({ label: city.label, value: city.value }))

  const bloodTypeOptions = bloodTypes.map((blood_type) => ({
    label: blood_type.name,
    value: blood_type.id,
  }))

  const genderOptions = genders.map((gender) => ({
    label: gender.description,
    value: gender.id,
  }))

  return (
    <CCard className="mb-4 p-3 p-md-4 shadow-sm border-0 animate-fade-in">
      <div className="d-flex align-items-center mb-4">
        <IoMdArrowDropright className="text-kanri-red" size={35} />
        <span className="fw-bold fs-5 font-montserrat">Editar Persona</span>
      </div>
      <CForm className="needs-validation" onSubmit={handleSubmit}>
        <div className="row">
          <CCol md={2} className="text-center border-md-end mb-4 mb-md-0">
            <div className="avatar-picker-container">
              <div className="d-flex flex-column align-items-center mt-4 mb-4">
                <CFormLabel className="d-flex gap-2 font-inter align-items-center text-nowrap">
                  Foto
                  <span className="required-mark">*</span>
                </CFormLabel>
                <div className="position-relative mb-3 size-150">
                  <div
                    className={`rounded-circle d-flex align-items-center justify-content-center overflow-hidden w-100 h-100 bg-kanri-gray-50 transition-all photo-frame ${isInvalid ? 'is-invalid' : isValid ? 'is-valid' : ''}`}
                  >
                    {preview ? (
                      <LoadingImage
                        className="w-100 h-100 object-fit-cover"
                        src={preview}
                        alt="Preview"
                      />
                    ) : (
                      <Camera
                        size={40}
                        className={
                          isInvalid ? 'text-danger' : isValid ? 'text-success' : 'text-muted'
                        }
                      />
                    )}
                  </div>
                  <button
                    type="button"
                    aria-label="Subir foto"
                    onClick={() => document.getElementById('photo-upload').click()}
                    className="position-absolute bottom-0 end-0 bg-primary text-white rounded-circle p-2 shadow-sm d-flex align-items-center cursor-pointer border-0"
                  >
                    <Camera size={16} />
                  </button>
                  <input
                    id="photo-upload"
                    type="file"
                    name="photo"
                    hidden
                    accept=".jpg,.jpeg,.png,.webp,.avif"
                    onChange={handleFileChange}
                  />
                </div>
                <small className="text-muted font-inter">Haz clic en el icono para subir</small>
                <CFormFeedback invalid className={isInvalid ? 'd-block' : 'd-none'}>
                  {errorsOf('photo')?.map((error, index) => (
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
            </div>
          </CCol>
          <CCol md={10} className="ps-md-4 ">
            <div className="row g-3 mb-4">
              <CCol sm={6} xl={4}>
                <CFormLabel
                  htmlFor="field-names"
                  className="d-flex gap-2 font-inter align-items-center text-nowrap"
                >
                  <UserRound size={15} /> {isLegal ? 'Razón social' : 'Nombres'}
                  <span className="required-mark">*</span>
                </CFormLabel>
                <CFormInput
                  id="field-names"
                  type="text"
                  name="names"
                  value={formData.names}
                  maxLength={isLegal ? 120 : undefined}
                  onChange={(e) =>
                    handleChange({
                      target: {
                        name: e.target.name,
                        value: isLegal
                          ? e.target.value.toUpperCase().replace(/[^A-ZÁÉÍÓÚÜÑ0-9 .,&()/-]/g, '')
                          : e.target.value.toUpperCase(),
                      },
                    })
                  }
                  invalid={!!errorsOf('names')}
                  valid={!errorsOf('names') && formData.names !== '' && showValid('names')}
                  className="font-montserrat input-custom"
                />
                <CFormFeedback invalid>
                  {errorsOf('names')?.map((error, index) => (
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
              {!isLegal && (
                <CCol sm={6} xl={4}>
                  <CFormLabel
                    htmlFor="field-last_names"
                    className="d-flex gap-2 font-inter align-items-center text-nowrap"
                  >
                    <UserRound size={15} /> Apellidos
                    <span className="required-mark">*</span>
                  </CFormLabel>
                  <CFormInput
                    id="field-last_names"
                    type="text"
                    name="last_names"
                    value={formData.last_names}
                    onChange={(e) =>
                      handleChange({
                        target: { name: e.target.name, value: e.target.value.toUpperCase() },
                      })
                    }
                    invalid={!!errorsOf('last_names')}
                    valid={
                      !errorsOf('last_names') &&
                      formData.last_names !== '' &&
                      showValid('last_names')
                    }
                    className="font-montserrat input-custom"
                  />
                  <CFormFeedback invalid>
                    {errorsOf('last_names')?.map((error, index) => (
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
              )}
              <CCol sm={6} xl={4}>
                <CFormLabel
                  htmlFor="field-email"
                  className="d-flex gap-2 font-inter align-items-center text-nowrap"
                >
                  <Mail size={15} /> Correo
                </CFormLabel>
                <CFormInput
                  id="field-email"
                  type="text"
                  name="email"
                  value={formData.email}
                  onChange={handleChange}
                  invalid={(errorsOf('email') ?? []).length > 0}
                  valid={
                    !(errorsOf('email') ?? []).length && formData.email !== '' && showValid('email')
                  }
                  className="font-montserrat input-custom"
                />
                <CFormFeedback
                  invalid
                  className={(errorsOf('email') ?? []).length ? 'd-block' : ''}
                >
                  {(errorsOf('email') ?? []).map((error, index) => (
                    <div key={index} className="d-flex align-items-center gap-1">
                      <BadgeAlert size={13} className="flex-shrink-0" />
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
              </CCol>
              <CCol sm={6} xl={4}>
                <CFormLabel
                  htmlFor="field-person_type_id"
                  className="d-flex gap-2 font-inter align-items-center text-nowrap"
                >
                  <Droplets size={15} /> Tipo de Persona
                  <span className="required-mark">*</span>
                </CFormLabel>
                <Select
                  inputId="field-person_type_id"
                  noOptionsMessage={noOptions('tipos de persona')}
                  name="person_type_id"
                  value={
                    personTypeOptions.find(
                      (opt) => String(opt.value) === String(formData.person_type_id),
                    ) ?? null
                  }
                  onChange={(selected) => {
                    const value = selected?.value ?? ''
                    const nextLegal = isLegalType(personTypes, value)
                    const savedTypeId = person.document_type?.person_type?.[0]?.id
                    setFormData((prev) => ({
                      ...prev,
                      person_type_id: value,
                      document_type_id:
                        String(value) === String(savedTypeId) ? person.document_type?.id || '' : '',
                      names:
                        nextLegal && prev.names === person.names
                          ? legalName(person)
                          : !nextLegal && prev.names === legalName(person)
                            ? person.names
                            : prev.names,
                    }))
                    loadDocumentTypes(value)
                  }}
                  options={personTypeOptions}
                  isDisabled={!Array.isArray(personTypes)}
                  isSearchable
                  filterOption={customFilterOption}
                  className="w-100 font-montserrat"
                  placeholder={
                    !Array.isArray(personTypes)
                      ? 'Cargando Tipos de Persona...'
                      : 'Seleccione un Tipo de Persona'
                  }
                  menuPortalTarget={document.body}
                  menuPosition="fixed"
                  styles={getSelectStyles({
                    isInvalid: !!errorsOf('person_type_id'),
                    isValid:
                      !errorsOf('person_type_id') &&
                      formData.person_type_id !== '' &&
                      showValid('person_type_id'),
                  })}
                />
                <CFormFeedback
                  invalid
                  className={errorsOf('person_type_id') ? 'd-block' : 'd-none'}
                >
                  {errorsOf('person_type_id')?.map((error, index) => (
                    <div key={index} className="d-flex align-items-center gap-1">
                      <BadgeAlert size={13} />
                      <small className="font-inter ws-pre-line">{error}</small>
                    </div>
                  ))}
                </CFormFeedback>
                <CFormFeedback
                  valid
                  className={
                    !errorsOf('person_type_id') &&
                    formData.person_type_id !== '' &&
                    showValid('person_type_id')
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
              <CCol sm={6} xl={4}>
                <CFormLabel
                  htmlFor="field-document_type_id"
                  className="d-flex gap-2 font-inter align-items-center text-nowrap"
                >
                  <IdCard size={15} /> T. de Documento
                  <span className="required-mark">*</span>
                </CFormLabel>
                <Select
                  inputId="field-document_type_id"
                  noOptionsMessage={noOptions('tipos de documento')}
                  name="document_type_id"
                  value={
                    documentTypeOptions.find(
                      (opt) => String(opt.value) === String(formData.document_type_id),
                    ) ?? null
                  }
                  onChange={(selected) =>
                    handleChange({
                      target: { name: 'document_type_id', value: selected?.value ?? '' },
                    })
                  }
                  options={documentTypeOptions}
                  isDisabled={!Array.isArray(documentTypes)}
                  isSearchable
                  filterOption={customFilterOption}
                  className="w-100 font-montserrat"
                  placeholder={
                    !Array.isArray(documentTypes)
                      ? 'Cargando Tipos de Documentos...'
                      : 'Seleccione un tipo de documento'
                  }
                  menuPortalTarget={document.body}
                  menuPosition="fixed"
                  styles={getSelectStyles({
                    isInvalid: !!errorsOf('document_type_id'),
                    isValid:
                      !errorsOf('document_type_id') &&
                      formData.document_type_id !== '' &&
                      showValid('document_type_id'),
                  })}
                />
                <CFormFeedback
                  invalid
                  className={errorsOf('document_type_id') ? 'd-block' : 'd-none'}
                >
                  {errorsOf('document_type_id')?.map((error, index) => (
                    <div key={index} className="d-flex align-items-center gap-1">
                      <BadgeAlert size={13} />
                      <small className="font-inter ws-pre-line">{error}</small>
                    </div>
                  ))}
                </CFormFeedback>
                <CFormFeedback
                  valid
                  className={
                    !errorsOf('document_type_id') &&
                    formData.document_type_id !== '' &&
                    showValid('document_type_id')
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
              <CCol sm={6} xl={4}>
                <CFormLabel
                  htmlFor="field-document"
                  className="d-flex gap-2 font-inter align-items-center text-nowrap"
                >
                  <IdCard size={15} /> N° de Documento
                  <span className="required-mark">*</span>
                </CFormLabel>
                <CFormInput
                  id="field-document"
                  type="text"
                  name="document"
                  value={formData.document}
                  onChange={handleChange}
                  invalid={!!errorsOf('document')}
                  valid={!errorsOf('document') && formData.document !== '' && showValid('document')}
                  className="font-montserrat input-custom"
                />
                <CFormFeedback invalid>
                  {errorsOf('document')?.map((error, index) => (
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
              <CCol sm={6} xxl={3}>
                <CFormLabel
                  htmlFor="field-country_id"
                  className="d-flex gap-2 font-inter align-items-center text-nowrap"
                >
                  <Globe size={15} /> País
                  <span className="required-mark">*</span>
                </CFormLabel>
                <Select
                  inputId="field-country_id"
                  noOptionsMessage={noOptions('países')}
                  name="country_id"
                  value={
                    countryOptions.find(
                      (opt) => String(opt.value) === String(formData.country_id),
                    ) ?? null
                  }
                  onChange={(selected) =>
                    handleCountryChange({
                      target: { name: 'country_id', value: selected?.value ?? '' },
                    })
                  }
                  options={countryOptions}
                  isDisabled={!Array.isArray(countries)}
                  isSearchable
                  filterOption={customFilterOption}
                  className="w-100 font-montserrat"
                  placeholder="Seleccione un país"
                  menuPortalTarget={document.body}
                  menuPosition="fixed"
                  styles={getSelectStyles({
                    isInvalid: locationErrors('country').length > 0,
                    isValid:
                      !locationErrors('country').length &&
                      formData.country_id !== '' &&
                      showValid('country_id'),
                  })}
                />
                <CFormFeedback
                  invalid
                  className={locationErrors('country').length ? 'd-block' : 'd-none'}
                >
                  {locationErrors('country').map((error, index) => (
                    <div key={index} className="d-flex align-items-center gap-1">
                      <BadgeAlert size={13} className="flex-shrink-0" />
                      <small className="font-inter ws-pre-line">{error}</small>
                    </div>
                  ))}
                </CFormFeedback>
                <CFormFeedback
                  valid
                  className={
                    !locationErrors('country').length &&
                    formData.country_id !== '' &&
                    showValid('country_id')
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
              <CCol sm={6} xxl={3}>
                <CFormLabel
                  htmlFor="field-department_id"
                  className="d-flex gap-2 font-inter align-items-center text-nowrap"
                >
                  <Map size={15} /> Departamento
                  {(departments ?? []).length > 0 && <span className="required-mark">*</span>}
                </CFormLabel>
                <Select
                  inputId="field-department_id"
                  noOptionsMessage={noOptions('departamentos')}
                  name="department_id"
                  value={
                    departmentOptions.find(
                      (opt) => String(opt.value) === String(formData.department_id),
                    ) ?? null
                  }
                  onChange={(selected) =>
                    handleDepartmentChange({
                      target: { name: 'department_id', value: selected?.value ?? '' },
                    })
                  }
                  options={departmentOptions}
                  isDisabled={!formData.country_id || !departments?.length}
                  isSearchable
                  filterOption={customFilterOption}
                  className="w-100 font-montserrat"
                  placeholder={
                    !formData.country_id
                      ? 'Seleccione el país'
                      : !Array.isArray(departments)
                        ? 'Cargando departamentos...'
                        : departments.length
                          ? 'Seleccione un departamento'
                          : 'El país no tiene departamentos'
                  }
                  menuPortalTarget={document.body}
                  menuPosition="fixed"
                  styles={getSelectStyles({
                    isInvalid: locationErrors('department').length > 0,
                    isValid:
                      !locationErrors('department').length &&
                      formData.department_id !== '' &&
                      showValid('department_id'),
                  })}
                />
                <CFormFeedback
                  invalid
                  className={locationErrors('department').length ? 'd-block' : 'd-none'}
                >
                  {locationErrors('department').map((error, index) => (
                    <div key={index} className="d-flex align-items-center gap-1">
                      <BadgeAlert size={13} className="flex-shrink-0" />
                      <small className="font-inter ws-pre-line">{error}</small>
                    </div>
                  ))}
                </CFormFeedback>
                <CFormFeedback
                  valid
                  className={
                    !locationErrors('department').length &&
                    formData.department_id !== '' &&
                    showValid('department_id')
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
              <CCol sm={6} xxl={3}>
                <CFormLabel
                  htmlFor="field-city_id"
                  className="d-flex gap-2 font-inter align-items-center text-nowrap"
                >
                  <Building2 size={15} /> Ciudad
                  {(cities ?? []).length > 0 && <span className="required-mark">*</span>}
                </CFormLabel>
                <Select
                  inputId="field-city_id"
                  noOptionsMessage={noOptions('ciudades')}
                  name="city_id"
                  value={
                    cityOptions.find((opt) => String(opt.value) === String(formData.city_id)) ??
                    null
                  }
                  onChange={(selected) =>
                    handleChange({ target: { name: 'city_id', value: selected?.value ?? '' } })
                  }
                  options={cityOptions}
                  isDisabled={!formData.department_id || !cities?.length}
                  isSearchable
                  filterOption={customFilterOption}
                  className="w-100 font-montserrat"
                  placeholder={
                    !formData.department_id
                      ? 'Seleccione el departamento'
                      : !Array.isArray(cities)
                        ? 'Cargando ciudades...'
                        : cities.length
                          ? 'Seleccione una ciudad'
                          : 'El departamento no tiene ciudades'
                  }
                  menuPortalTarget={document.body}
                  menuPosition="fixed"
                  styles={getSelectStyles({
                    isInvalid: locationErrors('city').length > 0,
                    isValid:
                      !locationErrors('city').length &&
                      formData.city_id !== '' &&
                      showValid('city_id'),
                  })}
                />
                <CFormFeedback
                  invalid
                  className={locationErrors('city').length ? 'd-block' : 'd-none'}
                >
                  {locationErrors('city').map((error, index) => (
                    <div key={index} className="d-flex align-items-center gap-1">
                      <BadgeAlert size={13} className="flex-shrink-0" />
                      <small className="font-inter ws-pre-line">{error}</small>
                    </div>
                  ))}
                </CFormFeedback>
                <CFormFeedback
                  valid
                  className={
                    !locationErrors('city').length &&
                    formData.city_id !== '' &&
                    showValid('city_id')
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
              <CCol sm={6} xxl={3}>
                <CFormLabel
                  htmlFor="field-neighborhood"
                  className="d-flex gap-2 font-inter align-items-center text-nowrap"
                >
                  <MapPin size={15} /> Barrio
                </CFormLabel>
                <CFormInput
                  id="field-neighborhood"
                  type="text"
                  name="neighborhood"
                  value={formData.neighborhood}
                  onChange={(e) =>
                    handleChange({
                      target: { name: e.target.name, value: e.target.value.toUpperCase() },
                    })
                  }
                  invalid={(errorsOf('neighborhood') ?? []).length > 0}
                  valid={
                    !(errorsOf('neighborhood') ?? []).length &&
                    formData.neighborhood !== '' &&
                    showValid('neighborhood')
                  }
                  className="font-montserrat input-custom"
                />
                <CFormFeedback
                  invalid
                  className={(errorsOf('neighborhood') ?? []).length ? 'd-block' : ''}
                >
                  {(errorsOf('neighborhood') ?? []).map((error, index) => (
                    <div key={index} className="d-flex align-items-center gap-1">
                      <BadgeAlert size={13} className="flex-shrink-0" />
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
              </CCol>
              <CCol sm={6} xl={4}>
                <CFormLabel
                  htmlFor="field-address"
                  className="d-flex gap-2 font-inter align-items-center text-nowrap"
                >
                  <MapPinHouse size={15} /> Dirección
                  <span className="required-mark">*</span>
                </CFormLabel>
                <CFormInput
                  id="field-address"
                  type="text"
                  name="address"
                  value={formData.address}
                  onChange={handleChange}
                  invalid={!!errorsOf('address')}
                  valid={!errorsOf('address') && formData.address !== '' && showValid('address')}
                  className="font-montserrat input-custom"
                />
                <CFormFeedback invalid>
                  {errorsOf('address')?.map((error, index) => (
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
              <CCol sm={6} xl={4}>
                <CFormLabel className="d-flex gap-2 font-inter align-items-center text-nowrap">
                  <Phone size={15} /> Teléfono
                  <span className="required-mark">*</span>
                </CFormLabel>
                <CInputGroup className="phone-input-group">
                  <Select
                    noOptionsMessage={noOptions('indicativos')}
                    value={
                      phoneCountryOptions.find(
                        (opt) => String(opt.value) === String(formData.phone_country_id),
                      ) ?? null
                    }
                    onChange={(selected) =>
                      setFormData((prev) => ({ ...prev, phone_country_id: selected?.value ?? '' }))
                    }
                    options={phoneCountryOptions}
                    isDisabled={!Array.isArray(countries)}
                    isSearchable
                    filterOption={(option, input) =>
                      `+${option.data.phoneCode} ${option.label}`
                        .normalize('NFD')
                        .replace(/[̀-ͯ]/g, '')
                        .toLowerCase()
                        .includes(input.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase())
                    }
                    formatOptionLabel={(option, { context }) =>
                      context === 'value'
                        ? `+${option.phoneCode}`
                        : `+${option.phoneCode} ${option.label}`
                    }
                    aria-label="Indicativo"
                    className="font-montserrat phone-prefix-select"
                    classNamePrefix="phone-prefix"
                    placeholder="+"
                    menuPortalTarget={document.body}
                    menuPosition="fixed"
                    styles={getPhonePrefixStyles({
                      isInvalid:
                        (errorsOf('phone_country_id') ?? []).length > 0 ||
                        ((errorsOf('phone') ?? []).length > 0 && formData.phone_country_id === ''),
                    })}
                  />
                  <CFormInput
                    type="text"
                    name="phone"
                    aria-label="Número de teléfono"
                    value={formData.phone}
                    onChange={(e) =>
                      handleChange({
                        target: {
                          name: e.target.name,
                          value: e.target.value.replace(/[^0-9]/g, ''),
                        },
                      })
                    }
                    inputMode="numeric"
                    invalid={
                      [...(errorsOf('phone') ?? []), ...(errorsOf('phone_country_id') ?? [])]
                        .length > 0
                    }
                    valid={
                      ![...(errorsOf('phone') ?? []), ...(errorsOf('phone_country_id') ?? [])]
                        .length &&
                      formData.phone !== '' &&
                      showValid('phone')
                    }
                    className="font-montserrat input-custom"
                  />
                </CInputGroup>
                <CFormFeedback
                  invalid
                  className={
                    [...(errorsOf('phone') ?? []), ...(errorsOf('phone_country_id') ?? [])].length
                      ? 'd-block'
                      : ''
                  }
                >
                  {[...(errorsOf('phone') ?? []), ...(errorsOf('phone_country_id') ?? [])].map(
                    (error, index) => (
                      <div key={index} className="d-flex align-items-center gap-1">
                        <BadgeAlert size={13} className="flex-shrink-0" />
                        <small className="font-inter ws-pre-line">{error}</small>
                      </div>
                    ),
                  )}
                </CFormFeedback>
                <CFormFeedback valid>
                  <div className="d-flex align-items-center gap-1">
                    <BadgeCheck size={13} />
                    <small className="font-inter">Dato válido</small>
                  </div>
                </CFormFeedback>
              </CCol>
              {!isLegal && (
                <>
                  <CCol sm={6} xl={4}>
                    <CFormLabel
                      htmlFor="field-birth_date"
                      className="d-flex gap-2 font-inter align-items-center text-nowrap"
                    >
                      <UserRound size={15} /> F. de Nacimiento
                      <span className="required-mark">*</span>
                    </CFormLabel>
                    <CFormInput
                      id="field-birth_date"
                      type="date"
                      name="birth_date"
                      value={formData.birth_date}
                      onChange={handleChange}
                      invalid={!!errorsOf('birth_date')}
                      valid={
                        !errorsOf('birth_date') &&
                        formData.birth_date !== '' &&
                        showValid('birth_date')
                      }
                      className="font-montserrat input-custom"
                    />
                    <CFormFeedback invalid>
                      {errorsOf('birth_date')?.map((error, index) => (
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
                  <CCol sm={6} xl={4}>
                    <CFormLabel
                      htmlFor="field-blood_type_id"
                      className="d-flex gap-2 font-inter align-items-center text-nowrap"
                    >
                      <Droplets size={15} /> Tipo de Sangre
                      <span className="required-mark">*</span>
                    </CFormLabel>
                    <Select
                      inputId="field-blood_type_id"
                      noOptionsMessage={noOptions('tipos de sangre')}
                      name="blood_type_id"
                      value={
                        bloodTypeOptions.find(
                          (opt) => String(opt.value) === String(formData.blood_type_id),
                        ) ?? null
                      }
                      onChange={(selected) =>
                        handleChange({
                          target: { name: 'blood_type_id', value: selected?.value ?? '' },
                        })
                      }
                      options={bloodTypeOptions}
                      isDisabled={!Array.isArray(bloodTypes)}
                      isSearchable
                      filterOption={customFilterOption}
                      className="w-100 font-montserrat"
                      placeholder={
                        !Array.isArray(bloodTypes)
                          ? 'Cargando Tipos de Sangre...'
                          : 'Seleccione un Tipo de Sangre'
                      }
                      menuPortalTarget={document.body}
                      menuPosition="fixed"
                      styles={getSelectStyles({
                        isInvalid: !!errorsOf('blood_type_id'),
                        isValid:
                          !errorsOf('blood_type_id') &&
                          formData.blood_type_id !== '' &&
                          showValid('blood_type_id'),
                      })}
                    />
                    <CFormFeedback
                      invalid
                      className={errorsOf('blood_type_id') ? 'd-block' : 'd-none'}
                    >
                      {errorsOf('blood_type_id')?.map((error, index) => (
                        <div key={index} className="d-flex align-items-center gap-1">
                          <BadgeAlert size={13} />
                          <small className="font-inter ws-pre-line">{error}</small>
                        </div>
                      ))}
                    </CFormFeedback>
                    <CFormFeedback
                      valid
                      className={
                        !errorsOf('blood_type_id') &&
                        formData.blood_type_id !== '' &&
                        showValid('blood_type_id')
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
                  <CCol sm={6} xl={4}>
                    <CFormLabel
                      htmlFor="field-gender_id"
                      className="d-flex gap-2 font-inter align-items-center text-nowrap"
                    >
                      <VenusAndMars size={15} /> Género
                      <span className="required-mark">*</span>
                    </CFormLabel>
                    <Select
                      inputId="field-gender_id"
                      noOptionsMessage={noOptions('géneros')}
                      name="gender_id"
                      value={
                        genderOptions.find(
                          (opt) => String(opt.value) === String(formData.gender_id),
                        ) ?? null
                      }
                      onChange={(selected) =>
                        handleChange({
                          target: { name: 'gender_id', value: selected?.value ?? '' },
                        })
                      }
                      options={genderOptions}
                      isDisabled={!Array.isArray(genders)}
                      isSearchable
                      filterOption={customFilterOption}
                      className="w-100 font-montserrat"
                      placeholder={
                        !Array.isArray(genders) ? 'Cargando Géneros...' : 'Seleccione un género'
                      }
                      menuPortalTarget={document.body}
                      menuPosition="fixed"
                      styles={getSelectStyles({
                        isInvalid: !!errorsOf('gender_id'),
                        isValid:
                          !errorsOf('gender_id') &&
                          formData.gender_id !== '' &&
                          showValid('gender_id'),
                      })}
                    />
                    <CFormFeedback invalid className={errorsOf('gender_id') ? 'd-block' : 'd-none'}>
                      {errorsOf('gender_id')?.map((error, index) => (
                        <div key={index} className="d-flex align-items-center gap-1">
                          <BadgeAlert size={13} />
                          <small className="font-inter ws-pre-line">{error}</small>
                        </div>
                      ))}
                    </CFormFeedback>
                    <CFormFeedback
                      valid
                      className={
                        !errorsOf('gender_id') &&
                        formData.gender_id !== '' &&
                        showValid('gender_id')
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
            </div>
          </CCol>
        </div>
        <div className="d-flex justify-content-between align-items-center gap-2 pt-3 mt-3">
          <CButton
            className="d-flex align-items-center gap-2 font-poppins  btn-primary-revolve me-2"
            onClick={() => {
              confirmLeave(hasChanges, () =>
                onChangeView({ name: 'list', title: 'Listar Personas' }),
              )
            }}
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
