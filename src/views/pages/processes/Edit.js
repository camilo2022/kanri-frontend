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
  ListTree,
  Workflow,
  FileCheckCorner,
  ListChecks,
  Shuffle,
  Undo2,
  GitBranch,
  Palette,
  Archive,
  Repeat,
  ArrowRightLeft,
  ListRestart,
  X,
} from 'lucide-react'
import { Toast } from '@/components/Toast'
import { changedFields } from '@/utils/changedFields'
import Swal from 'sweetalert2'
import Select from 'react-select'
import { getSelectStyles } from '@/components/StyleManagementCollection'
import LoadingForm from '@/components/LoadingForm'
import { useSelector } from 'react-redux'
import noOptions from '@/utils/noOptions'
import { customFilterOption } from '@/utils/filterOption'
import { notifyHiddenError } from '@/utils/notifyHiddenError'

const Edit = ({ process, onChangeView, onSubmit, errors, processes }) => {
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
    if (process) {
      setFormData({
        name: process.name || '',
        description: process.description || '',
        after_processes: process.after_processes.map((p) => ({ value: p.id, label: p.name })),
        settings: {
          ...(process.settings || {}),
          change_schedule:
            process.settings?.change_schedule ??
            process.settings?.productivity_measurement === 'units',
        },
      })
    }
  }, [process])

  const hasChanges =
    !!process &&
    !!formData.settings &&
    Object.keys(
      changedFields(
        {
          name: formData.name,
          description: formData.description,
          after_processes: formData.after_processes.map((p) => p.value),
          settings: {
            subprocesses: formData.settings.subprocesses,
            ...(formData.settings.in_production_order &&
              formData.settings.subprocesses && {
                subprocess_flow: formData.settings.subprocess_flow,
              }),
            in_technical_sheet: formData.settings.in_technical_sheet,
            in_production_order: formData.settings.in_production_order,
            color: formData.settings.color || null,
            ...(formData.settings.in_production_order && {
              paragraph: formData.settings.paragraph,
              productivity_measurement: formData.settings.productivity_measurement,
            }),
            any_workstation: !!formData.settings.any_workstation,
            reprocesses: !!formData.settings.reprocesses,
            holding: !!formData.settings.holding,
            continuous: !!formData.settings.in_production_order && !!formData.settings.continuous,
            transfer_worked_only:
              !!formData.settings.in_production_order && !!formData.settings.transfer_worked_only,
            change_schedule:
              !!formData.settings.in_production_order && !!formData.settings.change_schedule,
          },
        },
        {
          ...process,
          after_processes: (process.after_processes ?? []).map((item) => item.id),
        },
      ),
    ).length > 0

  const isInvalid = Object.keys(errors).some((key) => key.startsWith('after_processes'))
  const isValid =
    !Object.keys(errors).some((key) => key.startsWith('after_processes')) &&
    formData?.after_processes?.length > 0 &&
    showValid('after_processes')

  const handleSubmit = async (event) => {
    event.preventDefault()
    if (!hasChanges) {
      Toast.fire({ icon: 'info', title: 'No hay cambios para guardar' })
      return
    }
    Swal.fire({
      title: 'Editar Proceso',
      html: `<div style="font-size:14px">
              Se guardará la nueva información del proceso en el sistema.<br/>
              <strong>¿Deseas continuar?</strong>
            </div>`,
      icon: 'question',
      showCancelButton: true,
      confirmButtonColor: '#3085d6',
      cancelButtonColor: '#d33',
      confirmButtonText: 'Sí, editar',
      cancelButtonText: 'Cancelar',
    }).then(async (result) => {
      if (result.isConfirmed) {
        try {
          const inf = {
            name: formData.name,
            description: formData.description,
            after_processes: formData.after_processes.map((p) => p.value),
            settings: {
              subprocesses: formData.settings.subprocesses,
              ...(formData.settings.in_production_order &&
                formData.settings.subprocesses && {
                  subprocess_flow: formData.settings.subprocess_flow,
                }),
              in_technical_sheet: formData.settings.in_technical_sheet,
              in_production_order: formData.settings.in_production_order,
              color: formData.settings.color || null,
              ...(formData.settings.in_production_order && {
                paragraph: formData.settings.paragraph,
                productivity_measurement: formData.settings.productivity_measurement,
              }),
              any_workstation: !!formData.settings.any_workstation,
              reprocesses: !!formData.settings.reprocesses,
              holding: !!formData.settings.holding,
              continuous: !!formData.settings.in_production_order && !!formData.settings.continuous,
              transfer_worked_only:
                !!formData.settings.in_production_order && !!formData.settings.transfer_worked_only,
              change_schedule:
                !!formData.settings.in_production_order && !!formData.settings.change_schedule,
            },
          }
          const response = await onSubmit(
            process?.id,
            changedFields(inf, {
              ...process,
              after_processes: (process.after_processes ?? []).map((item) => item.id),
            }),
          )
          setValidated(true)
          onChangeView({ name: 'list', title: 'Listar Procesos' })
          Toast.fire({
            icon: 'success',
            title: response.message,
          })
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
            'settings.productivity_measurement',
            'settings.subprocess_flow',
            'name',
            'description',
            'settings.in_technical_sheet',
            'settings.subprocesses',
            'settings.after_processes',
            'settings.in_production_order',
            'settings.color',
            'after_processes',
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

  const paragraphOptions = [{ label: 'LUGAR DE PRODUCCION', value: 'production_place' }]
  const productivityMeasurementOptions = [
    { label: 'LOTE', value: 'lots' },
    { label: 'UNIDADES', value: 'units' },
  ]
  const subprocessFlowOptions = [
    { label: 'EN SECUENCIA', value: 'sequence' },
    { label: 'EN PARALELO', value: 'parallel' },
  ]
  const isInvalidParagraph = !!errorsOf('settings.paragraph')
  const isValidParagraph =
    !errorsOf('settings.paragraph') &&
    !!formData.settings?.paragraph &&
    showValid('settings.paragraph')
  const isInvalidProductivityMeasurement = !!errorsOf('settings.productivity_measurement')
  const isValidProductivityMeasurement =
    !errorsOf('settings.productivity_measurement') &&
    !!formData.settings?.productivity_measurement &&
    showValid('settings.productivity_measurement')
  const isInvalidSubprocessFlow = !!errorsOf('settings.subprocess_flow')
  const isValidSubprocessFlow =
    !errorsOf('settings.subprocess_flow') &&
    !!formData.settings?.subprocess_flow &&
    !!formData.settings?.subprocesses &&
    showValid('settings.subprocess_flow')

  if (!(process && Array.isArray(processes) && formData)) {
    return (
      <LoadingForm
        title="Cargando información del proceso"
        subtitle="Un momento mientras se obtienen los datos..."
        height="400px"
      />
    )
  }

  return (
    <CCard className="mb-4 p-3 p-md-4 shadow-sm border-0 animate-fade-in">
      <div className="d-flex align-items-center mb-3">
        <IoMdArrowDropright className="text-kanri-red" size={35} />
        <span className="fw-bold fs-5 font-montserrat">Editar Proceso</span>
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
              value={
                /^#[0-9A-F]{6}$/.test(formData.settings?.color || '')
                  ? formData.settings?.color
                  : '#000000'
              }
              onChange={(e) =>
                setFormData((prev) => ({
                  ...prev,
                  settings: { ...prev.settings, color: e.target.value.toUpperCase() },
                }))
              }
              title="Elegir color"
              className="border-0 p-0 bg-transparent cursor-pointer"
              style={{ width: '44px', height: '32px' }}
            />
            <input
              type="text"
              value={formData.settings?.color || ''}
              onChange={(e) => {
                const digits = e.target.value
                  .toUpperCase()
                  .replace(/[^0-9A-F]/g, '')
                  .slice(0, 6)
                setFormData((prev) => ({
                  ...prev,
                  settings: { ...prev.settings, color: digits ? `#${digits}` : '' },
                }))
              }}
              placeholder="#RRGGBB"
              maxLength={7}
              aria-label="Código hexadecimal del color"
              className="border-0 bg-transparent font-montserrat fs-sm w-100 py-2"
              style={{ outline: 'none' }}
            />
            {formData.settings?.color && (
              <button
                type="button"
                className="btn btn-sm p-0 border-0 text-kanri-muted d-flex"
                aria-label="Quitar color"
                onClick={() =>
                  setFormData((prev) => ({ ...prev, settings: { ...prev.settings, color: '' } }))
                }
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
          <CFormLabel
            htmlFor="field-after_processes"
            className="d-flex gap-2 font-inter align-items-center"
          >
            <ListTree size={15} /> Siguientes Procesos
          </CFormLabel>
          <Select
            inputId="field-after_processes"
            noOptionsMessage={noOptions('procesos')}
            isMulti
            name="after_processes"
            value={formData.after_processes}
            onChange={(selectedOptions) => {
              setFormData({
                ...formData,
                after_processes: selectedOptions,
              })
            }}
            options={processes.map((p) => ({ value: p.id, label: p.name }))}
            isDisabled={!processes}
            isSearchable
            filterOption={customFilterOption}
            className="font-montserrat"
            placeholder="Selecciona uno o varios..."
            styles={getSelectStyles({
              isInvalid: !!errorsOf('after_processes'),
              isValid:
                !errorsOf('after_processes') &&
                formData.after_processes?.length > 0 &&
                showValid('after_processes'),
              isMulti: true,
            })}
          />
          <CFormFeedback invalid className={isInvalid ? 'd-block' : 'd-none'}>
            {Object.keys(errors)
              .filter((key) => key.startsWith('after_processes'))
              .map((e) => (
                <div className="d-flex align-items-center gap-1">
                  <BadgeAlert size={13} />
                  <small className="font-inter">
                    Elemento {+e.split('.')[1] + 1}. {errorsOf(e)}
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
        <CCol md={6} className="feedback-room">
          <CFormLabel className="d-flex gap-2 font-inter align-items-center">
            <Workflow size={15} /> ¿Tiene Subprocesos?
          </CFormLabel>
          <div className="px-2 border rounded-3 d-flex align-items-center bg-white input-box">
            <CFormCheck
              id="field-subprocesses"
              name="subprocesses"
              label={
                <span className="font-montserrat">Selecciona si el proceso tiene subprocesos</span>
              }
              checked={formData?.settings?.subprocesses}
              onChange={(e) => {
                setFormData((prev) => ({
                  ...prev,
                  settings: {
                    ...prev.settings,
                    subprocesses: e.target.checked,
                  },
                }))
              }}
              invalid={!!errorsOf('settings.subprocesses')}
              valid={
                !errorsOf('settings.after_processes') &&
                formData?.settings?.after_processes !== '' &&
                showValid('settings.after_processes')
              }
            />
          </div>
          <CFormFeedback
            invalid
            className={errorsOf('settings.subprocesses') ? 'd-block' : 'd-none'}
          >
            {errorsOf('settings.subprocesses')?.map((error, index) => (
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
            <Archive size={15} /> ¿Es proceso de resguardo?
          </CFormLabel>
          <div className="px-2 border rounded-3 d-flex align-items-center bg-white input-box">
            <CFormCheck
              id="field-holding"
              name="holding"
              label={
                <span className="font-montserrat">
                  Selecciona si guarda unidades fuera de la cadena del lote
                </span>
              }
              checked={!!formData?.settings?.holding}
              onChange={(e) => {
                setFormData((prev) => ({
                  ...prev,
                  settings: {
                    ...prev.settings,
                    holding: e.target.checked,
                  },
                }))
              }}
            />
          </div>
        </CCol>
        <CCol md={6} className="feedback-room">
          <CFormLabel className="d-flex gap-2 font-inter align-items-center">
            <FileCheckCorner size={15} /> ¿Pertenece a la ficha técnica?
          </CFormLabel>
          <div className="px-2 border rounded-3 d-flex align-items-center bg-white input-box">
            <CFormCheck
              id="field-in-technical-sheet"
              name="in_technical_sheet"
              label={
                <span className="font-montserrat">
                  Selecciona si el proceso pertenece a la ficha técnica
                </span>
              }
              checked={formData?.settings?.in_technical_sheet}
              onChange={(e) => {
                setFormData((prev) => ({
                  ...prev,
                  settings: {
                    ...prev.settings,
                    in_technical_sheet: e.target.checked,
                  },
                }))
              }}
              invalid={!!errorsOf('settings.in_technical_sheet')}
              valid={
                !errorsOf('settings.in_technical_sheet') &&
                formData?.settings?.in_technical_sheet !== '' &&
                showValid('settings.in_technical_sheet')
              }
            />
          </div>
          <CFormFeedback invalid>
            {errorsOf('settings.in_technical_sheet')?.map((error, index) => (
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
                  Selecciona si el proceso pertenece a la orden de producción
                </span>
              }
              checked={formData?.settings?.in_production_order}
              onChange={(e) => {
                setFormData((prev) => ({
                  ...prev,
                  settings: {
                    ...prev.settings,
                    in_production_order: e.target.checked,
                    ...(!e.target.checked && {
                      paragraph: '',
                      productivity_measurement: '',
                      subprocess_flow: '',
                      any_workstation: false,
                      reprocesses: false,
                      continuous: false,
                      transfer_worked_only: false,
                      change_schedule: false,
                    }),
                  },
                }))
              }}
              invalid={!!errorsOf('settings.in_production_order')}
              valid={
                !errorsOf('settings.in_production_order') &&
                formData?.settings?.in_production_order !== '' &&
                showValid('settings.in_production_order')
              }
            />
          </div>
          <CFormFeedback valid>
            <div className="d-flex align-items-center gap-1">
              <BadgeCheck size={13} />
              <small className="font-inter">Dato válido</small>
            </div>
          </CFormFeedback>
        </CCol>
        {formData.settings?.in_production_order && (
          <CCol xs={12} className="notif-sec-head mb-3 mt-4 pt-4 border-top">
            <span className="notif-num font-poppins">2</span>
            <span className="notif-sec-title font-poppins">
              Orden de producción y productividad
            </span>
          </CCol>
        )}
        {formData.settings?.in_production_order && formData.settings?.in_production_order && (
          <CCol md={formData.settings?.subprocesses ? 4 : 6} className="feedback-room">
            <CFormLabel
              htmlFor="field-paragraph"
              className="d-flex gap-2 font-inter align-items-center"
            >
              <ListChecks size={15} /> ¿A qué apartado pertenece?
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
                isSearchable
                isClearable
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
        )}
        {formData.settings?.in_production_order && formData.settings?.in_production_order && (
          <CCol md={formData.settings?.subprocesses ? 4 : 6} className="feedback-room">
            <CFormLabel
              htmlFor="field-productivity_measurement"
              className="d-flex gap-2 font-inter align-items-center"
            >
              <ListChecks size={15} /> ¿Cómo se mide la productividad del proceso?
              <span className="required-mark">*</span>
            </CFormLabel>
            <CInputGroup>
              <Select
                inputId="field-productivity_measurement"
                noOptionsMessage={noOptions('medidas de productividad')}
                name="productivity_measurement"
                value={
                  productivityMeasurementOptions.find(
                    (opt) =>
                      String(opt.value) === String(formData.settings?.productivity_measurement),
                  ) ?? null
                }
                onChange={(selected) => {
                  setFormData((prev) => ({
                    ...prev,
                    settings: {
                      ...prev.settings,
                      productivity_measurement: selected?.value ?? '',
                    },
                  }))
                }}
                options={productivityMeasurementOptions}
                isSearchable
                isClearable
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
        {formData.settings?.in_production_order && formData.settings?.subprocesses && (
          <CCol md={formData.settings?.subprocesses ? 4 : 6} className="feedback-room">
            <CFormLabel
              htmlFor="field-como-trabajan-sus-subprocesos"
              className="d-flex gap-2 font-inter align-items-center"
            >
              <GitBranch size={15} /> ¿Cómo trabajan sus subprocesos?
              <span className="required-mark">*</span>
            </CFormLabel>
            <CInputGroup>
              <Select
                inputId="field-como-trabajan-sus-subprocesos"
                noOptionsMessage={noOptions('opciones')}
                value={
                  subprocessFlowOptions.find(
                    (opt) => String(opt.value) === String(formData.settings?.subprocess_flow ?? ''),
                  ) ?? null
                }
                onChange={(selected) =>
                  setFormData((prev) => ({
                    ...prev,
                    settings: { ...prev.settings, subprocess_flow: selected?.value ?? '' },
                  }))
                }
                options={subprocessFlowOptions}
                isSearchable
                filterOption={customFilterOption}
                className="w-100 font-montserrat"
                placeholder="Seleccione una opción"
                menuPortalTarget={document.body}
                menuPosition="fixed"
                styles={getSelectStyles({
                  isInvalid: isInvalidSubprocessFlow,
                  isValid: isValidSubprocessFlow,
                })}
              />
              <CFormFeedback invalid className={isInvalidSubprocessFlow ? 'd-block' : 'd-none'}>
                {errorsOf('settings.subprocess_flow')?.map((error, index) => (
                  <div key={index} className="d-flex align-items-center gap-1">
                    <BadgeAlert size={13} />
                    <small className="font-inter ws-pre-line">{error}</small>
                  </div>
                ))}
              </CFormFeedback>
              <CFormFeedback valid className={isValidSubprocessFlow ? 'd-block' : 'd-none'}>
                <div className="d-flex align-items-center gap-1">
                  <BadgeCheck size={13} />
                  <small className="font-inter">Dato válido</small>
                </div>
              </CFormFeedback>
            </CInputGroup>
          </CCol>
        )}
        {formData.settings?.in_production_order && (
          <CCol md={6} className="feedback-room">
            <CFormLabel className="d-flex gap-2 font-inter align-items-center">
              <Repeat size={15} /> ¿Es un proceso continuo?
            </CFormLabel>
            <div className="px-2 border rounded-3 d-flex align-items-center bg-white input-box">
              <CFormCheck
                id="field-continuous"
                name="continuous"
                label={
                  <span className="font-montserrat">
                    Selecciona si nunca se deja de trabajar: cada referencia inicia con el turno o
                    apenas termina la anterior
                  </span>
                }
                checked={!!formData?.settings?.continuous}
                onChange={(e) => {
                  setFormData((prev) => ({
                    ...prev,
                    settings: {
                      ...prev.settings,
                      continuous: e.target.checked,
                    },
                  }))
                }}
              />
            </div>
          </CCol>
        )}
        {formData.settings?.in_production_order && (
          <CCol md={6} className="feedback-room">
            <CFormLabel className="d-flex gap-2 font-inter align-items-center">
              <ArrowRightLeft size={15} /> ¿Traslada solo lo trabajado?
            </CFormLabel>
            <div className="px-2 border rounded-3 d-flex align-items-center bg-white input-box">
              <CFormCheck
                id="field-transfer-worked-only"
                name="transfer_worked_only"
                label={
                  <span className="font-montserrat">
                    Selecciona si solo se puede trasladar al siguiente proceso lo registrado en
                    Productividad
                  </span>
                }
                checked={!!formData?.settings?.transfer_worked_only}
                onChange={(e) => {
                  setFormData((prev) => ({
                    ...prev,
                    settings: {
                      ...prev.settings,
                      transfer_worked_only: e.target.checked,
                    },
                  }))
                }}
              />
            </div>
          </CCol>
        )}
        {formData.settings?.in_production_order && (
          <CCol md={6} className="feedback-room">
            <CFormLabel className="d-flex gap-2 font-inter align-items-center">
              <ListRestart size={15} /> ¿El puesto puede cambiar lo programado?
            </CFormLabel>
            <div className="px-2 border rounded-3 d-flex align-items-center bg-white input-box">
              <CFormCheck
                id="field-change-schedule"
                name="change_schedule"
                label={
                  <span className="font-montserrat">
                    Selecciona si el puesto puede trabajar una referencia distinta de la que
                    programó el líder
                  </span>
                }
                checked={!!formData?.settings?.change_schedule}
                onChange={(e) => {
                  setFormData((prev) => ({
                    ...prev,
                    settings: {
                      ...prev.settings,
                      change_schedule: e.target.checked,
                    },
                  }))
                }}
              />
            </div>
          </CCol>
        )}
        {formData.settings?.in_production_order && (
          <CCol md={6} className="feedback-room">
            <CFormLabel className="d-flex gap-2 font-inter align-items-center">
              <Shuffle size={15} /> ¿Cualquier puesto trabaja la referencia?
            </CFormLabel>
            <div className="px-2 border rounded-3 d-flex align-items-center bg-white input-box">
              <CFormCheck
                id="field-any-workstation"
                name="any_workstation"
                label={
                  <span className="font-montserrat">
                    Selecciona si cualquier puesto del proceso puede trabajar la referencia sin
                    marcarlo en la ficha técnica (los puestos se reparten el lote, como los módulos)
                  </span>
                }
                checked={!!formData?.settings?.any_workstation}
                onChange={(e) => {
                  setFormData((prev) => ({
                    ...prev,
                    settings: {
                      ...prev.settings,
                      any_workstation: e.target.checked,
                    },
                  }))
                }}
              />
            </div>
          </CCol>
        )}
        {formData.settings?.in_production_order && (
          <CCol md={6} className="feedback-room">
            <CFormLabel className="d-flex gap-2 font-inter align-items-center">
              <Undo2 size={15} /> ¿Permite reprocesos?
            </CFormLabel>
            <div className="px-2 border rounded-3 d-flex align-items-center bg-white input-box">
              <CFormCheck
                id="field-reprocesses"
                name="reprocesses"
                label={
                  <span className="font-montserrat">
                    Selecciona si en «Ver registros» se pueden devolver unidades a sus subprocesos y
                    operaciones para volver a hacerlas
                  </span>
                }
                checked={!!formData?.settings?.reprocesses}
                onChange={(e) => {
                  setFormData((prev) => ({
                    ...prev,
                    settings: {
                      ...prev.settings,
                      reprocesses: e.target.checked,
                    },
                  }))
                }}
              />
            </div>
          </CCol>
        )}
        <div className="d-flex justify-content-between align-items-center gap-2 mt-4 mt-md-5">
          <CButton
            className="d-flex align-items-center gap-2 font-poppins  btn-primary-revolve me-2"
            onClick={() =>
              confirmLeave(hasChanges, () =>
                onChangeView({ name: 'list', title: 'Listar Procesos' }),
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
