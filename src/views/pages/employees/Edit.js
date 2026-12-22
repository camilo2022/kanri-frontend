import { useState, useEffect } from 'react'
import { confirmLeave } from '@/components/ConfirmDialog'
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
import {
  Camera,
  UserRound,
  Save,
  ArrowLeftCircle,
  BadgeCheck,
  BadgeAlert,
  MapPinHouse,
  Briefcase,
  Hospital,
  BanknoteArrowDown,
  CalendarRange,
  Settings,
  Workflow,
} from 'lucide-react'
import { Toast } from '@/components/Toast'
import LoadingImage from '@/components/LoadingImage'
import { changedFields } from '@/utils/changedFields'
import Swal from 'sweetalert2'
import Select from 'react-select'
import { getSelectStyles } from '@/components/StyleManagementCollection'
import dayjs from 'dayjs'
import utc from 'dayjs/plugin/utc'
import { useSelector } from 'react-redux'
import noOptions from '@/utils/noOptions'
import { customFilterOption } from '@/utils/filterOption'
import { notifyHiddenError } from '@/utils/notifyHiddenError'
import { withCurrentOption } from '@/utils/currentOption'

dayjs.extend(utc)

const workstationOptions = (processes) =>
  (Array.isArray(processes) ? processes : []).flatMap((process) => {
    const subprocesses = process.subprocesses ?? []
    if (!subprocesses.length) {
      return [
        {
          label: process.name,
          level: 'process',
          options: [{ value: process.id, label: process.name }],
        },
      ]
    }
    const leaves = subprocesses.filter((subprocess) => !subprocess.operations?.length)
    const withOperations = subprocesses.filter((subprocess) => subprocess.operations?.length)
    return [
      ...(leaves.length
        ? [
            {
              label: process.name,
              level: 'process',
              options: leaves.map((subprocess) => ({
                value: subprocess.id,
                label: subprocess.name,
              })),
            },
          ]
        : []),
      ...withOperations.map((subprocess, index) => ({
        label: subprocess.name,
        level: 'subprocess',
        parent: !leaves.length && index === 0 ? process.name : null,
        options: subprocess.operations.map((operation) => ({
          value: operation.id,
          label: operation.name,
          nested: true,
        })),
      })),
    ]
  })

const formatWorkstationGroup = (group) =>
  group.level === 'subprocess' ? (
    <div>
      {group.parent && <div className="mb-1">{group.parent}</div>}
      <div className="ps-3">{group.label}</div>
    </div>
  ) : (
    group.label
  )

const formatWorkstationOption = (option, { context }) =>
  context === 'menu' && option.nested ? <span className="ps-3">{option.label}</span> : option.label

