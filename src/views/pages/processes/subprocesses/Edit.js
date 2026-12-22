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
  CFormCheck,
  CInputGroup,
  CSpinner,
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
  Gauge,
  Tag,
  X,
  GitBranch,
  ListTree,
  Palette,
} from 'lucide-react'
import Select from 'react-select'
import { getSelectStyles } from '@/components/StyleManagementCollection'
import { Toast } from '@/components/Toast'
import { changedFields } from '@/utils/changedFields'
import Swal from 'sweetalert2'
import LoadingForm from '@/components/LoadingForm'
import { useSelector } from 'react-redux'
import noOptions from '@/utils/noOptions'
import { customFilterOption } from '@/utils/filterOption'
import { notifyHiddenError } from '@/utils/notifyHiddenError'

const Edit = ({
  process,
  subprocess,
  onChangeView,
  onSubmit,
  errors,
  siblings = [],
  tones = [],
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
  const inheritedMeasurement = process?.settings?.productivity_measurement
  const [formData, setFormData] = useState({})

  useEffect(() => {
    if (subprocess) {
      setFormData({
        process_id: process.id,
        name: subprocess.name || '',
        description: subprocess.description || '',
        operations: subprocess.settings.operations || false,
        operation_flow: subprocess.settings.operation_flow || '',
        after_subprocesses: (subprocess.after_subprocesses ?? []).map((s) => ({
          value: s.id,
          label: s.name,
        })),
        in_technical_sheet: subprocess.settings.in_technical_sheet || false,
        in_production_order: subprocess.settings.in_production_order || false,
        productivity_measurement: subprocess.settings.productivity_measurement || '',
        time_multiplier: subprocess.settings.time_multiplier || '',
        units_entry: subprocess.settings.units_entry || '',
        schedule_units: subprocess.settings.schedule_units || '',
        only_after_previous: subprocess.settings.only_after_previous || false,
        next_conditions: Object.fromEntries(
          Object.entries(subprocess.settings.next_conditions ?? {}).map(([id, condition]) => [
            id,
            condition?.wash_tone_ids ?? [],
          ]),
        ),
        next_except: Object.fromEntries(
          Object.entries(subprocess.settings.next_conditions ?? {}).map(([id, condition]) => [
            id,
            !!condition?.except,
          ]),
        ),
        next_returns: Object.fromEntries(
          Object.entries(subprocess.settings.next_conditions ?? {}).map(([id, condition]) => [
            id,
            !!condition?.returns,
          ]),
        ),
        color: subprocess.settings.color || '',
        time_multiplier_label: subprocess.settings.time_multiplier_label || '',
      })
    }
  }, [subprocess])

  const inSequence = process?.settings?.subprocess_flow === 'sequence'

  const hasChanges =
    !!subprocess &&
    Object.keys(formData).length > 0 &&
    Object.keys(
      changedFields(
        {
          name: formData.name,
          description: formData.description,
          after_subprocesses: inSequence
            ? (formData.after_subprocesses ?? []).map((s) => s.value)
            : [],
          settings: {
            operations: formData.operations,
            ...(formData.in_production_order &&
              formData.operations && { operation_flow: formData.operation_flow }),
            in_technical_sheet: formData.in_technical_sheet,
            in_production_order: formData.in_production_order,
            color: formData.color || null,
            productivity_measurement: formData.in_production_order
              ? formData.productivity_measurement || inheritedMeasurement || null
              : null,
            time_multiplier: formData.time_multiplier || null,
            units_entry: formData.units_entry || null,
            schedule_units: formData.schedule_units || null,
            ...(inSequence && { only_after_previous: !!formData.only_after_previous }),
            ...(inSequence && {
              next_conditions: Object.fromEntries(
                (formData.after_subprocesses ?? [])
                  .map((next) => [
                    next.value,
                    formData.next_conditions?.[next.value] ?? [],
                    !!formData.next_returns?.[next.value],
                  ])
                  .filter(([, toneIds, returns]) => toneIds.length || returns)
                  .map(([id, toneIds, returns]) => [
                    id,
                    {
                      ...(toneIds.length > 0 && {
                        wash_tone_ids: toneIds,
                        ...(formData.next_except?.[id] && { except: true }),
                      }),
                      ...(returns && { returns: true }),
                    },
                  ]),
              ),
            }),
            ...(formData.time_multiplier === 'manual' && {
              time_multiplier_label: formData.time_multiplier_label,
            }),
          },
        },
        {
          ...subprocess,
          after_subprocesses: (subprocess.after_subprocesses ?? []).map((item) => item.id),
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
      title: 'Editar Subproceso',
      html: `<div style="font-size:14px">
              Se guardará la nueva información del subproceso en el sistema.<br/>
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
            after_subprocesses: inSequence
              ? (formData.after_subprocesses ?? []).map((s) => s.value)
              : [],
            settings: {
              operations: formData.operations,
              ...(formData.in_production_order &&
                formData.operations && { operation_flow: formData.operation_flow }),
              in_technical_sheet: formData.in_technical_sheet,
              in_production_order: formData.in_production_order,
              color: formData.color || null,
              productivity_measurement: formData.in_production_order
                ? formData.productivity_measurement || inheritedMeasurement || null
                : null,
              time_multiplier: formData.time_multiplier || null,
              units_entry: formData.units_entry || null,
              schedule_units: formData.schedule_units || null,
              ...(inSequence && { only_after_previous: !!formData.only_after_previous }),
              ...(inSequence && {
                next_conditions: Object.fromEntries(
                  (formData.after_subprocesses ?? [])
                    .map((next) => [
                      next.value,
                      formData.next_conditions?.[next.value] ?? [],
                      !!formData.next_returns?.[next.value],
                    ])
                    .filter(([, toneIds, returns]) => toneIds.length || returns)
                    .map(([id, toneIds, returns]) => [
                      id,
                      {
                        ...(toneIds.length > 0 && {
                          wash_tone_ids: toneIds,
                          ...(formData.next_except?.[id] && { except: true }),
                        }),
                        ...(returns && { returns: true }),
                      },
                    ]),
                ),
              }),
              ...(formData.operations && {}),
              ...(formData.time_multiplier === 'manual' && {
                time_multiplier_label: formData.time_multiplier_label,
              }),
            },
          }
          const response = await onSubmit(
            subprocess?.id,
            changedFields(inf, {
              ...subprocess,
              after_subprocesses: (subprocess.after_subprocesses ?? []).map((item) => item.id),
            }),
          )
          setValidated(true)
          Toast.fire({
            icon: 'success',
            title: response.message,
          })
          setFormData({})
          onChangeView({ name: 'list', title: 'Listar Subprocesos' })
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
            'settings.productivity_measurement',
            'settings.units_entry',
            'settings.schedule_units',
            'settings.time_multiplier',
            'settings.operation_flow',
            'settings.operations',
            'name',
            'description',
            'settings.time_multiplier_label',
            'settings.color',
            'settings.next_conditions',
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
      [name]: value.toUpperCase(),
    }))
  }

  if (!(subprocess && formData && Array.isArray(siblings) && Array.isArray(tones))) {
    return (
      <LoadingForm
        title="Cargando información del subproceso"
        subtitle="Un momento mientras se obtienen los datos..."
        height="400px"
      />
    )
  }

  const nextErrors = Object.keys(errors ?? {}).filter(
    (key) => key === 'after_subprocesses' || key.startsWith('after_subprocesses.'),
  )
  const nextInvalid = nextErrors.length > 0
  const nextValid =
    !nextInvalid && formData.after_subprocesses?.length > 0 && showValid('after_subprocesses')

  const productivityMeasurementOptions = [
    { label: 'LOTE', value: 'lots' },
    { label: 'UNIDADES', value: 'units' },
  ]
  const unitsEntryOptions = [
    { label: 'CON +1 EN CADA PRENDA', value: 'plus' },
    { label: 'EL TOTAL AL FINALIZAR', value: 'finish' },
  ]
  const scheduleUnitsOptions = [
    { label: 'REPARTO AUTOMÁTICO DEL LOTE', value: 'auto' },
    { label: 'SE DIGITAN (TANDAS)', value: 'typed' },
  ]
  const timeMultiplierOptions = [
    { label: 'NADA', value: 'none' },
    { label: 'N° DE BOTONES DE LA FICHA', value: 'buttons' },
    { label: 'CANTIDAD QUE SE DIGITA AL PROGRAMAR', value: 'manual' },
  ]
  const operationFlowOptions = [
    { label: 'EN SECUENCIA', value: 'sequence' },
    { label: 'EN PARALELO', value: 'parallel' },
  ]
  const nextExceptOptions = [
    { label: 'Solo estos tonos', value: 'only' },
    { label: 'Todos menos estos', value: 'except' },
  ]
  const isInvalidProductivityMeasurement = !!errorsOf('settings.productivity_measurement')
  const isValidProductivityMeasurement =
    !!formData.productivity_measurement &&
    !errorsOf('settings.productivity_measurement') &&
    showValid('settings.productivity_measurement')
  const isInvalidUnitsEntry = !!errorsOf('settings.units_entry')
  const isValidUnitsEntry =
    !!formData.units_entry && !errorsOf('settings.units_entry') && showValid('settings.units_entry')
  const isInvalidScheduleUnits = !!errorsOf('settings.schedule_units')
  const isValidScheduleUnits =
    !!formData.schedule_units &&
    !errorsOf('settings.schedule_units') &&
    showValid('settings.schedule_units')
  const isInvalidTimeMultiplier = !!errorsOf('settings.time_multiplier')
  const isValidTimeMultiplier =
    !!formData.time_multiplier &&
    !errorsOf('settings.time_multiplier') &&
    showValid('settings.time_multiplier')
  const isInvalidOperationFlow = !!errorsOf('settings.operation_flow')
  const isValidOperationFlow =
    !errorsOf('settings.operation_flow') &&
    !!formData.operation_flow &&
    !!formData.operations &&
    showValid('settings.operation_flow')

  return (
    <CCard className="mb-4 p-3 p-md-4 shadow-sm border-0 animate-fade-in">
      <div className="d-flex align-items-center mb-3">
        <IoMdArrowDropright className="text-kanri-red" size={35} />
        <span className="fw-bold fs-5 font-montserrat">Editar Subproceso</span>
      </div>
      <CForm className="row gx-3 gy-0 needs-validation px-0 py-3 p-md-4" onSubmit={handleSubmit}>
        <CCol xs={12} className="notif-sec-head mb-3">
          <span className="notif-num font-poppins">1</span>
          <span className="notif-sec-title font-poppins">Datos generales</span>
        </CCol>
        <CCol md={6} className="feedback-room">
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
        <CCol md={6} className="feedback-room">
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
        <CCol md={6} className="feedback-room">
          <CFormLabel
            htmlFor="field-color-asociado"
            className="d-flex gap-2 font-inter align-items-center"
          >
            <Palette size={15} /> Color asociado
          </CFormLabel>
          <div
            className={`d-flex align-items-center gap-2 px-2 border rounded-3 bg-white input-box ${errorsOf('settings.color') ? 'border-danger' : ''}`}
          >
            <input
              id="field-color-asociado"
              type="color"
              value={/^#[0-9A-F]{6}$/.test(formData.color || '') ? formData.color : '#000000'}
              onChange={(e) =>
                setFormData((prev) => ({ ...prev, color: e.target.value.toUpperCase() }))
              }
              title="Elegir color"
              className="border-0 p-0 bg-transparent cursor-pointer"
              style={{ width: '44px', height: '32px' }}
            />
            <input
              type="text"
              value={formData.color || ''}
              onChange={(e) => {
                const digits = e.target.value
                  .toUpperCase()
                  .replace(/[^0-9A-F]/g, '')
                  .slice(0, 6)
                setFormData((prev) => ({ ...prev, color: digits ? `#${digits}` : '' }))
              }}
              placeholder="#RRGGBB"
              maxLength={7}
              aria-label="Código hexadecimal del color"
              className="border-0 bg-transparent font-montserrat fs-sm w-100 py-2"
              style={{ outline: 'none' }}
            />
            {formData.color && (
              <button
                type="button"
                className="btn btn-sm p-0 border-0 text-kanri-muted d-flex"
                aria-label="Quitar color"
                onClick={() => setFormData((prev) => ({ ...prev, color: '' }))}
              >
                <X size={16} />
              </button>
            )}
          </div>
          {errorsOf('settings.color')?.map((error, index) => (
            <div key={index} className="d-flex align-items-center gap-1 text-danger mt-1">
              <BadgeAlert size={13} />
              <small className="font-inter ws-pre-line">{error}</small>
            </div>
          ))}
        </CCol>

        <CCol md={6} className="feedback-room">
          <CFormLabel className="d-flex gap-2 font-inter align-items-center">
            <FileCheckCorner size={15} /> ¿Cómo pasa la referencia por aquí?
          </CFormLabel>
          <div className="px-2 border rounded-3 d-flex flex-wrap align-items-center column-gap-3 bg-white input-box">
            <CFormCheck
              type="radio"
              name="in_technical_sheet"
              id="in_technical_sheet_automatic"
              label={<span className="font-montserrat">Automático: siempre pasa por aquí</span>}
              checked={!formData.in_technical_sheet}
              onChange={() => setFormData((prev) => ({ ...prev, in_technical_sheet: false }))}
            />
            <CFormCheck
              type="radio"
              name="in_technical_sheet"
              id="in_technical_sheet_sheet"
              label={
                <span className="font-montserrat">
                  Según la ficha: solo si la ficha técnica lo trae
                </span>
              }
              checked={!!formData.in_technical_sheet}
              onChange={() => setFormData((prev) => ({ ...prev, in_technical_sheet: true }))}
            />
          </div>
          <CFormFeedback valid>
            <div className="d-flex align-items-center gap-1">
              <BadgeCheck size={13} />
              <small className="font-inter">Dato válido</small>
            </div>
          </CFormFeedback>
        </CCol>
        <CCol md={6} className="feedback-room">
          <CFormLabel className="d-flex gap-2 font-inter align-items-center">
            <Workflow size={15} /> ¿Tiene Operaciones?
          </CFormLabel>
          <div className="px-2 border rounded-3 d-flex align-items-center bg-white input-box">
            <CFormCheck
              id="field-operations"
              name="operations"
              label={
                <span className="font-montserrat">
                  Selecciona si el subproceso tiene operaciones
                </span>
              }
              checked={formData.operations}
              onChange={(e) => {
                setFormData((prev) => ({
                  ...prev,
                  operations: e.target.checked,
                }))
              }}
              invalid={!!errorsOf('settings.operations')}
              valid={formData.operations && showValid('operations')}
            />
          </div>
          <CFormFeedback invalid className={errorsOf('settings.operations') ? 'd-block' : 'd-none'}>
            {errorsOf('settings.operations')?.map((error, index) => (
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
        <CCol md={6} className="feedback-room">
          <CFormLabel className="d-flex gap-2 font-inter align-items-center">
            <FileCheckCorner size={15} /> ¿Pertenece a la orden de producción?
          </CFormLabel>
          <div className="px-2 border rounded-3 d-flex align-items-center bg-white input-box">
            <CFormCheck
              id="field-in-production-order"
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
                  ...(!e.target.checked && {
                    productivity_measurement: '',
                    units_entry: '',
                    schedule_units: '',
                    time_multiplier: '',
                    time_multiplier_label: '',
                    operation_flow: '',
                    only_after_previous: false,
                    next_conditions: {},
                    next_except: {},
                    next_returns: {},
                    after_subprocesses: [],
                  }),
                }))
              }}
              valid={formData.in_production_order && showValid('in_production_order')}
            />
          </div>
          <CFormFeedback valid>
            <div className="d-flex align-items-center gap-1">
              <BadgeCheck size={13} />
              <small className="font-inter">Dato válido</small>
            </div>
          </CFormFeedback>
        </CCol>
        {formData.in_production_order && (
          <CCol xs={12} className="notif-sec-head mb-3 mt-4 pt-4 border-top">
            <span className="notif-num font-poppins">2</span>
            <span className="notif-sec-title font-poppins">Productividad</span>
          </CCol>
        )}
        {formData.in_production_order && (
          <CCol md={6} className="feedback-room">
            <CFormLabel
              htmlFor="field-como-se-mide-la-productividad"
              className="d-flex gap-2 font-inter align-items-center"
            >
              <Gauge size={15} /> ¿Cómo se mide la productividad?
            </CFormLabel>
            <CInputGroup>
              <Select
                inputId="field-como-se-mide-la-productividad"
                noOptionsMessage={noOptions('medidas de productividad')}
                value={
                  productivityMeasurementOptions.find(
                    (opt) => String(opt.value) === String(formData.productivity_measurement ?? ''),
                  ) ?? null
                }
                onChange={(selected) =>
                  setFormData((prev) => ({
                    ...prev,
                    productivity_measurement: selected?.value ?? '',
                  }))
                }
                options={productivityMeasurementOptions}
                isClearable
                isSearchable
                filterOption={customFilterOption}
                className="w-100 font-montserrat"
                placeholder="Seleccione una opción"
                menuPortalTarget={document.body}
                menuPosition="fixed"
                styles={getSelectStyles({
                  isInvalid: isInvalidProductivityMeasurement,
                  isValid: isValidProductivityMeasurement,
                })}
              />
              <CFormFeedback
                invalid
                className={isInvalidProductivityMeasurement ? 'd-block' : 'd-none'}
              >
                {errorsOf('settings.productivity_measurement')?.map((error, index) => (
                  <div key={index} className="d-flex align-items-center gap-1">
                    <BadgeAlert size={13} />
                    <small className="font-inter ws-pre-line">{error}</small>
                  </div>
                ))}
              </CFormFeedback>
              <CFormFeedback
                valid
                className={isValidProductivityMeasurement ? 'd-block' : 'd-none'}
              >
                <div className="d-flex align-items-center gap-1">
                  <BadgeCheck size={13} />
                  <small className="font-inter">Dato válido</small>
                </div>
              </CFormFeedback>
            </CInputGroup>
          </CCol>
        )}
        {formData.in_production_order && (
          <CCol md={6} className="feedback-room">
            <CFormLabel
              htmlFor="field-por-unidades-como-registran-lo-que-hicieron"
              className="d-flex gap-2 font-inter align-items-center"
            >
              <Gauge size={15} /> Por unidades, ¿cómo registran lo que hicieron?
            </CFormLabel>
            <CInputGroup>
              <Select
                inputId="field-por-unidades-como-registran-lo-que-hicieron"
                noOptionsMessage={noOptions('opciones')}
                value={
                  unitsEntryOptions.find(
                    (opt) => String(opt.value) === String(formData.units_entry ?? ''),
                  ) ?? null
                }
                onChange={(selected) =>
                  setFormData((prev) => ({ ...prev, units_entry: selected?.value ?? '' }))
                }
                options={unitsEntryOptions}
                isClearable
                isSearchable
                filterOption={customFilterOption}
                className="w-100 font-montserrat"
                placeholder="Seleccione una opción"
                menuPortalTarget={document.body}
                menuPosition="fixed"
                styles={getSelectStyles({
                  isInvalid: isInvalidUnitsEntry,
                  isValid: isValidUnitsEntry,
                })}
              />
              <CFormFeedback invalid className={isInvalidUnitsEntry ? 'd-block' : 'd-none'}>
                {errorsOf('settings.units_entry')?.map((error, index) => (
                  <div key={index} className="d-flex align-items-center gap-1">
                    <BadgeAlert size={13} />
                    <small className="font-inter ws-pre-line">{error}</small>
                  </div>
                ))}
              </CFormFeedback>
              <CFormFeedback valid className={isValidUnitsEntry ? 'd-block' : 'd-none'}>
                <div className="d-flex align-items-center gap-1">
                  <BadgeCheck size={13} />
                  <small className="font-inter">Dato válido</small>
                </div>
              </CFormFeedback>
            </CInputGroup>
          </CCol>
        )}
        {formData.in_production_order && (
          <CCol md={6} className="feedback-room">
            <CFormLabel
              htmlFor="field-por-unidades-como-se-ponen-las-unidades-al-programar"
              className="d-flex gap-2 font-inter align-items-center"
            >
              <Gauge size={15} /> Por unidades, ¿cómo se ponen las unidades al programar?
            </CFormLabel>
            <CInputGroup>
              <Select
                inputId="field-por-unidades-como-se-ponen-las-unidades-al-programar"
                noOptionsMessage={noOptions('opciones')}
                value={
                  scheduleUnitsOptions.find(
                    (opt) => String(opt.value) === String(formData.schedule_units ?? ''),
                  ) ?? null
                }
                onChange={(selected) =>
                  setFormData((prev) => ({ ...prev, schedule_units: selected?.value ?? '' }))
                }
                options={scheduleUnitsOptions}
                isClearable
                isSearchable
                filterOption={customFilterOption}
                className="w-100 font-montserrat"
                placeholder="Seleccione una opción"
                menuPortalTarget={document.body}
                menuPosition="fixed"
                styles={getSelectStyles({
                  isInvalid: isInvalidScheduleUnits,
                  isValid: isValidScheduleUnits,
                })}
              />
              <CFormFeedback invalid className={isInvalidScheduleUnits ? 'd-block' : 'd-none'}>
                {errorsOf('settings.schedule_units')?.map((error, index) => (
                  <div key={index} className="d-flex align-items-center gap-1">
                    <BadgeAlert size={13} />
                    <small className="font-inter ws-pre-line">{error}</small>
                  </div>
                ))}
              </CFormFeedback>
              <CFormFeedback valid className={isValidScheduleUnits ? 'd-block' : 'd-none'}>
                <div className="d-flex align-items-center gap-1">
                  <BadgeCheck size={13} />
                  <small className="font-inter">Dato válido</small>
                </div>
              </CFormFeedback>
            </CInputGroup>
          </CCol>
        )}
        {formData.in_production_order && (
          <CCol md={6} className="feedback-room">
            <CFormLabel
              htmlFor="field-por-que-se-multiplica-el-tiempo-de-la-regla"
              className="d-flex gap-2 font-inter align-items-center"
            >
              <X size={15} /> ¿Por qué se multiplica el tiempo de la regla?
            </CFormLabel>
            <CInputGroup>
              <Select
                inputId="field-por-que-se-multiplica-el-tiempo-de-la-regla"
                noOptionsMessage={noOptions('opciones')}
                value={
                  timeMultiplierOptions.find(
                    (opt) => String(opt.value) === String(formData.time_multiplier ?? ''),
                  ) ?? null
                }
                onChange={(selected) =>
                  setFormData((prev) => ({ ...prev, time_multiplier: selected?.value ?? '' }))
                }
                options={timeMultiplierOptions}
                isClearable
                isSearchable
                filterOption={customFilterOption}
                className="w-100 font-montserrat"
                placeholder="Seleccione una opción"
                menuPortalTarget={document.body}
                menuPosition="fixed"
                styles={getSelectStyles({
                  isInvalid: isInvalidTimeMultiplier,
                  isValid: isValidTimeMultiplier,
                })}
              />
              <CFormFeedback invalid className={isInvalidTimeMultiplier ? 'd-block' : 'd-none'}>
                {errorsOf('settings.time_multiplier')?.map((error, index) => (
                  <div key={index} className="d-flex align-items-center gap-1">
                    <BadgeAlert size={13} />
                    <small className="font-inter ws-pre-line">{error}</small>
                  </div>
                ))}
              </CFormFeedback>
              <CFormFeedback valid className={isValidTimeMultiplier ? 'd-block' : 'd-none'}>
                <div className="d-flex align-items-center gap-1">
                  <BadgeCheck size={13} />
                  <small className="font-inter">Dato válido</small>
                </div>
              </CFormFeedback>
            </CInputGroup>
          </CCol>
        )}
        {formData.in_production_order && formData.time_multiplier === 'manual' && (
          <CCol md={6} className="feedback-room">
            <CFormLabel
              htmlFor="field-que-cantidad-se-digita"
              className="d-flex gap-2 font-inter align-items-center"
            >
              <Tag size={15} /> ¿Qué cantidad se digita?
            </CFormLabel>
            <CInputGroup>
              <CFormInput
                id="field-que-cantidad-se-digita"
                value={formData.time_multiplier_label ?? ''}
                onChange={(e) =>
                  setFormData((prev) => ({
                    ...prev,
                    time_multiplier_label: e.target.value.toUpperCase(),
                  }))
                }
                placeholder="Ej.: GOLPES POR PRENDA"
                maxLength={40}
                invalid={!!errorsOf('settings.time_multiplier_label')}
                valid={
                  !errorsOf('settings.time_multiplier_label') &&
                  showValid('settings.time_multiplier_label')
                }
                className="font-montserrat input-custom rounded"
              />
              <CFormFeedback invalid>
                {errorsOf('settings.time_multiplier_label')?.map((error, index) => (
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
        )}
        {formData.in_production_order && formData.operations && (
          <CCol md={6} className="feedback-room">
            <CFormLabel
              htmlFor="field-como-trabajan-sus-operaciones"
              className="d-flex gap-2 font-inter align-items-center"
            >
              <GitBranch size={15} /> ¿Cómo trabajan sus operaciones?
              <span className="required-mark">*</span>
            </CFormLabel>
            <CInputGroup>
              <Select
                inputId="field-como-trabajan-sus-operaciones"
                noOptionsMessage={noOptions('opciones')}
                value={
                  operationFlowOptions.find(
                    (opt) => String(opt.value) === String(formData.operation_flow ?? ''),
                  ) ?? null
                }
                onChange={(selected) =>
                  setFormData((prev) => ({ ...prev, operation_flow: selected?.value ?? '' }))
                }
                options={operationFlowOptions}
                isSearchable
                filterOption={customFilterOption}
                className="w-100 font-montserrat"
                placeholder="Seleccione una opción"
                menuPortalTarget={document.body}
                menuPosition="fixed"
                styles={getSelectStyles({
                  isInvalid: isInvalidOperationFlow,
                  isValid: isValidOperationFlow,
                })}
              />
              <CFormFeedback invalid className={isInvalidOperationFlow ? 'd-block' : 'd-none'}>
                {errorsOf('settings.operation_flow')?.map((error, index) => (
                  <div key={index} className="d-flex align-items-center gap-1">
                    <BadgeAlert size={13} />
                    <small className="font-inter ws-pre-line">{error}</small>
                  </div>
                ))}
              </CFormFeedback>
              <CFormFeedback valid className={isValidOperationFlow ? 'd-block' : 'd-none'}>
                <div className="d-flex align-items-center gap-1">
                  <BadgeCheck size={13} />
                  <small className="font-inter">Dato válido</small>
                </div>
              </CFormFeedback>
            </CInputGroup>
          </CCol>
        )}
        {formData.in_production_order && (
          <CCol xs={12} className="notif-sec-head mb-3 mt-4 pt-4 border-top">
            <span className="notif-num font-poppins">3</span>
            <span className="notif-sec-title font-poppins">Secuencia</span>
          </CCol>
        )}
        {formData.in_production_order && (
          <CCol md={6} className="feedback-room">
            <CFormLabel
              htmlFor="field-after_subprocesses"
              className="d-flex gap-2 font-inter align-items-center"
            >
              <ListTree size={15} /> Siguientes subprocesos
            </CFormLabel>
            <Select
              inputId="field-after_subprocesses"
              isMulti
              name="after_subprocesses"
              value={formData.after_subprocesses}
              onChange={(selected) =>
                setFormData((prev) => ({ ...prev, after_subprocesses: selected ?? [] }))
              }
              options={siblings
                .filter((s) => s.id !== subprocess?.id)
                .map((s) => ({ value: s.id, label: s.name }))}
              isDisabled={!inSequence}
              isSearchable
              filterOption={customFilterOption}
              className="font-montserrat"
              placeholder={
                !inSequence
                  ? `${process.name} trabaja sus subprocesos en paralelo`
                  : 'Selecciona uno o varios...'
              }
              noOptionsMessage={noOptions('subprocesos')}
              styles={getSelectStyles({
                isInvalid: nextInvalid,
                isValid: nextValid,
                isMulti: true,
              })}
            />
            <CFormFeedback invalid className={nextInvalid ? 'd-block' : 'd-none'}>
              {nextErrors.map((key) => (
                <div key={key} className="d-flex align-items-center gap-1">
                  <BadgeAlert size={13} />
                  <small className="font-inter">
                    {key === 'after_subprocesses' ? '' : `Elemento ${+key.split('.')[1] + 1}. `}
                    {errorsOf(key)}
                  </small>
                </div>
              ))}
            </CFormFeedback>
            <CFormFeedback valid className={nextValid ? 'd-block' : 'd-none'}>
              <div className="d-flex align-items-center gap-1">
                <BadgeCheck size={13} />
                <small className="font-inter">Dato válido</small>
              </div>
            </CFormFeedback>
          </CCol>
        )}
        {formData.in_production_order && inSequence && (
          <CCol md={6} className="feedback-room">
            <CFormLabel className="d-flex gap-2 font-inter align-items-center">
              <GitBranch size={15} /> ¿Solo si el lote hace el subproceso anterior?
            </CFormLabel>
            <div className="px-2 border rounded-3 d-flex align-items-center bg-white input-box">
              <CFormCheck
                id="field-only-after-previous"
                name="only_after_previous"
                label={
                  <span className="font-montserrat">
                    Por ejemplo, centrifugado 2 solo si el lote hizo lavado 2
                  </span>
                }
                checked={!!formData.only_after_previous}
                onChange={(e) =>
                  setFormData((prev) => ({ ...prev, only_after_previous: e.target.checked }))
                }
              />
            </div>
          </CCol>
        )}
        {formData.in_production_order &&
          inSequence &&
          (formData.after_subprocesses ?? []).length > 0 && (
            <CCol xs={12}>
              <CFormLabel className="d-flex gap-2 font-inter align-items-center">
                <GitBranch size={15} /> Condición de cada siguiente (vacío = todos los tonos)
              </CFormLabel>
              <div className="d-flex flex-column gap-2">
                {(formData.after_subprocesses ?? []).map((next) => (
                  <div key={next.value} className="d-flex flex-wrap align-items-center gap-2">
                    <span className="font-inter fs-sm cell-width-160">→ {next.label}</span>
                    <Select
                      noOptionsMessage={noOptions('subprocesos')}
                      value={
                        nextExceptOptions.find(
                          (opt) =>
                            String(opt.value) ===
                            String(formData.next_except?.[next.value] ? 'except' : 'only'),
                        ) ?? null
                      }
                      onChange={(selected) =>
                        setFormData((prev) => ({
                          ...prev,
                          next_except: {
                            ...prev.next_except,
                            [next.value]: selected?.value === 'except',
                          },
                        }))
                      }
                      options={nextExceptOptions}
                      isSearchable
                      filterOption={customFilterOption}
                      className="cell-width-200 font-montserrat"
                      menuPortalTarget={document.body}
                      menuPosition="fixed"
                      styles={getSelectStyles({})}
                    />
                    <div className="flex-grow-1">
                      <Select
                        isMulti
                        value={tones
                          .filter((tone) =>
                            (formData.next_conditions?.[next.value] ?? []).includes(tone.id),
                          )
                          .map((tone) => ({ value: tone.id, label: tone.name }))}
                        onChange={(selected) =>
                          setFormData((prev) => ({
                            ...prev,
                            next_conditions: {
                              ...prev.next_conditions,
                              [next.value]: (selected ?? []).map((option) => option.value),
                            },
                          }))
                        }
                        options={tones.map((tone) => ({ value: tone.id, label: tone.name }))}
                        isSearchable
                        filterOption={customFilterOption}
                        className="font-montserrat"
                        placeholder="Todos los tonos"
                        noOptionsMessage={noOptions('tonos')}
                        styles={getSelectStyles({
                          isInvalid: Object.keys(errors ?? {}).some(
                            (key) =>
                              (key === 'settings.next_conditions' ||
                                key.startsWith('settings.next_conditions.')) &&
                              !!errorsOf(key),
                          ),
                          isMulti: true,
                        })}
                      />
                    </div>
                    <CFormCheck
                      id={`next-returns-${next.value}`}
                      label={<span className="font-inter fs-sm">Regresa (vuelve a pasar)</span>}
                      checked={!!formData.next_returns?.[next.value]}
                      onChange={(e) =>
                        setFormData((prev) => ({
                          ...prev,
                          next_returns: { ...prev.next_returns, [next.value]: e.target.checked },
                        }))
                      }
                    />
                  </div>
                ))}
              </div>
              {Object.keys(errors ?? {})
                .filter(
                  (key) =>
                    key === 'settings.next_conditions' ||
                    key.startsWith('settings.next_conditions.'),
                )
                .flatMap((key) => errorsOf(key) ?? [])
                .map((error, index) => (
                  <small
                    key={index}
                    className="text-danger d-flex align-items-center gap-1 mt-1 font-inter"
                  >
                    <BadgeAlert size={13} /> {error}
                  </small>
                ))}
            </CCol>
          )}
        <div className="d-flex justify-content-between align-items-center gap-2 mt-4">
          <CButton
            className="d-flex align-items-center gap-2 font-poppins  btn-primary-revolve me-2"
            onClick={() =>
              confirmLeave(hasChanges, () =>
                onChangeView({ name: 'list', title: 'Listar Subprocesos' }),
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
