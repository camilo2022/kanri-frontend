import { useState } from 'react'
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
import { useEffect } from 'react'
import {
  Save,
  ArrowLeftCircle,
  BadgeCheck,
  BadgeAlert,
  TextInitial,
  User,
  UserRound,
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
  Landmark,
  WalletCards,
  Upload,
  Banknote,
} from 'lucide-react'
import { Toast } from '@/components/Toast'
import { changedFields } from '@/utils/changedFields'
import Swal from 'sweetalert2'
import Select from 'react-select'
import { getPhonePrefixStyles, getSelectStyles } from '@/components/StyleManagementCollection'
import LoadingForm from '@/components/LoadingForm'
import { useSelector } from 'react-redux'
import noOptions from '@/utils/noOptions'
import { withCurrentOption } from '@/utils/currentOption'
import { customFilterOption } from '@/utils/filterOption'
import { notifyHiddenError } from '@/utils/notifyHiddenError'

const isLegalPersonType = (person_types, id) =>
  String(
    (Array.isArray(person_types) ? person_types : []).find(
      (person_type) => String(person_type.id) === String(id),
    )?.name ?? '',
  ).toUpperCase() === 'JURÍDICA'

const legalName = (person) =>
  [
    person?.names ?? '',
    String(person?.last_names ?? '').trim() !== '' && person.last_names !== 'NO APLICA'
      ? person.last_names
      : '',
  ]
    .filter(Boolean)
    .join(' ')
    .toUpperCase()

const legalNameInvalidChars = /[^A-ZÁÉÍÓÚÜÑ0-9 .,&()/-]/g