const Edit = ({
  employee,
  onChangeView,
  onSubmit,
  errors,
  allPositions,
  people,
  positions,
  risk_managers,
  health_entities,
  pension_funds,
  compensation_funds,
  areas,
  processes,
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
    person_id: '',
    position_id: '',
    risk_manager_id: '',
    health_entity_id: '',
    pension_fund_id: '',
    compensation_fund_id: '',
    area_id: employee?.position?.area?.[0]?.id ?? '',
    start_date: '',
    end_date: '',
    workstation_id: '',
  })

  useEffect(() => {
    if (employee) {
      setFormData({
        person_id: employee.person_id || '',
        position_id: employee.position_id || '',
        risk_manager_id: employee.risk_manager_id || '',
        health_entity_id: employee.health_entity_id || '',
        pension_fund_id: employee.pension_fund_id || '',
        compensation_fund_id: employee.compensation_fund_id || '',
        area_id: employee?.position?.area?.[0]?.id || '',
        start_date: employee.start_date ? employee.start_date.split(' ')[0] : '',
        end_date: employee.end_date ? employee.end_date.split(' ')[0] : '',
        workstation_id: employee.workstation_id || '',
      })
    }
  }, [employee])

  useEffect(() => {
    if (!formData.area_id) return
    allPositions(formData.area_id)
  }, [formData.area_id])

  const hasChanges =
    !!employee &&
    Object.keys(
      changedFields(
        {
          person_id: formData.person_id,
          position_id: formData.position_id,
          risk_manager_id: formData.risk_manager_id,
          health_entity_id: formData.health_entity_id,
          pension_fund_id: formData.pension_fund_id,
          compensation_fund_id: formData.compensation_fund_id,
          start_date: formData.start_date,
          end_date: formData.end_date || null,
          workstation_id: formData.workstation_id || null,
        },
        {
          ...employee,
          start_date: employee.start_date?.split(' ')[0],
          end_date: employee.end_date?.split(' ')[0],
        },
      ),
    ).length > 0

  const handleSubmit = async (event) => {
    event.preventDefault()
    if (!hasChanges) {
      Toast.fire({ icon: 'info', title: 'No hay cambios para guardar' })
      return
    }
    Swal.fire({
      title: 'Editar Empleado',
      html: `<div style="font-size:14px">
              Se actualizará la información del empleado en el sistema.<br/>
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
            employee.id,
            changedFields(
              {
                person_id: formData.person_id,
                position_id: formData.position_id,
                risk_manager_id: formData.risk_manager_id,
                health_entity_id: formData.health_entity_id,
                pension_fund_id: formData.pension_fund_id,
                compensation_fund_id: formData.compensation_fund_id,
                start_date: formData.start_date,
                end_date: formData.end_date || null,
                workstation_id: formData.workstation_id || null,
              },
              {
                ...employee,
                start_date: employee.start_date?.split(' ')[0],
                end_date: employee.end_date?.split(' ')[0],
              },
            ),
          )
          setValidated(true)
          Toast.fire({
            icon: 'success',
            title: response.message,
          })
          setFormData({
            person_id: '',
            position_id: '',
            risk_manager_id: '',
            health_entity_id: '',
            pension_fund_id: '',
            compensation_fund_id: '',
            area_id: '',
            start_date: '',
            end_date: '',
          })
          onChangeView({ name: 'list', title: 'Listar Empleados' })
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
            'workstation_id',
            'person_id',
            'start_date',
            'end_date',
            'position_id',
            'risk_manager_id',
            'health_entity_id',
            'pension_fund_id',
            'compensation_fund_id',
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

  const workstationErrors = [...(errorsOf('workstation_id') ?? [])]

  const positionOptions = withCurrentOption(
    (Array.isArray(positions) ? positions : []).map((position) => ({
      value: position.id,
      label: `${position?.name} `,
    })),
    String(formData.area_id) === String(employee?.position?.area?.[0]?.id)
      ? employee?.position
      : null,
  )

  const workstationGroups = (() => {
    const groups = workstationOptions(processes)
    const stored = employee?.workstation
    const listed = groups.some((group) =>
      group.options.some((option) => option.value === stored?.id),
    )

    return stored?.id && !listed
      ? [
          ...groups,
          {
            label: stored.name,
            level: 'process',
            options: [{ value: stored.id, label: stored.name }],
          },
        ]
      : groups
  })()

  const isDataReady =
    employee &&
    Array.isArray(people) &&
    Array.isArray(areas) &&
    Array.isArray(risk_managers) &&
    Array.isArray(health_entities) &&
    Array.isArray(pension_funds) &&
    Array.isArray(compensation_funds) &&
    Array.isArray(processes) &&
    (!employee.position?.area?.[0]?.id || Array.isArray(positions))
  if (!isDataReady) {
    return (
      <CCard className="mb-4 p-3 p-md-4 shadow-sm border-0 d-flex justify-content-center align-items-center min-h-500">
        <div className="text-center">
          <div className="gears-loader mb-3">
            <div className="gears-container mb-3">
              <Settings size={40} className="gear gear-large text-primary" />
              <Settings size={24} className="gear gear-small text-secondary" />
            </div>
          </div>
          <h5 className="fw-bold font-montserrat text-secondary">Preparando Formulario</h5>
          <p className="text-muted font-inter small">
            Estamos cargando la información necesaria...
          </p>
        </div>
      </CCard>
    )
  }

  const selectedPerson =
    employee?.person?.id === formData.person_id
      ? employee.person
      : Array.isArray(people)
        ? people.find((person) => person.id === formData.person_id)
        : undefined
  const personPhoto = selectedPerson?.photo?.path

  return (
    <CCard className="mb-4 p-3 p-md-4 shadow-sm border-0 animate-fade-in">
      <div className="d-flex align-items-center mb-4">
        <IoMdArrowDropright className="text-kanri-red" size={35} />
        <span className="fw-bold fs-5 font-montserrat">Editar Empleado</span>
      </div>
      <CForm className="row g-3 needs-validation px-0 py-3 p-md-4" onSubmit={handleSubmit}>
        <div className="person-grid">
          <div className="pg-photo">
            <div className="d-flex flex-column align-items-center">
              <CFormLabel className="d-flex gap-2 font-inter align-items-center text-nowrap">
                Foto
              </CFormLabel>
              <div className="person-photo">
                <div className="rounded-circle d-flex align-items-center justify-content-center overflow-hidden w-100 h-100 bg-kanri-gray-50 photo-frame">
                  {personPhoto ? (
                    <LoadingImage
                      className="w-100 h-100 object-fit-cover"
                      src={personPhoto}
                      alt="Foto de la persona"
                      fallback={
                        <span className="fw-bold fs-1 text-muted">
                          {selectedPerson?.names?.charAt(0)}
                        </span>
                      }
                    />
                  ) : (
                    <Camera size={72} className="text-muted" />
                  )}
                </div>
              </div>
            </div>
          </div>
          <div className="pg-18">
            <CFormLabel
              htmlFor="field-person_id"
              className="d-flex gap-2 font-inter align-items-center text-nowrap"
            >
              <UserRound size={15} /> Persona
              <span className="required-mark">*</span>
            </CFormLabel>
            <Select
              inputId="field-person_id"
              noOptionsMessage={noOptions('personas')}
              name="person_id"
              value={
                Array.isArray(people)
                  ? (people
                      ?.map((person) => ({
                        value: person.id,
                        label: `${person?.document || ''} | ${person?.names || ''} ${person?.last_names || ''} `,
                      }))
                      .find((opt) => opt.value === formData.person_id) ?? null)
                  : null
              }
              isDisabled
              onChange={(selected) =>
                handleChange({
                  target: {
                    name: 'person_id',
                    value: selected?.value || '',
                  },
                })
              }
              isSearchable
              filterOption={customFilterOption}
              className="w-100 font-montserrat"
              classNamePrefix="react-select"
              placeholder={null}
              menuPortalTarget={document.body}
              menuPosition="fixed"
              styles={getSelectStyles({
                isInvalid: !!errorsOf('person_id'),
                isValid:
                  !errorsOf('person_id') && formData.person_id !== '' && showValid('person_id'),
              })}
            />
            <CFormFeedback invalid className={!!errorsOf('person_id') ? 'd-block' : 'd-none'}>
              {errorsOf('person_id')?.map((error, index) => (
                <div key={index} className="d-flex align-items-center gap-1">
                  <BadgeAlert size={13} />
                  <small className="font-inter">{error}</small>
                </div>
              ))}
            </CFormFeedback>

            <CFormFeedback
              valid
              className={
                !errorsOf('person_id') && formData.person_id !== '' && showValid('person_id')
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
          <div className="pg-9">
            <CFormLabel
              htmlFor="field-start_date"
              className="d-flex gap-2 font-inter align-items-center text-nowrap"
            >
              <CalendarRange size={15} /> Fecha Inicio de Contrato
              <span className="required-mark">*</span>
            </CFormLabel>
            <CFormInput
              id="field-start_date"
              type="date"
              name="start_date"
              value={formData.start_date}
              onChange={handleChange}
              invalid={!!errorsOf('start_date')}
              valid={
                !errorsOf('start_date') && formData.start_date !== '' && showValid('start_date')
              }
              className="font-montserrat input-custom"
            />
            <CFormFeedback invalid>
              {errorsOf('start_date')?.map((error, index) => (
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
          <div className="pg-9">
            <CFormLabel
              htmlFor="field-end_date"
              className="d-flex gap-2 font-inter align-items-center text-nowrap"
            >
              <CalendarRange size={15} /> Fecha Fin de Contrato
            </CFormLabel>
            <CFormInput
              id="field-end_date"
              type="date"
              name="end_date"
              disabled={!formData.start_date}
              title={!formData.start_date ? 'Elige primero la fecha de inicio' : undefined}
              value={formData.end_date}
              onChange={handleChange}
              invalid={!!errorsOf('end_date')}
              valid={!errorsOf('end_date') && formData.end_date !== '' && showValid('end_date')}
              className="font-montserrat input-custom"
            />
            <CFormFeedback invalid>
              {errorsOf('end_date')?.map((error, index) => (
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
          <div className="pg-18">
            <CFormLabel
              htmlFor="field-area_id"
              className="d-flex gap-2 font-inter align-items-center text-nowrap"
            >
              <MapPinHouse size={15} /> Área
              <span className="required-mark">*</span>
            </CFormLabel>
            <Select
              inputId="field-area_id"
              noOptionsMessage={noOptions('áreas')}
              classNamePrefix="react-select"
              name="area_id"
              value={
                Array.isArray(areas)
                  ? (areas
                      ?.map((area) => ({
                        value: area.id,
                        label: `${area?.name} `,
                      }))
                      .find((opt) => opt.value === formData.area_id) ?? null)
                  : null
              }
              onChange={(selected) =>
                handleChange({
                  target: {
                    name: 'area_id',
                    value: selected?.value || '',
                  },
                })
              }
              options={
                Array.isArray(areas)
                  ? areas.map((area) => ({
                      value: area.id,
                      label: `${area.name}`,
                    }))
                  : []
              }
              isDisabled={!Array.isArray(areas)}
              isSearchable
              filterOption={customFilterOption}
              className="w-100 font-montserrat"
              placeholder={'Seleccione un área'}
              menuPortalTarget={document.body}
              menuPosition="fixed"
              styles={getSelectStyles({
                isInvalid: formData.area_id === '' && errors.position_id,
                isValid: formData.area_id !== '' && showValid('area_id'),
              })}
            />
            <CFormFeedback
              invalid
              className={formData.area_id === '' && errors.position_id ? 'd-block' : 'd-none'}
            >
              <div className="d-flex align-items-center gap-1">
                <BadgeAlert size={13} />
                <small className="font-inter">Este campo es obligatorio.</small>
              </div>
            </CFormFeedback>
            <CFormFeedback
              valid
              className={formData.area_id !== '' && showValid('area_id') ? 'd-block' : 'd-none'}
            >
              <div className="d-flex align-items-center gap-1">
                <BadgeCheck size={13} />
                <small className="font-inter">Dato válido</small>
              </div>
            </CFormFeedback>
          </div>
          <div className="pg-half">
            <CFormLabel
              htmlFor="field-position_id"
              className="d-flex gap-2 font-inter align-items-center text-nowrap"
            >
              <Briefcase size={15} /> Cargo
              <span className="required-mark">*</span>
            </CFormLabel>
            <Select
              inputId="field-position_id"
              noOptionsMessage={noOptions('cargos')}
              classNamePrefix="react-select"
              name="position_id"
              value={
                Array.isArray(positions)
                  ? (positionOptions.find((opt) => opt.value === formData.position_id) ?? null)
                  : null
              }
              onChange={(selected) =>
                handleChange({
                  target: {
                    name: 'position_id',
                    value: selected?.value || '',
                  },
                })
              }
              options={Array.isArray(positions) ? positionOptions : []}
              isDisabled={!Array.isArray(positions) || formData.area_id === ''}
              isSearchable
              filterOption={customFilterOption}
              className="w-100 font-montserrat"
              placeholder={
                formData.area_id === '' ? 'Elige primero el área' : 'Seleccione un cargo'
              }
              menuPortalTarget={document.body}
              menuPosition="fixed"
              styles={getSelectStyles({
                isInvalid: !!errorsOf('position_id'),
                isValid:
                  !errorsOf('position_id') &&
                  formData.position_id !== '' &&
                  showValid('position_id'),
              })}
            />
            <CFormFeedback invalid className={!!errorsOf('position_id') ? 'd-block' : 'd-none'}>
              {errorsOf('position_id')?.map((error, index) => (
                <div key={index} className="d-flex align-items-center gap-1">
                  <BadgeAlert size={13} />
                  <small className="font-inter">{error}</small>
                </div>
              ))}
            </CFormFeedback>

            <CFormFeedback
              valid
              className={
                !errorsOf('position_id') && formData.position_id !== '' && showValid('position_id')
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
          <div className="pg-half">
            <CFormLabel
              htmlFor="field-workstation_id"
              className="d-flex gap-2 font-inter align-items-center text-nowrap"
            >
              <Workflow size={15} /> Puesto de Trabajo
            </CFormLabel>
            <Select
              inputId="field-workstation_id"
              noOptionsMessage={noOptions('puestos de trabajo')}
              classNamePrefix="react-select"
              name="workstation_id"
              value={
                workstationGroups
                  .flatMap((group) => group.options)
                  .find((opt) => opt.value === Number(formData.workstation_id)) ?? null
              }
              onChange={(selected) =>
                handleChange({
                  target: {
                    name: 'workstation_id',
                    value: selected?.value || '',
                  },
                })
              }
              options={workstationGroups}
              formatGroupLabel={formatWorkstationGroup}
              formatOptionLabel={formatWorkstationOption}
              isClearable
              isSearchable
              filterOption={customFilterOption}
              className="w-100 font-montserrat"
              placeholder={'Seleccione el puesto (opcional)'}
              menuPortalTarget={document.body}
              menuPosition="fixed"
              styles={getSelectStyles({
                isInvalid: workstationErrors.length,
                isValid: formData.workstation_id !== '' && showValid('workstation_id'),
              })}
            />
            <CFormFeedback invalid className={workstationErrors.length ? 'd-block' : 'd-none'}>
              {workstationErrors.map((error, index) => (
                <div key={index} className="d-flex align-items-center gap-1">
                  <BadgeAlert size={13} />
                  <small className="font-inter">{error}</small>
                </div>
              ))}
            </CFormFeedback>
            <CFormFeedback
              valid
              className={
                !workstationErrors.length &&
                formData.workstation_id !== '' &&
                showValid('workstation_id')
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
          <div className="pg-half">
            <CFormLabel
              htmlFor="field-risk_manager_id"
              className="d-flex gap-2 font-inter align-items-center text-nowrap"
            >
              <Hospital size={15} /> Administradora de Riesgos
              <span className="required-mark">*</span>
            </CFormLabel>
            <Select
              inputId="field-risk_manager_id"
              noOptionsMessage={noOptions('administradoras de riesgos')}
              classNamePrefix="react-select"
              name="risk_manager_id"
              value={
                Array.isArray(risk_managers)
                  ? (risk_managers
                      ?.map((a) => ({
                        value: a.id,
                        label: `${a?.name} `,
                      }))
                      .find((opt) => opt.value === formData.risk_manager_id) ?? null)
                  : null
              }
              onChange={(selected) =>
                handleChange({
                  target: {
                    name: 'risk_manager_id',
                    value: selected?.value || '',
                  },
                })
              }
              invalid={!!errorsOf('risk_manager_id')}
              valid={
                !errorsOf('risk_manager_id') &&
                formData.risk_manager_id !== '' &&
                showValid('risk_manager_id')
              }
              options={
                Array.isArray(risk_managers)
                  ? risk_managers.map((a) => ({
                      value: a.id,
                      label: `${a.name}`,
                    }))
                  : []
              }
              isDisabled={!Array.isArray(risk_managers)}
              isSearchable
              filterOption={customFilterOption}
              className="w-100 font-montserrat"
              placeholder={'Seleccione…'}
              menuPortalTarget={document.body}
              menuPosition="fixed"
              styles={getSelectStyles({
                isInvalid: !!errorsOf('risk_manager_id'),
                isValid:
                  !errorsOf('risk_manager_id') &&
                  formData.risk_manager_id !== '' &&
                  showValid('risk_manager_id'),
              })}
            />
            <CFormFeedback invalid className={!!errorsOf('risk_manager_id') ? 'd-block' : 'd-none'}>
              {errorsOf('risk_manager_id')?.map((error, index) => (
                <div key={index} className="d-flex align-items-center gap-1">
                  <BadgeAlert size={13} />
                  <small className="font-inter">{error}</small>
                </div>
              ))}
            </CFormFeedback>
            <CFormFeedback
              valid
              className={
                !errorsOf('risk_manager_id') &&
                formData.risk_manager_id !== '' &&
                showValid('risk_manager_id')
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
          <div className="pg-half">
            <CFormLabel
              htmlFor="field-health_entity_id"
              className="d-flex gap-2 font-inter align-items-center text-nowrap"
            >
              <Hospital size={15} /> Entidad de Salud
              <span className="required-mark">*</span>
            </CFormLabel>
            <Select
              inputId="field-health_entity_id"
              noOptionsMessage={noOptions('entidades de salud')}
              classNamePrefix="react-select"
              name="health_entity_id"
              value={
                Array.isArray(health_entities)
                  ? (health_entities
                      ?.map((e) => ({
                        value: e.id,
                        label: `${e?.name} `,
                      }))
                      .find((opt) => opt.value === formData.health_entity_id) ?? null)
                  : null
              }
              onChange={(selected) =>
                handleChange({
                  target: {
                    name: 'health_entity_id',
                    value: selected?.value || '',
                  },
                })
              }
              invalid={!!errorsOf('health_entity_id')}
              valid={
                !errorsOf('health_entity_id') &&
                formData.health_entity_id !== '' &&
                showValid('health_entity_id')
              }
              options={
                Array.isArray(health_entities)
                  ? health_entities.map((e) => ({
                      value: e.id,
                      label: `${e?.name} `,
                    }))
                  : []
              }
              isDisabled={!Array.isArray(health_entities) && formData.health_entity_id === ''}
              isSearchable
              filterOption={customFilterOption}
              className="w-100 font-montserrat"
              placeholder={'Seleccione…'}
              menuPortalTarget={document.body}
              menuPosition="fixed"
              styles={getSelectStyles({
                isInvalid: !!errorsOf('health_entity_id'),
                isValid:
                  !errorsOf('health_entity_id') &&
                  formData.health_entity_id !== '' &&
                  showValid('health_entity_id'),
              })}
            />
            <CFormFeedback
              invalid
              className={!!errorsOf('health_entity_id') ? 'd-block' : 'd-none'}
            >
              {errorsOf('health_entity_id')?.map((error, index) => (
                <div key={index} className="d-flex align-items-center gap-1">
                  <BadgeAlert size={13} />
                  <small className="font-inter">{error}</small>
                </div>
              ))}
            </CFormFeedback>
            <CFormFeedback
              valid
              className={
                !errorsOf('health_entity_id') &&
                formData.health_entity_id !== '' &&
                showValid('health_entity_id')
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
          <div className="pg-half">
            <CFormLabel
              htmlFor="field-pension_fund_id"
              className="d-flex gap-2 font-inter align-items-center text-nowrap"
            >
              <BanknoteArrowDown size={15} /> Fondo de Pensión
              <span className="required-mark">*</span>
            </CFormLabel>
            <Select
              inputId="field-pension_fund_id"
              noOptionsMessage={noOptions('fondos de pensión')}
              classNamePrefix="react-select"
              name="pension_fund_id"
              value={
                Array.isArray(pension_funds)
                  ? (pension_funds
                      ?.map((p) => ({
                        value: p.id,
                        label: `${p?.name} `,
                      }))
                      .find((opt) => opt.value === formData.pension_fund_id) ?? null)
                  : null
              }
              onChange={(selected) =>
                handleChange({
                  target: {
                    name: 'pension_fund_id',
                    value: selected?.value || '',
                  },
                })
              }
              invalid={!!errorsOf('pension_fund_id')}
              valid={
                !errorsOf('pension_fund_id') &&
                formData.pension_fund_id !== '' &&
                showValid('pension_fund_id')
              }
              options={
                Array.isArray(pension_funds)
                  ? pension_funds.map((p) => ({
                      value: p.id,
                      label: `${p.name}`,
                    }))
                  : []
              }
              isDisabled={!Array.isArray(pension_funds)}
              isSearchable
              filterOption={customFilterOption}
              className="w-100 font-montserrat"
              placeholder={'Seleccione…'}
              menuPortalTarget={document.body}
              menuPosition="fixed"
              styles={getSelectStyles({
                isInvalid: !!errorsOf('pension_fund_id'),
                isValid:
                  !errorsOf('pension_fund_id') &&
                  formData.pension_fund_id !== '' &&
                  showValid('pension_fund_id'),
              })}
            />
            <CFormFeedback invalid className={!!errorsOf('pension_fund_id') ? 'd-block' : 'd-none'}>
              {errorsOf('pension_fund_id')?.map((error, index) => (
                <div key={index} className="d-flex align-items-center gap-1">
                  <BadgeAlert size={13} />
                  <small className="font-inter">{error}</small>
                </div>
              ))}
            </CFormFeedback>
            <CFormFeedback
              valid
              className={
                !errorsOf('pension_fund_id') &&
                formData.pension_fund_id !== '' &&
                showValid('pension_fund_id')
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
          <div className="pg-half">
            <CFormLabel
              htmlFor="field-compensation_fund_id"
              className="d-flex gap-2 font-inter align-items-center text-nowrap"
            >
              <BanknoteArrowDown size={15} /> Caja de Compensación
              <span className="required-mark">*</span>
            </CFormLabel>
            <Select
              inputId="field-compensation_fund_id"
              noOptionsMessage={noOptions('cajas de compensación')}
              classNamePrefix="react-select"
              name="compensation_fund_id"
              value={
                Array.isArray(compensation_funds)
                  ? (compensation_funds
                      ?.map((c) => ({
                        value: c.id,
                        label: `${c?.name} `,
                      }))
                      .find((opt) => opt.value === formData.compensation_fund_id) ?? null)
                  : null
              }
              onChange={(selected) =>
                handleChange({
                  target: {
                    name: 'compensation_fund_id',
                    value: selected?.value || '',
                  },
                })
              }
              invalid={!!errorsOf('compensation_fund_id')}
              valid={
                !errorsOf('compensation_fund_id') &&
                formData.compensation_fund_id !== '' &&
                showValid('compensation_fund_id')
              }
              options={
                Array.isArray(compensation_funds)
                  ? compensation_funds.map((c) => ({
                      value: c.id,
                      label: `${c?.name} `,
                    }))
                  : []
              }
              isDisabled={
                !Array.isArray(compensation_funds) && formData.compensation_fund_id === ''
              }
              isSearchable
              filterOption={customFilterOption}
              className="w-100 font-montserrat"
              placeholder={'Seleccione…'}
              menuPortalTarget={document.body}
              menuPosition="fixed"
              styles={getSelectStyles({
                isInvalid: !!errorsOf('compensation_fund_id'),
                isValid:
                  !errorsOf('compensation_fund_id') &&
                  formData.compensation_fund_id !== '' &&
                  showValid('compensation_fund_id'),
              })}
            />
            <CFormFeedback
              invalid
              className={!!errorsOf('compensation_fund_id') ? 'd-block' : 'd-none'}
            >
              {errorsOf('compensation_fund_id')?.map((error, index) => (
                <div key={index} className="d-flex align-items-center gap-1">
                  <BadgeAlert size={13} />
                  <small className="font-inter">{error}</small>
                </div>
              ))}
            </CFormFeedback>
            <CFormFeedback
              valid
              className={
                !errorsOf('compensation_fund_id') &&
                formData.compensation_fund_id !== '' &&
                showValid('compensation_fund_id')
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
        </div>
        <div className="d-flex justify-content-between align-items-center gap-2 mt-4 mt-md-5">
          <CButton
            className="d-flex align-items-center gap-2 font-poppins  btn-primary-revolve me-2"
            onClick={() => {
              confirmLeave(hasChanges, () =>
                onChangeView({ name: 'list', title: 'Listar Empleados' }),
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