const Edit = ({
  supplier_type,
  supplier,
  onChangeView,
  onSubmit,
  errors,
  genders,
  blood_types,
  person_types,
  banks,
  account_types,
  document_types,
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
  const [formData, setFormData] = useState({})
  const isLegal = isLegalPersonType(person_types, formData.person?.person_type_id)
  const loadDocumentTypes = (id) => (id ? fecthDocumentTypes(id) : undefined)

  useEffect(() => {
    if (!supplier || !supplier_type) return

    const person = supplier.person?.[0] || null
    const bankAccount = supplier.bank_account?.[0] || null

    setFormData({
      name: supplier.name || '',
      description: supplier.description || '',
      supplier_type_id: supplier_type.id,

      settings: {
        code: supplier.settings?.code || '',
      },

      ...(supplier_type.settings?.has_person && {
        person: person
          ? {
              id: person.id || null,
              names:
                (isLegalPersonType(person_types, person.document_type?.person_type?.[0]?.id)
                  ? legalName(person)
                  : person.names) || '',
              last_names: person.last_names || '',
              person_type_id: person.document_type?.person_type?.[0]?.id || '',
              document_type_id: person.document_type_id || '',
              document: person.document || '',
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
              address: person.address || '',
              neighborhood: person.neighborhood || '',
              phone_country_id:
                person.phone_country?.id ||
                person.location?.department?.country?.id ||
                person.location?.country?.id ||
                (person.location_type === 'country' ? person.location?.id : '') ||
                '',
              phone: person.phone || '',
              birth_date: person.birth_date || '',
              blood_type_id: person.blood_type_id || '',
              gender_id: person.gender_id || '',
            }
          : {
              id: null,
              names: '',
              last_names: '',
              person_type_id: '',
              document_type_id: '',
              document: '',
              email: '',
              country_id: '',
              department_id: '',
              city_id: '',
              address: '',
              neighborhood: '',
              phone_country_id: '',
              phone: '',
              birth_date: '',
              blood_type_id: '',
              gender_id: '',
            },
      }),

      ...(supplier_type.settings?.has_account_bank && {
        account_bank: bankAccount
          ? {
              id: bankAccount.id || null,
              bank_id: bankAccount.bank_id || '',
              account_type_id: bankAccount.account_type_id || '',
              account_number: bankAccount.account_number || '',

              // Certificado que ya existe en backend
              bank_certificate: bankAccount.bank_certificate || null,

              // Certificado nuevo seleccionado por el usuario
              new_bank_certificate: null,
            }
          : {
              id: null,
              bank_id: '',
              account_type_id: '',
              account_number: '',
              bank_certificate: null,
              new_bank_certificate: null,
            },
      }),
    })
  }, [supplier_type, supplier, person_types])

  const handleSubmit = async (event) => {
    event.preventDefault()
    if (!hasChanges) {
      Toast.fire({ icon: 'info', title: 'No hay cambios para guardar' })
      return
    }
    Swal.fire({
      title: 'Editar Proveedor',
      html: `<div style="font-size:14px">
              Se guardará la nueva información del proveedor en el sistema.<br/>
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
          const payload = changedFields(
            {
              name: formData.name,
              description: formData.description,
              settings: { code: formData.settings?.code },
            },
            supplier,
          )

          if (formData.person) {
            const person = personChanges()
            const location = personLocation()
            if ('location_type' in person || 'location_id' in person)
              Object.assign(person, location)
            if ('phone_country_id' in person) person.phone = formData.person.phone
            if (Object.keys(person).length) payload.person = person
          }

          if (formData.account_bank) {
            const account = changedFields(
              {
                bank_id: formData.account_bank.bank_id,
                account_type_id: formData.account_bank.account_type_id,
                account_number: formData.account_bank.account_number,
              },
              supplier.bank_account?.[0],
            )
            if (formData.account_bank.new_bank_certificate?.file instanceof File) {
              account.new_bank_certificate = formData.account_bank.new_bank_certificate
            }
            if (Object.keys(account).length) payload.account_bank = account
          }

          const response = await onSubmit(supplier.id, payload)
          setValidated(true)
          Toast.fire({
            icon: 'success',
            title: response.message,
          })
          setFormData({})
          onChangeView({ name: 'list', title: 'Listar Proveedores' })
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
            'person.',
            'name',
            'description',
            'settings.code',
            'person.names',
            'person.last_names',
            'person.document_type_id',
            'person.document',
            'person.blood_type_id',
            'person.birth_date',
            'person.address',
            'person.gender_id',
            'account_bank.bank_id',
            'account_bank.account_type_id',
            'account_bank.account_number',
            'account_bank.bank_certificate',
            'account_bank.new_bank_certificate.file',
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

  const personErrors = (key) => [...(errorsOf(`person.${key}`) ?? [])]

  const setPersonValue = (values) =>
    setFormData((prev) => ({ ...prev, person: { ...prev.person, ...values } }))

  const phoneCountryOptions = (Array.isArray(countries) ? countries : [])
    .filter((country) => country.phoneCode)
    .map((country) => ({
      label: country.label,
      value: country.value,
      phoneCode: country.phoneCode,
    }))

  const selectedDepartment = departments?.find(
    (department) => String(department.value) === String(formData.person?.department_id),
  )

  const locationLevel = selectedDepartment?.hasCities
    ? 'city'
    : formData.person?.country_id && departments?.length
      ? 'department'
      : 'country'

  const locationErrors = (level) => [
    ...personErrors(`${level}_id`),
    ...(locationLevel === level ? personErrors('location_id') : []),
  ]

  const personLocation = () =>
    formData.person?.city_id
      ? { location_type: 'city', location_id: formData.person.city_id }
      : formData.person?.department_id
        ? { location_type: 'department', location_id: formData.person.department_id }
        : formData.person?.country_id
          ? { location_type: 'country', location_id: formData.person.country_id }
          : { location_type: '', location_id: '' }

  const personChanges = () => {
    const stored = supplier.person?.[0]
    const person = changedFields(
      {
        document_type_id: formData.person.document_type_id,
        document: formData.person.document,
        names: formData.person.names,
        ...(!isLegal && {
          last_names: formData.person.last_names,
          gender_id: formData.person.gender_id,
          birth_date: formData.person.birth_date,
          blood_type_id: formData.person.blood_type_id,
        }),
        email: formData.person.email,
        address: formData.person.address,
        neighborhood: formData.person.neighborhood,
        phone_country_id: formData.person.phone_country_id,
        phone: formData.person.phone,
        ...personLocation(),
      },
      {
        ...stored,
        ...(isLegal && { names: legalName(stored) }),
        phone_country_id: stored?.phone_country?.id,
        location_id: stored?.location?.id,
      },
    )
    if (isLegal && Object.keys(person).length && String(stored?.last_names ?? '').trim() !== '')
      person.last_names = ''
    return person
  }

  const handleCountryChange = (e) => {
    const { value } = e.target
    setPersonValue({ country_id: value, department_id: '', city_id: '', phone_country_id: value })
    fetchDepartments(value)
  }

  const handleDepartmentChange = (e) => {
    const { value } = e.target
    setPersonValue({ department_id: value, city_id: '' })
    const selected = departments?.find((department) => String(department.value) === String(value))
    fetchCities(selected?.hasCities ? value : null)
  }

  const handleChange = (e, index) => {
    const { name, value } = e.target

    if (!index) {
      setFormData((prev) => ({
        ...prev,
        [name]: value.toUpperCase(),
      }))
    } else {
      setFormData((prev) => ({
        ...prev,
        [index]: {
          ...prev[index],
          [name]: value.toUpperCase(),
        },
      }))
    }
  }

  const hasDataPerson = supplier_type?.settings?.has_person
  const hasDataBank = supplier_type?.settings?.has_account_bank

  const loadingPersonData =
    hasDataPerson &&
    (!Array.isArray(blood_types) ||
      !Array.isArray(genders) ||
      !Array.isArray(person_types) ||
      !Array.isArray(countries) ||
      (['city', 'department'].includes(supplier?.person?.[0]?.location_type) &&
        !Array.isArray(departments)) ||
      (supplier?.person?.[0]?.location_type === 'city' && !Array.isArray(cities)))

  const loadingBankData = hasDataBank && (!Array.isArray(banks) || !Array.isArray(account_types))

  const loadingDocumentTypes =
    !!supplier?.person?.[0]?.document_type?.person_type?.[0]?.id && !Array.isArray(document_types)

  if (!supplier || loadingPersonData || loadingBankData || loadingDocumentTypes) {
    return (
      <LoadingForm
        title="Cargando formulario"
        subtitle="Un momento mientras se carga la información..."
        height="400px"
      />
    )
  }

  const storedPerson = supplier?.person?.[0]

  const personTypeOptions = withCurrentOption(
    (Array.isArray(person_types) ? person_types : []).map((person_type) => ({
      label: person_type.name,
      value: person_type.id,
    })),
    storedPerson?.document_type?.person_type?.[0],
  )

  const documentTypeOptions = withCurrentOption(
    (Array.isArray(document_types) ? document_types : [])
      .filter((document_type) =>
        (document_type.settings?.validations ?? []).some(
          (validation) => !validation.deleted_at && validation.regex,
        ),
      )
      .map((document_type) => ({
        label: document_type.name,
        value: document_type.id,
      })),
    String(formData.person?.person_type_id) ===
      String(storedPerson?.document_type?.person_type?.[0]?.id)
      ? storedPerson?.document_type
      : null,
  )

  const countryOptions = (Array.isArray(countries) ? countries : []).map((country) => ({
    label: country.label,
    value: country.value,
  }))

  const departmentOptions = (Array.isArray(departments) ? departments : []).map((department) => ({
    label: department.label,
    value: department.value,
  }))

  const cityOptions = (Array.isArray(cities) ? cities : []).map((city) => ({
    label: city.label,
    value: city.value,
  }))

  const bloodTypeOptions = withCurrentOption(
    (Array.isArray(blood_types) ? blood_types : []).map((blood_type) => ({
      label: blood_type.name,
      value: blood_type.id,
    })),
    storedPerson?.blood_type,
  )

  const genderOptions = withCurrentOption(
    (Array.isArray(genders) ? genders : []).map((gender) => ({
      label: gender.description,
      value: gender.id,
    })),
    storedPerson?.gender,
    'description',
  )

  const storedAccount = supplier?.bank_account?.[0]

  const bankOptions = withCurrentOption(
    (Array.isArray(banks) ? banks : []).map((bank) => ({
      label: bank.name,
      value: bank.id,
    })),
    storedAccount?.bank,
  )

  const bankAccountTypeIds = (bankId) =>
    [...(Array.isArray(banks) ? banks : []), ...(storedAccount?.bank ? [storedAccount.bank] : [])]
      .find((bank) => String(bank.id) === String(bankId))
      ?.settings?.validations?.map((validation) => String(validation.account_type_id)) ?? []

  const accountTypeOptions = withCurrentOption(
    (Array.isArray(account_types) ? account_types : [])
      .filter((account_type) =>
        bankAccountTypeIds(formData.account_bank?.bank_id).includes(String(account_type.id)),
      )
      .map((account_type) => ({
        label: account_type.name,
        value: account_type.id,
      })),
    String(formData.account_bank?.bank_id) === String(storedAccount?.bank_id)
      ? storedAccount?.account_type
      : null,
  )

  const hasChanges = (() => {
    if (formData.supplier_type_id === undefined) return false
    if (
      Object.keys(
        changedFields(
          {
            name: formData.name,
            description: formData.description,
            settings: { code: formData.settings?.code },
          },
          supplier,
        ),
      ).length
    )
      return true
    if (formData.person) {
      const person = personChanges()
      if (Object.keys(person).length) return true
    }
    if (formData.account_bank) {
      const account = changedFields(
        {
          bank_id: formData.account_bank.bank_id,
          account_type_id: formData.account_bank.account_type_id,
          account_number: formData.account_bank.account_number,
        },
        supplier.bank_account?.[0],
      )
      if (Object.keys(account).length) return true
      if (formData.account_bank.new_bank_certificate?.file instanceof File) return true
    }
    return false
  })()

  return (
    <CCard className="mb-4 p-3 p-md-4 shadow-sm border-0 animate-fade-in">
      <div className="d-flex align-items-center mb-3">
        <IoMdArrowDropright className="text-kanri-red" size={35} />
        <span className="fw-bold fs-5 font-montserrat">Editar Proveedor</span>
      </div>
      <CForm className="row g-3 needs-validation px-0 py-3 p-md-4" onSubmit={handleSubmit}>
        <CCol md={4}>
          <CFormLabel
            htmlFor="field-name"
            className="d-flex gap-2 font-inter align-items-center text-nowrap"
          >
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
        <CCol md={4}>
          <CFormLabel
            htmlFor="field-description"
            className="d-flex gap-2 font-inter align-items-center text-nowrap"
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
            className="font-montserrat input-custom"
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
          <CFormLabel
            htmlFor="field-code"
            className="d-flex gap-2 font-inter align-items-center text-nowrap"
          >
            <TextInitial size={15} /> Código
            <span className="required-mark">*</span>
          </CFormLabel>
          <CFormInput
            id="field-code"
            type="text"
            name="code"
            value={formData.settings?.code}
            onChange={(e) => handleChange(e, 'settings')}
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
        {supplier_type.settings?.has_person && (
          <CCol md={12} className="mb-2 mt-4">
            <div className="position-relative p-3 border rounded-3 border-kanri">
              <div className="position-absolute bg-white px-2 d-flex align-items-center gap-2 fw-bold font-montserrat section-legend-pos fs-xs tracking-wide text-kanri-accent">
                <User size={15} strokeWidth={2.5} />
                DATOS PERSONALES
              </div>
              <div className="person-grid">
                <div className={isLegal ? 'pg-24' : 'pg-12'}>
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
                    value={formData.person?.names}
                    maxLength={isLegal ? 120 : undefined}
                    onChange={(e) =>
                      isLegal
                        ? setPersonValue({
                            names: e.target.value.toUpperCase().replace(legalNameInvalidChars, ''),
                          })
                        : handleChange(e, 'person')
                    }
                    invalid={!!errorsOf('person.names')}
                    valid={
                      !errorsOf('person.names') &&
                      formData.person?.names !== '' &&
                      showValid('person.names')
                    }
                    className="font-montserrat input-custom"
                  />
                  <CFormFeedback invalid>
                    {errorsOf('person.names')?.map((error, index) => (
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
                </div>
                {!isLegal && (
                  <div className="pg-12">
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
                      value={formData.person?.last_names}
                      onChange={(e) => handleChange(e, 'person')}
                      invalid={!!errorsOf('person.last_names')}
                      valid={
                        !errorsOf('person.last_names') &&
                        formData.person?.last_names !== '' &&
                        showValid('person.last_names')
                      }
                      className="font-montserrat input-custom"
                    />
                    <CFormFeedback invalid>
                      {errorsOf('person.last_names')?.map((error, index) => (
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
                  </div>
                )}
                <div className="pg-8">
                  <CFormLabel
                    htmlFor="field-person_type_id"
                    className="d-flex gap-2 font-inter align-items-center text-nowrap"
                  >
                    <UserRound size={15} /> Tipo de Persona
                    <span className="required-mark">*</span>
                  </CFormLabel>
                  <Select
                    inputId="field-person_type_id"
                    noOptionsMessage={noOptions('tipos de persona')}
                    name="person_type_id"
                    value={
                      personTypeOptions.find(
                        (opt) => String(opt.value) === String(formData.person?.person_type_id),
                      ) ?? null
                    }
                    onChange={(selected) => {
                      const value = String(selected?.value ?? '')
                      const nextLegal = isLegalPersonType(person_types, value)
                      const saved = supplier?.person?.[0]
                      const savedTypeId = saved?.document_type?.person_type?.[0]?.id
                      setFormData((prev) => ({
                        ...prev,
                        person: {
                          ...prev.person,
                          person_type_id: value,
                          document_type_id:
                            saved && String(value) === String(savedTypeId)
                              ? saved.document_type_id || ''
                              : '',
                          names:
                            saved && nextLegal && prev.person?.names === saved.names
                              ? legalName(saved)
                              : saved && !nextLegal && prev.person?.names === legalName(saved)
                                ? saved.names
                                : prev.person?.names,
                        },
                      }))
                      loadDocumentTypes(value)
                    }}
                    options={personTypeOptions}
                    isDisabled={!Array.isArray(person_types)}
                    isSearchable
                    filterOption={customFilterOption}
                    className="w-100 font-montserrat"
                    placeholder={
                      !Array.isArray(person_types)
                        ? 'Cargando Tipos de Persona...'
                        : 'Seleccione un Tipo de Persona'
                    }
                    menuPortalTarget={document.body}
                    menuPosition="fixed"
                    styles={getSelectStyles({
                      isInvalid: !!errorsOf('person.document_type_id'),
                      isValid:
                        !errorsOf('person.document_type_id') &&
                        formData.person?.person_type_id !== '' &&
                        showValid('person.document_type_id'),
                    })}
                  />
                  <CFormFeedback
                    invalid
                    className={errorsOf('person.document_type_id') ? 'd-block' : 'd-none'}
                  >
                    {errorsOf('person.document_type_id')?.map((error, index) => (
                      <div key={index} className="d-flex align-items-center gap-1">
                        <BadgeAlert size={13} />
                        <small className="font-inter ws-pre-line">{error}</small>
                      </div>
                    ))}
                  </CFormFeedback>
                  <CFormFeedback
                    valid
                    className={
                      !errorsOf('person.document_type_id') &&
                      formData.person?.person_type_id !== '' &&
                      showValid('person.document_type_id')
                        ? 'd-block'
                        : 'd-none'
                    }
                  >
                    <div className="d-flex align-items-center gap-1">
                      <BadgeCheck size={13} />
                      <small className="font-inter">Dato válido</small>
                    </div>
                  </CFormFeedback>
                </div>
                <div className="pg-8">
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
                        (opt) => String(opt.value) === String(formData.person?.document_type_id),
                      ) ?? null
                    }
                    onChange={(selected) =>
                      handleChange(
                        {
                          target: {
                            name: 'document_type_id',
                            value: String(selected?.value ?? ''),
                          },
                        },
                        'person',
                      )
                    }
                    options={documentTypeOptions}
                    isDisabled={!Array.isArray(document_types)}
                    isSearchable
                    filterOption={customFilterOption}
                    className="w-100 font-montserrat"
                    placeholder={
                      !Array.isArray(document_types)
                        ? 'Seleccione el tipo de persona'
                        : 'Seleccione un tipo de documento'
                    }
                    menuPortalTarget={document.body}
                    menuPosition="fixed"
                    styles={getSelectStyles({
                      isInvalid: !!errorsOf('person.document_type_id'),
                      isValid:
                        !errorsOf('person.document_type_id') &&
                        formData.person?.document_type_id !== '' &&
                        showValid('person.document_type_id'),
                    })}
                  />
                  <CFormFeedback
                    invalid
                    className={errorsOf('person.document_type_id') ? 'd-block' : 'd-none'}
                  >
                    {errorsOf('person.document_type_id')?.map((error, index) => (
                      <div key={index} className="d-flex align-items-center gap-1">
                        <BadgeAlert size={13} />
                        <small className="font-inter ws-pre-line">{error}</small>
                      </div>
                    ))}
                  </CFormFeedback>
                  <CFormFeedback
                    valid
                    className={
                      !errorsOf('person.document_type_id') &&
                      formData.person?.document_type_id !== '' &&
                      showValid('person.document_type_id')
                        ? 'd-block'
                        : 'd-none'
                    }
                  >
                    <div className="d-flex align-items-center gap-1">
                      <BadgeCheck size={13} />
                      <small className="font-inter">Dato válido</small>
                    </div>
                  </CFormFeedback>
                </div>
                <div className="pg-8">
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
                    value={formData.person?.document}
                    onChange={(e) => handleChange(e, 'person')}
                    invalid={!!errorsOf('person.document')}
                    valid={
                      !errorsOf('person.document') &&
                      formData.person?.document !== '' &&
                      showValid('person.document')
                    }
                    className="font-montserrat input-custom"
                  />
                  <CFormFeedback invalid>
                    {errorsOf('person.document')?.map((error, index) => (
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
                </div>
                <div className={isLegal ? 'pg-24' : 'pg-12'}>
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
                    value={formData.person?.email ?? ''}
                    onChange={(e) => setPersonValue({ email: e.target.value.trim().toLowerCase() })}
                    invalid={personErrors('email').length > 0}
                    valid={
                      !personErrors('email').length &&
                      !!formData.person?.email &&
                      showValid('person')
                    }
                    className="font-montserrat input-custom"
                  />
                  <CFormFeedback invalid className={personErrors('email').length ? 'd-block' : ''}>
                    {personErrors('email').map((error, index) => (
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
                </div>
                {!isLegal && (
                  <div className="pg-6">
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
                          (opt) => String(opt.value) === String(formData.person?.blood_type_id),
                        ) ?? null
                      }
                      onChange={(selected) =>
                        handleChange(
                          {
                            target: {
                              name: 'blood_type_id',
                              value: String(selected?.value ?? ''),
                            },
                          },
                          'person',
                        )
                      }
                      options={bloodTypeOptions}
                      isDisabled={!Array.isArray(blood_types)}
                      isSearchable
                      filterOption={customFilterOption}
                      className="w-100 font-montserrat"
                      placeholder={
                        !Array.isArray(blood_types)
                          ? 'Cargando Tipos de Sangre...'
                          : 'Seleccione un Tipo de Sangre'
                      }
                      menuPortalTarget={document.body}
                      menuPosition="fixed"
                      styles={getSelectStyles({
                        isInvalid: !!errorsOf('person.blood_type_id'),
                        isValid:
                          !errorsOf('person.blood_type_id') &&
                          formData.person?.blood_type_id !== '' &&
                          showValid('person.blood_type_id'),
                      })}
                    />
                    <CFormFeedback
                      invalid
                      className={errorsOf('person.blood_type_id') ? 'd-block' : 'd-none'}
                    >
                      {errorsOf('person.blood_type_id')?.map((error, index) => (
                        <div key={index} className="d-flex align-items-center gap-1">
                          <BadgeAlert size={13} />
                          <small className="font-inter ws-pre-line">{error}</small>
                        </div>
                      ))}
                    </CFormFeedback>
                    <CFormFeedback
                      valid
                      className={
                        !errorsOf('person.blood_type_id') &&
                        formData.person?.blood_type_id !== '' &&
                        showValid('person.blood_type_id')
                          ? 'd-block'
                          : 'd-none'
                      }
                    >
                      <div className="d-flex align-items-center gap-1">
                        <BadgeCheck size={13} />
                        <small className="font-inter">Dato válido</small>
                      </div>
                    </CFormFeedback>
                  </div>
                )}
                {!isLegal && (
                  <div className="pg-6">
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
                      value={formData.person?.birth_date}
                      onChange={(e) => handleChange(e, 'person')}
                      invalid={!!errorsOf('person.birth_date')}
                      valid={
                        !errorsOf('person.birth_date') &&
                        formData.person?.birth_date !== '' &&
                        showValid('person.birth_date')
                      }
                      className="font-montserrat input-custom"
                    />
                    <CFormFeedback invalid>
                      {errorsOf('person.birth_date')?.map((error, index) => (
                        <div
                          key={index}
                          className="invalid-feedback d-flex align-items-start gap-1"
                        >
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
                  </div>
                )}
                <div className="pg-6">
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
                        (opt) => String(opt.value) === String(formData.person?.country_id ?? ''),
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
                        !!formData.person?.country_id &&
                        showValid('person'),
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
                      !!formData.person?.country_id &&
                      showValid('person')
                        ? 'd-block'
                        : 'd-none'
                    }
                  >
                    <div className="d-flex align-items-center gap-1">
                      <BadgeCheck size={13} />
                      <small className="font-inter">Dato válido</small>
                    </div>
                  </CFormFeedback>
                </div>
                <div className="pg-6">
                  <CFormLabel
                    htmlFor="field-department_id"
                    className="d-flex gap-2 font-inter align-items-center text-nowrap"
                  >
                    <Map size={15} /> Departamento
                    {(Array.isArray(departments) ? departments : []).length > 0 && (
                      <span className="required-mark">*</span>
                    )}
                  </CFormLabel>
                  <Select
                    inputId="field-department_id"
                    noOptionsMessage={noOptions('departamentos')}
                    name="department_id"
                    value={
                      departmentOptions.find(
                        (opt) => String(opt.value) === String(formData.person?.department_id ?? ''),
                      ) ?? null
                    }
                    onChange={(selected) =>
                      handleDepartmentChange({
                        target: { name: 'department_id', value: selected?.value ?? '' },
                      })
                    }
                    options={departmentOptions}
                    isDisabled={!formData.person?.country_id || !departments?.length}
                    isSearchable
                    filterOption={customFilterOption}
                    className="w-100 font-montserrat"
                    placeholder={
                      !formData.person?.country_id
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
                        !!formData.person?.department_id &&
                        showValid('person'),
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
                      !!formData.person?.department_id &&
                      showValid('person')
                        ? 'd-block'
                        : 'd-none'
                    }
                  >
                    <div className="d-flex align-items-center gap-1">
                      <BadgeCheck size={13} />
                      <small className="font-inter">Dato válido</small>
                    </div>
                  </CFormFeedback>
                </div>
                <div className="pg-6">
                  <CFormLabel
                    htmlFor="field-city_id"
                    className="d-flex gap-2 font-inter align-items-center text-nowrap"
                  >
                    <Building2 size={15} /> Ciudad
                    {(Array.isArray(cities) ? cities : []).length > 0 && (
                      <span className="required-mark">*</span>
                    )}
                  </CFormLabel>
                  <Select
                    inputId="field-city_id"
                    noOptionsMessage={noOptions('ciudades')}
                    name="city_id"
                    value={
                      cityOptions.find(
                        (opt) => String(opt.value) === String(formData.person?.city_id ?? ''),
                      ) ?? null
                    }
                    onChange={(selected) => setPersonValue({ city_id: selected?.value ?? '' })}
                    options={cityOptions}
                    isDisabled={!formData.person?.department_id || !cities?.length}
                    isSearchable
                    filterOption={customFilterOption}
                    className="w-100 font-montserrat"
                    placeholder={
                      !formData.person?.department_id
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
                        !!formData.person?.city_id &&
                        showValid('person'),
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
                      !!formData.person?.city_id &&
                      showValid('person')
                        ? 'd-block'
                        : 'd-none'
                    }
                  >
                    <div className="d-flex align-items-center gap-1">
                      <BadgeCheck size={13} />
                      <small className="font-inter">Dato válido</small>
                    </div>
                  </CFormFeedback>
                </div>
                <div className="pg-6">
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
                    value={formData.person?.neighborhood ?? ''}
                    onChange={(e) => setPersonValue({ neighborhood: e.target.value.toUpperCase() })}
                    invalid={personErrors('neighborhood').length > 0}
                    valid={
                      !personErrors('neighborhood').length &&
                      !!formData.person?.neighborhood &&
                      showValid('person')
                    }
                    className="font-montserrat input-custom"
                  />
                  <CFormFeedback
                    invalid
                    className={personErrors('neighborhood').length ? 'd-block' : ''}
                  >
                    {personErrors('neighborhood').map((error, index) => (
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
                </div>
                <div className={isLegal ? 'pg-half' : 'pg-6'}>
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
                    value={formData.person?.address}
                    onChange={(e) => handleChange(e, 'person')}
                    invalid={!!errorsOf('person.address')}
                    valid={
                      !errorsOf('person.address') &&
                      formData.person?.address !== '' &&
                      showValid('person.address')
                    }
                    className="font-montserrat input-custom"
                  />
                  <CFormFeedback invalid>
                    {errorsOf('person.address')?.map((error, index) => (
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
                </div>
                <div className={isLegal ? 'pg-half' : 'pg-6'}>
                  <CFormLabel
                    htmlFor="field-telefono"
                    className="d-flex gap-2 font-inter align-items-center text-nowrap"
                  >
                    <Phone size={15} /> Teléfono
                    <span className="required-mark">*</span>
                  </CFormLabel>
                  <CInputGroup className="phone-input-group">
                    <Select
                      inputId="field-telefono"
                      noOptionsMessage={noOptions('indicativos')}
                      value={
                        phoneCountryOptions.find(
                          (opt) => String(opt.value) === String(formData.person?.phone_country_id),
                        ) ?? null
                      }
                      onChange={(selected) =>
                        setPersonValue({ phone_country_id: selected?.value ?? '' })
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
                          personErrors('phone_country_id').length > 0 ||
                          (personErrors('phone').length > 0 && !formData.person?.phone_country_id),
                      })}
                    />
                    <CFormInput
                      type="text"
                      name="phone"
                      aria-label="Número de teléfono"
                      value={formData.person?.phone ?? ''}
                      onChange={(e) =>
                        setPersonValue({ phone: e.target.value.replace(/[^0-9]/g, '') })
                      }
                      inputMode="numeric"
                      invalid={
                        [...personErrors('phone'), ...personErrors('phone_country_id')].length > 0
                      }
                      valid={
                        ![...personErrors('phone'), ...personErrors('phone_country_id')].length &&
                        !!formData.person?.phone &&
                        showValid('person')
                      }
                      className="font-montserrat input-custom"
                    />
                  </CInputGroup>
                  <CFormFeedback
                    invalid
                    className={
                      [...personErrors('phone'), ...personErrors('phone_country_id')].length
                        ? 'd-block'
                        : ''
                    }
                  >
                    {[...personErrors('phone'), ...personErrors('phone_country_id')].map(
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
                </div>
                {!isLegal && (
                  <div className="pg-6">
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
                          (opt) => String(opt.value) === String(formData.person?.gender_id),
                        ) ?? null
                      }
                      onChange={(selected) =>
                        handleChange(
                          { target: { name: 'gender_id', value: String(selected?.value ?? '') } },
                          'person',
                        )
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
                        isInvalid: !!errorsOf('person.gender_id'),
                        isValid:
                          !errorsOf('person.gender_id') &&
                          formData.person?.gender_id !== '' &&
                          showValid('person.gender_id'),
                      })}
                    />
                    <CFormFeedback
                      invalid
                      className={errorsOf('person.gender_id') ? 'd-block' : 'd-none'}
                    >
                      {errorsOf('person.gender_id')?.map((error, index) => (
                        <div key={index} className="d-flex align-items-center gap-1">
                          <BadgeAlert size={13} />
                          <small className="font-inter ws-pre-line">{error}</small>
                        </div>
                      ))}
                    </CFormFeedback>
                    <CFormFeedback
                      valid
                      className={
                        !errorsOf('person.gender_id') &&
                        formData.person?.gender_id !== '' &&
                        showValid('person.gender_id')
                          ? 'd-block'
                          : 'd-none'
                      }
                    >
                      <div className="d-flex align-items-center gap-1">
                        <BadgeCheck size={13} />
                        <small className="font-inter">Dato válido</small>
                      </div>
                    </CFormFeedback>
                  </div>
                )}
              </div>
            </div>
          </CCol>
        )}
        {supplier_type.settings?.has_account_bank && (
          <CCol md={12}>
            <div className="position-relative p-3 border rounded-3 border-kanri">
              <div className="position-absolute bg-white px-2 d-flex align-items-center gap-2 fw-bold font-montserrat section-legend-pos fs-xs tracking-wide text-kanri-accent">
                <Landmark size={15} strokeWidth={2.5} />
                DATOS BANCARIOS
              </div>
              <div className="row g-3">
                <CCol md={4} sm={6}>
                  <CFormLabel
                    htmlFor="field-bank_id"
                    className="d-flex gap-2 font-inter align-items-center text-nowrap"
                  >
                    <WalletCards size={15} /> Banco
                    <span className="required-mark">*</span>
                  </CFormLabel>
                  <Select
                    inputId="field-bank_id"
                    noOptionsMessage={noOptions('bancos')}
                    name="bank_id"
                    value={
                      bankOptions.find(
                        (opt) => String(opt.value) === String(formData.account_bank?.bank_id),
                      ) ?? null
                    }
                    onChange={(selected) =>
                      setFormData((prev) => ({
                        ...prev,
                        account_bank: {
                          ...prev.account_bank,
                          bank_id: String(selected?.value ?? ''),
                          account_type_id: bankAccountTypeIds(selected?.value).includes(
                            String(prev.account_bank?.account_type_id),
                          )
                            ? prev.account_bank?.account_type_id
                            : '',
                        },
                      }))
                    }
                    options={bankOptions}
                    isDisabled={!Array.isArray(banks)}
                    isSearchable
                    filterOption={customFilterOption}
                    className="w-100 font-montserrat"
                    placeholder={
                      !Array.isArray(banks) ? 'Cargando Bancos...' : 'Seleccione un banco'
                    }
                    menuPortalTarget={document.body}
                    menuPosition="fixed"
                    styles={getSelectStyles({
                      isInvalid: !!errorsOf('account_bank.bank_id'),
                      isValid:
                        !errorsOf('account_bank.bank_id') &&
                        formData.account_bank?.bank_id !== '' &&
                        showValid('account_bank.bank_id'),
                    })}
                  />
                  <CFormFeedback
                    invalid
                    className={errorsOf('account_bank.bank_id') ? 'd-block' : 'd-none'}
                  >
                    {errorsOf('account_bank.bank_id')?.map((error, index) => (
                      <div key={index} className="d-flex align-items-center gap-1">
                        <BadgeAlert size={13} />
                        <small className="font-inter ws-pre-line">{error}</small>
                      </div>
                    ))}
                  </CFormFeedback>
                  <CFormFeedback
                    valid
                    className={
                      !errorsOf('account_bank.bank_id') &&
                      formData.account_bank?.bank_id !== '' &&
                      showValid('account_bank.bank_id')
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
                <CCol md={4} sm={6}>
                  <CFormLabel
                    htmlFor="field-account_type_id"
                    className="d-flex gap-2 font-inter align-items-center text-nowrap"
                  >
                    <Banknote size={15} /> Tipo de Cuenta
                    <span className="required-mark">*</span>
                  </CFormLabel>
                  <Select
                    inputId="field-account_type_id"
                    name="account_type_id"
                    value={
                      accountTypeOptions.find(
                        (opt) =>
                          String(opt.value) === String(formData.account_bank?.account_type_id),
                      ) ?? null
                    }
                    onChange={(selected) =>
                      handleChange(
                        {
                          target: { name: 'account_type_id', value: String(selected?.value ?? '') },
                        },
                        'account_bank',
                      )
                    }
                    options={accountTypeOptions}
                    isDisabled={!Array.isArray(account_types)}
                    isSearchable
                    filterOption={customFilterOption}
                    className="w-100 font-montserrat"
                    placeholder={
                      !Array.isArray(account_types)
                        ? 'Cargando Tipos de cuenta...'
                        : !formData.account_bank?.bank_id
                          ? 'Seleccione primero un banco'
                          : 'Seleccione un tipo de cuenta'
                    }
                    noOptionsMessage={() =>
                      formData.account_bank?.bank_id
                        ? 'El banco no tiene tipos de cuenta configurados'
                        : 'Seleccione primero un banco'
                    }
                    menuPortalTarget={document.body}
                    menuPosition="fixed"
                    styles={getSelectStyles({
                      isInvalid: !!errorsOf('account_bank.account_type_id'),
                      isValid:
                        !errorsOf('account_bank.account_type_id') &&
                        formData.account_bank?.account_type_id !== '' &&
                        showValid('account_bank.account_type_id'),
                    })}
                  />
                  <CFormFeedback
                    invalid
                    className={errorsOf('account_bank.account_type_id') ? 'd-block' : 'd-none'}
                  >
                    {errorsOf('account_bank.account_type_id')?.map((error, index) => (
                      <div key={index} className="d-flex align-items-center gap-1">
                        <BadgeAlert size={13} />
                        <small className="font-inter ws-pre-line">{error}</small>
                      </div>
                    ))}
                  </CFormFeedback>
                  <CFormFeedback
                    valid
                    className={
                      !errorsOf('account_bank.account_type_id') &&
                      formData.account_bank?.account_type_id !== '' &&
                      showValid('account_bank.account_type_id')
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
                <CCol md={4} sm={6}>
                  <CFormLabel
                    htmlFor="field-account_number"
                    className="d-flex gap-2 font-inter align-items-center text-nowrap"
                  >
                    <Banknote size={15} /> N° de Cuenta
                    <span className="required-mark">*</span>
                  </CFormLabel>
                  <CFormInput
                    id="field-account_number"
                    type="text"
                    name="account_number"
                    value={formData.account_bank?.account_number}
                    onChange={(e) => handleChange(e, 'account_bank')}
                    invalid={!!errorsOf('account_bank.account_number')}
                    valid={
                      !errorsOf('account_bank.account_number') &&
                      formData.account_bank?.account_number !== '' &&
                      showValid('account_bank.account_number')
                    }
                    className="font-montserrat input-custom"
                  />
                  <CFormFeedback invalid>
                    {errorsOf('account_bank.account_number')?.map((error, index) => (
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
                  <div>
                    <CFormLabel
                      htmlFor="field-bank_certificate"
                      className="d-flex gap-2 font-inter align-items-center text-nowrap"
                    >
                      <Upload size={15} /> Certificado Bancario
                      <span className="required-mark">*</span>
                    </CFormLabel>
                    <div className="border rounded-3 p-3 border-kanri bg-kanri-gray-50">
                      {formData.account_bank?.bank_certificate && (
                        <div className="d-flex align-items-center justify-content-between border rounded p-3 mb-3 bg-white">
                          <div className="d-flex align-items-center gap-2">
                            <Upload size={18} />

                            <div>
                              <div className="font-inter fw-semibold">Certificado cargado</div>

                              <small className="text-muted font-inter">
                                {formData.account_bank.bank_certificate.name}.pdf
                              </small>
                            </div>
                          </div>

                          <CButton
                            color="primary"
                            size="sm"
                            href={formData.account_bank.bank_certificate.path}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="font-inter"
                          >
                            Ver PDF
                          </CButton>
                        </div>
                      )}
                      <CFormInput
                        id="field-bank_certificate"
                        type="file"
                        name="bank_certificate"
                        accept=".pdf"
                        onChange={(e) => {
                          const file = e.target.files?.[0] || null

                          setFormData((prev) => ({
                            ...prev,
                            account_bank: {
                              ...prev.account_bank,
                              new_bank_certificate: file
                                ? {
                                    file,
                                    file_subtype_id: 17,
                                  }
                                : null,
                            },
                          }))
                        }}
                        invalid={
                          !!errorsOf('account_bank.bank_certificate') ||
                          !!errorsOf('account_bank.new_bank_certificate.file')
                        }
                        className="font-montserrat input-custom"
                      />
                      <small className="text-muted font-inter d-block mt-2">
                        Formatos permitidos: PDF.
                      </small>
                      <CFormFeedback invalid>
                        {[
                          ...(errorsOf('account_bank.bank_certificate') || []),
                          ...(errorsOf('account_bank.new_bank_certificate.file') || []),
                        ].map((error, index) => (
                          <div key={index} className="d-flex align-items-center gap-1">
                            <BadgeAlert size={13} />
                            <small className="font-inter">{error}</small>
                          </div>
                        ))}
                      </CFormFeedback>
                      <CFormFeedback valid>
                        <div className="d-flex align-items-center gap-1">
                          <BadgeCheck size={13} />
                          <small className="font-inter">Archivo válido</small>
                        </div>
                      </CFormFeedback>
                    </div>
                  </div>
                </CCol>
              </div>
            </div>
          </CCol>
        )}
        <div className="d-flex justify-content-between align-items-center mt-4">
          <CButton
            className="d-flex align-items-center gap-2 font-poppins  btn-primary-revolve me-2"
            onClick={() => {
              confirmLeave(hasChanges, () =>
                onChangeView({ name: 'list', title: 'Listar Proveedores' }),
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
