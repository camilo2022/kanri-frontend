import React, { useCallback, useState, useRef, useEffect } from 'react'
import { CFormInput, CFormTextarea, CPopover } from '@coreui/react'
import AppTooltip from '@/components/AppTooltip'
import { inheritStatus } from '@/utils/technicalSheetStatus'
import Select from 'react-select'
import {
  tableSelectStylesCorrect,
  optionsProcess,
  optionsStatus,
  getProcessClass,
  getStatusClass,
} from '@/components/StyleManagementCollection'
import { Trash2, RefreshCw, BadgeAlert } from 'lucide-react'
import Swal from 'sweetalert2'
import { Toast } from '@/components/Toast'
import { useDispatch, useSelector } from 'react-redux'
import PreviewPopover from './PreviewPopover'
import { replaceSheet, removeSheet } from '@/utils/collectionData'
import noOptions from '@/utils/noOptions'

const selectStylesWithPortal = {
  ...tableSelectStylesCorrect,
  menuPortal: (base) => ({
    ...base,
    zIndex: 9999,
  }),
}

const typologySelectStyles = {
  ...selectStylesWithPortal,
  indicatorsContainer: (base) => ({
    ...base,
    height: '32px',
  }),
  dropdownIndicator: () => ({
    display: 'none',
  }),
  clearIndicator: (base) => ({
    ...base,
    padding: '0 6px',
    cursor: 'pointer',
    color: 'var(--kanri-gray-500)',
  }),
}

const statusSelectStyles = {
  ...selectStylesWithPortal,
  menu: (base, state) => ({
    ...selectStylesWithPortal.menu(base, state),
    width: 'max-content',
    minWidth: '100%',
  }),
  menuList: (base, state) => ({
    ...selectStylesWithPortal.menuList(base, state),
    maxHeight: 'none',
    overflow: 'visible',
  }),
  option: (base, state) => ({
    ...selectStylesWithPortal.option(base, state),
    whiteSpace: 'nowrap',
  }),
}

const ManagementCollectionTechnicalSheetRow = ({
  sheetId,
  sheet,
  trademarkId,
  categoryId,
  subcategoryId,
  setData,
  garmentTypes,
  washTones,
  bootTypes,
  supplyTypes,
  processes,
  supplies,
  onOpenModal,
  modified,
  setModified,
  validated,
  errors,
  typologies,
}) => {
  const dispath = useDispatch()
  const [editingField, setEditingField] = useState(null)
  const [observationDraft, setObservationDraft] = useState(null)
  const observationEditingRef = useRef(false)
  const [referenceDraft, setReferenceDraft] = useState(null)
  const referenceEditingRef = useRef(false)
  const [openPopover, setOpenPopover] = useState({})
  const sheetModified = useSelector((state) => state.technicalSheetsModified[sheetId])
  const errorIconRef = useRef(null)
  const errorPopoverRef = useRef(null)

  const inputRefs = useRef({})

  useEffect(() => {
    if (!editingField) return

    const ref = inputRefs.current[editingField]

    if (ref) {
      ref.focus()

      if (typeof ref.openMenu === 'function') {
        ref.openMenu('first')
      }
    }
  }, [editingField])

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (!editingField) return

      const currentRef = inputRefs.current[editingField]

      if (currentRef && currentRef.contains?.(event.target)) {
        return
      }

      const activeElement = document.querySelector(`[data-editing-field="${editingField}"]`)

      if (activeElement?.contains(event.target)) {
        return
      }

      setEditingField(null)
    }

    document.addEventListener('mousedown', handleClickOutside)

    return () => {
      document.removeEventListener('mousedown', handleClickOutside)
    }
  }, [editingField])

  useEffect(() => {
    const handleClickOutside = (event) => {
      const clickedIcon = errorIconRef.current?.contains(event.target)
      const clickedPopover = errorPopoverRef.current?.contains(event.target)

      if (!clickedIcon && !clickedPopover) {
        setOpenPopover(null)
      }
    }

    document.addEventListener('mousedown', handleClickOutside)

    return () => {
      document.removeEventListener('mousedown', handleClickOutside)
    }
  }, [])

  useEffect(() => {}, [sheet.technical_sheet_details])

  const saveSheet = useCallback(
    (next) => {
      setData((prev) => replaceSheet(prev, trademarkId, categoryId, subcategoryId, sheetId, next))
      dispath({
        type: 'ADD_TECHNICAL_SHEET',
        payload: {
          id: sheetId,
          technicalSheet: next,
        },
      })
    },
    [trademarkId, categoryId, subcategoryId, sheetId, setData, dispath],
  )

  const updateSheetField = useCallback(
    (field, value, item = '', aux = '') => {
      const next = structuredClone(sheet)
      let changed = true

      if (item !== '') {
        next[item][field] = value
      } else {
        if (field === 'status') {
          const isNewSheet = String(sheetId).startsWith('temp-')

          if (!isNewSheet && sheet.status !== 'Pendiente' && value === 'Pendiente') {
            changed = false
          } else if (value !== 'Pendiente') {
            if (!next.code && next.product?.code) {
              next.code = next.product.code
              next.product.code = ''
            }
          } else {
            if (next.code) {
              next.product.code = next.code
              next.code = ''
            }
          }
        }

        if (changed) {
          next[field] = value
        }
      }

      if (changed) {
        saveSheet(next)
      }

      if (String(sheetId).startsWith('temp') && value === '') {
        setModified((prev) => {
          const updated = { ...prev }
          const key = aux !== '' ? aux : item !== '' ? item : field

          if (updated[sheetId]) {
            delete updated[sheetId][key]
            if (Object.keys(updated[sheetId]).length === 0) {
              delete updated[sheetId]
            }
          }

          return updated
        })
      } else {
        setModified((prev) => ({
          ...prev,
          [sheetId]: {
            ...prev[sheetId],
            ...(aux !== '' ? { [aux]: true } : item !== '' ? { [item]: true } : { [field]: true }),
          },
        }))
      }
    },
    [sheet, sheetId, saveSheet, setModified],
  )

  useEffect(() => {
    const editing = editingField === `observation-${sheetId}`

    if (
      observationEditingRef.current &&
      !editing &&
      observationDraft !== null &&
      observationDraft !== (sheet?.observation || '')
    ) {
      updateSheetField('observation', observationDraft)
    }

    observationEditingRef.current = editing
  }, [editingField, observationDraft, sheet?.observation, sheetId, updateSheetField])

  useEffect(() => {
    const editing = editingField === 'product'

    if (
      referenceEditingRef.current &&
      !editing &&
      referenceDraft !== null &&
      referenceDraft !== (sheet?.product?.code || '')
    ) {
      updateSheetField('code', referenceDraft, 'product')
    }

    referenceEditingRef.current = editing
  }, [editingField, referenceDraft, sheet?.product?.code, updateSheetField])

  const updatePreviousProcessStatuses = (process, status, technicalSheetDetails) => {
    technicalSheetDetails[process.id] ??= {
      model_id: process.id,
      model_type: 'App\\Models\\Process',
      status: '',
      settings: process.settings?.schema || null,
    }

    technicalSheetDetails[process.id].status = status

    process.before_processes?.forEach((previousProcess) => {
      updatePreviousProcessStatuses(previousProcess, status, technicalSheetDetails)
    })
  }

  const updateProcessStatus = useCallback(
    (process, value) => {
      const next = structuredClone(sheet)
      next.technical_sheet_details ??= {}
      const details = next.technical_sheet_details

      const statusLevel = {
        Pendiente: 0,
        'En revision': 1,
        Aprobado: 2,
      }

      const updatePreviousProcesses = (currentProcess, isMainProcess = false) => {
        details[currentProcess.id] ??= {
          model_id: currentProcess.id,
          model_type: 'App\\Models\\Process',
          status: '',
          settings: currentProcess.settings?.schema || null,
        }

        const currentStatus = details[currentProcess.id].status

        if (isMainProcess) {
          Object.assign(details, inheritStatus(details, currentProcess.id, value, processes))
        } else {
          if (!currentStatus || statusLevel[value] > statusLevel[currentStatus]) {
            Object.assign(details, inheritStatus(details, currentProcess.id, value, processes))
          }
        }

        currentProcess.before_processes?.forEach((previousProcess) => {
          const detailPrevious = processes.find((item) => item.id === previousProcess.id)

          if (detailPrevious) {
            updatePreviousProcesses(detailPrevious)
          }
        })
      }

      updatePreviousProcesses(process, true)

      const statuses = Object.values(details)
        .map((detail) => detail?.status)
        .filter(Boolean)

      let technicalSheetStatus = 'Pendiente'

      if (statuses.some((status) => status === 'En revision')) {
        technicalSheetStatus = 'En revision'
      } else if (statuses.length > 0 && statuses.every((status) => status === 'Aprobado')) {
        technicalSheetStatus = 'Aprobado'
      } else if (statuses.length > 0 && statuses.every((status) => status === 'Pendiente')) {
        technicalSheetStatus = 'Pendiente'
      } else {
        technicalSheetStatus = 'En revision'
      }

      if (technicalSheetStatus !== 'Pendiente') {
        next.status = technicalSheetStatus
      }

      saveSheet(next)

      setModified((prev) => ({
        ...prev,
        [sheetId]: {
          ...prev[sheetId],
          technical_sheet_details: true,
        },
      }))
    },
    [sheet, sheetId, processes, saveSheet, setModified],
  )

  const updateProcessTypology = useCallback(
    (process, value) => {
      const selectedTypologyData = typologies.find((item) => item.value === value)

      const next = structuredClone(sheet)
      next.technical_sheet_details ??= {}
      const details = next.technical_sheet_details

      details[process.id] ??= {
        model_id: process.id,
        model_type: 'App\\Models\\Process',
        status: '',
        settings: process.settings?.schema || null,
        typology: [],
      }

      details[process.id].typology = selectedTypologyData
        ? [
            {
              id: selectedTypologyData.value,
              name: selectedTypologyData.label,
            },
          ]
        : []

      saveSheet(next)

      setModified((prev) => ({
        ...prev,
        [sheetId]: {
          ...prev[sheetId],
          [`process-${process.id}-typology`]: true,
        },
      }))
    },
    [sheet, sheetId, typologies, saveSheet, setModified],
  )

  const getCellClass = useCallback(
    (field, widthClass = 'cell-width-160') => {
      let classes = `table-cell ${widthClass}`

      const hasError = !!Object.keys(errors?.errors || {}).some((aux) => aux.startsWith(field))
      const isProcessed = !!validated

      if (hasError && isProcessed && sheetModified) {
        classes += ' table-cell-error'
      }

      if (modified) {
        classes += ' table-cell-row-modified'
        if (modified[field]) {
          classes += ' table-cell-modified'
        }
      }

      return classes
    },
    [modified, errors, validated],
  )

  const getErrorProcess = useCallback(
    (field) => {
      let classes = ''

      const hasError = !!Object.keys(errors?.errors || {}).some((aux) => aux.startsWith(field))
      const isProcessed = !!validated

      if (hasError && isProcessed && sheetModified) {
        classes += ' table-cell-error'
      }

      return classes
    },
    [errors, validated],
  )

  const getErrorIndex = useCallback(
    (field) => {
      let classes = ''

      const hasError = !!Object.keys(errors?.errors || {})
      const isProcessed = !!validated

      if (hasError && isProcessed && sheetModified) {
        classes += ' table-cell-error'
      }

      return classes
    },
    [errors, validated],
  )

  const handleDeleteRow = async () => {
    const result = await Swal.fire({
      title: 'Eliminar Ficha Técnica',
      html: `<div style="font-size:14px">
               Vas a eliminar ${sheet?.product?.code ? `la ficha técnica de la referencia <strong>${sheet.product.code}</strong>` : 'la ficha técnica nueva (sin referencia)'} de esta colección, con la información que ingresaste en ella.<br/>
               <strong>¿Deseas eliminar la ficha técnica?</strong>
             </div>`,
      icon: 'warning',
      showCancelButton: true,
      confirmButtonColor: '#3085d6',
      cancelButtonColor: '#d33',
      confirmButtonText: 'Sí, eliminar',
      cancelButtonText: 'Cancelar',
    })

    if (!result.isConfirmed) {
      Toast.fire({
        icon: 'info',
        title: 'Acción cancelada',
      })
      return false
    }

    setData((prev) => removeSheet(prev, trademarkId, categoryId, subcategoryId, sheetId))

    dispath({
      type: 'REMOVE_TECHNICAL_SHEETS',
      payload: {
        id: sheetId,
      },
    })

    Toast.fire({
      icon: 'success',
      title: 'Ficha técnica eliminada correctamente',
    })
  }

  const getFieldErrors = (field) => {
    if (!errors?.errors) return []

    return Object.entries(errors.errors)
      .filter(([key]) => key.startsWith(field))
      .map(([, value]) => value)
  }

  const rowHasErrors =
    Object.keys(errors?.errors || {}).length > 0 && !!validated && !!sheetModified
  const isLocked = sheet?.status === 'Aprobado' || sheet?.status === 'Cancelado'
  const isReferenceLocked =
    sheet?.status === 'Cancelado' ||
    (['Aprobado', 'En revision'].includes(sheet?.status) && !modified?.status)
  const isProcessLocked = isLocked || sheet?.status === 'Pendiente'

  return (
    <>
      <tr key={`${sheetId}-1`} className={rowHasErrors ? 'sheet-row-error-top' : undefined}>
        <td
          rowSpan={2}
          className={`style-table-td sticky-actions cell-width-100 ${getErrorIndex('index')}`}
        >
          <div className="overlay-loading">
            <AppTooltip content="Reasignar" placement="top">
              <button
                onClick={() => {
                  onOpenModal(sheet)
                }}
                className="td-button-refresh"
                hidden={isLocked}
              >
                <RefreshCw size={16} />
              </button>
            </AppTooltip>
            <AppTooltip content="Eliminar" placement="top">
              <button
                onClick={handleDeleteRow}
                className="td-button-delete"
                hidden={!String(sheetId).startsWith('temp')}
              >
                <Trash2 size={16} />
              </button>
            </AppTooltip>
          </div>
        </td>
        <td rowSpan={2} className={getCellClass('code')}>
          <div className="d-flex align-items-center gap-2">
            <div
              className={`table-input border-0 shadow-none px-2 py-2 font-inter ${isReferenceLocked ? 'cursor-locked' : 'cursor-pointer'} me-auto w-100 h-100`}
              onClick={() => {
                if (isReferenceLocked) return
                setEditingField('code')
              }}
            >
              {sheet?.code || '-'}
            </div>
            {getFieldErrors('code').length > 0 && (
              <div style={{ position: 'relative' }}>
                <span
                  className="cursor-pointer"
                  style={{ color: '#ef4444' }}
                  onClick={() => setOpenPopover(openPopover === 'code' ? null : 'code')}
                >
                  <BadgeAlert size={16} />
                </span>
                <CPopover
                  visible={openPopover === 'code'}
                  placement="top"
                  onHide={() => setOpenPopover(null)}
                  title={
                    <div
                      className="d-flex align-items-center gap-2 font-montserrat fw-bold fs-sm"
                      style={{ color: 'var(--kanri-danger-dark)', padding: '2px 0' }}
                    >
                      <BadgeAlert size={15} className="text-danger" />
                      <span>Errores de validación</span>
                    </div>
                  }
                  content={
                    <div
                      className="font-inter custom-popover-error fs-sm"
                      style={{ maxWidth: '260px' }}
                    >
                      {getFieldErrors('code').map((err, i) => (
                        <div key={i} className="d-flex align-items-start gap-2 p-1 rounded-2">
                          <span className="ws-pre-line">{err}</span>
                        </div>
                      ))}
                    </div>
                  }
                >
                  <span className="position-absolute" style={{ transform: 'translateY(-10px)' }} />
                </CPopover>
              </div>
            )}
          </div>
        </td>
        <td rowSpan={2} className={getCellClass('product')}>
          <div className="d-flex align-items-center gap-2">
            {editingField === 'product' ? (
              <CFormInput
                ref={(el) => (inputRefs.current.product = el)}
                disabled={isReferenceLocked}
                type="text"
                value={referenceDraft ?? ''}
                placeholder="Ingresar..."
                onChange={(e) => setReferenceDraft(e.target.value.toUpperCase())}
                onBlur={() => setEditingField(null)}
                className="table-input border-0 shadow-none px-2 py-1 font-inter"
              />
            ) : (
              <div
                className={`table-input border-0 shadow-none px-2 py-2 font-inter ${isReferenceLocked ? 'cursor-locked' : 'cursor-pointer'} me-auto w-100`}
                onClick={() => {
                  if (isReferenceLocked) return
                  setReferenceDraft(sheet?.product?.code || '')
                  setEditingField('product')
                }}
              >
                {sheet?.product?.code && sheet.product.code !== ''
                  ? sheet.product.code
                  : 'Ingresar...'}
              </div>
            )}
            {getFieldErrors('product').length > 0 && (
              <div style={{ position: 'relative' }}>
                <span
                  className="cursor-pointer"
                  style={{ color: '#ef4444' }}
                  onClick={() => setOpenPopover(openPopover === 'product' ? null : 'product')}
                >
                  <BadgeAlert size={16} />
                </span>
                <CPopover
                  visible={openPopover === 'product'}
                  placement="top"
                  onHide={() => setOpenPopover(null)}
                  title={
                    <div
                      className="d-flex align-items-center gap-2 font-montserrat fw-bold fs-sm"
                      style={{ color: 'var(--kanri-danger-dark)', padding: '2px 0' }}
                    >
                      <BadgeAlert size={15} className="text-danger" />
                      <span>Errores de validación</span>
                    </div>
                  }
                  content={
                    <div
                      className="font-inter custom-popover-error fs-sm"
                      style={{ maxWidth: '260px' }}
                    >
                      {getFieldErrors('product').map((err, i) => (
                        <div key={i} className="d-flex align-items-start gap-2 p-1 rounded-2">
                          <span className="ws-pre-line">{err}</span>
                        </div>
                      ))}
                    </div>
                  }
                >
                  <span className="position-absolute" style={{ transform: 'translateY(-10px)' }} />
                </CPopover>
              </div>
            )}
          </div>
        </td>
        <td rowSpan={2} className={getCellClass('garment_type_id', 'cell-width-200')}>
          <div className="d-flex align-items-center gap-2 w-100">
            <div className="flex-grow-1">
              {editingField === 'garment_type' ? (
                <Select
                  noOptionsMessage={noOptions('tipos de prenda')}
                  ref={(el) => (inputRefs.current.garment_type = el)}
                  isDisabled={isLocked}
                  options={Object.values(garmentTypes)}
                  value={garmentTypes[sheet?.garment_type_id] || null}
                  onChange={(selected) => {
                    updateSheetField('garment_type_id', selected.value)
                    setEditingField(null)
                  }}
                  onBlur={() => setEditingField(null)}
                  isSearchable
                  menuPortalTarget={document.body}
                  menuPosition="fixed"
                  styles={selectStylesWithPortal}
                />
              ) : (
                <div
                  className={`table-input border-0 shadow-none px-2 py-2 font-inter ${isLocked ? 'cursor-locked' : 'cursor-pointer'} w-100`}
                  onClick={() => {
                    if (isLocked) return
                    setEditingField('garment_type')
                  }}
                >
                  {garmentTypes?.[sheet?.garment_type_id]?.label ??
                    (sheet?.garment_type && sheet.garment_type.id === sheet?.garment_type_id
                      ? `${sheet.garment_type?.settings?.code ?? 'N/A'} - ${sheet.garment_type?.name ?? 'N/A'}`
                      : 'Seleccionar...')}
                </div>
              )}
            </div>
            {getFieldErrors('garment_type_id').length > 0 && (
              <div style={{ position: 'relative' }}>
                <span
                  className="cursor-pointer"
                  style={{ color: '#ef4444' }}
                  onClick={() =>
                    setOpenPopover(openPopover === 'garment_type_id' ? null : 'garment_type_id')
                  }
                >
                  <BadgeAlert size={16} />
                </span>
                <CPopover
                  visible={openPopover === 'garment_type_id'}
                  placement="top"
                  onHide={() => setOpenPopover(null)}
                  title={
                    <div
                      className="d-flex align-items-center gap-2 font-montserrat fw-bold fs-sm"
                      style={{ color: 'var(--kanri-danger-dark)', padding: '2px 0' }}
                    >
                      <BadgeAlert size={15} className="text-danger" />
                      <span>Errores de validación</span>
                    </div>
                  }
                  content={
                    <div
                      className="font-inter custom-popover-error fs-sm"
                      style={{ maxWidth: '260px' }}
                    >
                      {getFieldErrors('garment_type_id').map((err, i) => (
                        <div key={i} className="d-flex align-items-start gap-2 p-1 rounded-2">
                          <span className="ws-pre-line">{err}</span>
                        </div>
                      ))}
                    </div>
                  }
                >
                  <span className="position-absolute" style={{ transform: 'translateY(-10px)' }} />
                </CPopover>
              </div>
            )}
          </div>
        </td>
        <td rowSpan={2} className={getCellClass('wash_tone_id', 'cell-width-230')}>
          <div className="d-flex align-items-center gap-2 w-100">
            <div className="flex-grow-1">
              {editingField === 'wash_tone' ? (
                <Select
                  noOptionsMessage={noOptions('tonos de lavado')}
                  ref={(el) => (inputRefs.current.wash_tone = el)}
                  isDisabled={isLocked}
                  options={Object.values(washTones)}
                  value={washTones[sheet?.wash_tone_id] || null}
                  onChange={(selected) => {
                    updateSheetField('wash_tone_id', selected.value)
                    setEditingField(null)
                  }}
                  onBlur={() => setEditingField(null)}
                  isSearchable
                  menuPortalTarget={document.body}
                  menuPosition="fixed"
                  styles={selectStylesWithPortal}
                />
              ) : (
                <div
                  className={`table-input border-0 shadow-none px-2 py-2 font-inter ${isLocked ? 'cursor-locked' : 'cursor-pointer'} w-100`}
                  onClick={() => {
                    if (isLocked) return
                    setEditingField('wash_tone')
                  }}
                >
                  {washTones?.[sheet?.wash_tone_id]?.label ??
                    (sheet?.wash_tone && sheet.wash_tone.id === sheet?.wash_tone_id
                      ? `${sheet.wash_tone?.settings?.code ?? 'N/A'} - ${sheet.wash_tone?.name ?? 'N/A'}`
                      : 'Seleccionar...')}
                </div>
              )}
            </div>
            {getFieldErrors('wash_tone_id').length > 0 && (
              <div style={{ position: 'relative' }}>
                <span
                  className="cursor-pointer"
                  style={{ color: '#ef4444' }}
                  onClick={() =>
                    setOpenPopover(openPopover === 'wash_tone_id' ? null : 'wash_tone_id')
                  }
                >
                  <BadgeAlert size={16} />
                </span>
                <CPopover
                  visible={openPopover === 'wash_tone_id'}
                  placement="top"
                  onHide={() => setOpenPopover(null)}
                  title={
                    <div
                      className="d-flex align-items-center gap-2 font-montserrat fw-bold fs-sm"
                      style={{ color: 'var(--kanri-danger-dark)', padding: '2px 0' }}
                    >
                      <BadgeAlert size={15} className="text-danger" />
                      <span>Errores de validación</span>
                    </div>
                  }
                  content={
                    <div
                      className="font-inter custom-popover-error fs-sm"
                      style={{ maxWidth: '260px' }}
                    >
                      {getFieldErrors('wash_tone_id').map((err, i) => (
                        <div key={i} className="d-flex align-items-start gap-2 p-1 rounded-2">
                          <span className="ws-pre-line">{err}</span>
                        </div>
                      ))}
                    </div>
                  }
                >
                  <span className="position-absolute" style={{ transform: 'translateY(-10px)' }} />
                </CPopover>
              </div>
            )}
          </div>
        </td>
        <td rowSpan={2} className={getCellClass('boot_type_id', 'cell-width-230')}>
          <div className="d-flex align-items-center gap-2 w-100">
            <div className="flex-grow-1">
              {editingField === 'boot_type' ? (
                <Select
                  noOptionsMessage={noOptions('tipos de bota')}
                  ref={(el) => (inputRefs.current.boot_type = el)}
                  isDisabled={isLocked}
                  options={Object.values(bootTypes)}
                  value={bootTypes[sheet?.boot_type_id] || null}
                  onChange={(selected) => {
                    updateSheetField('boot_type_id', selected.value)
                    setEditingField(null)
                  }}
                  onBlur={() => setEditingField(null)}
                  isSearchable
                  menuPortalTarget={document.body}
                  menuPosition="fixed"
                  styles={selectStylesWithPortal}
                />
              ) : (
                <div
                  className={`table-input border-0 shadow-none px-2 py-2 font-inter ${isLocked ? 'cursor-locked' : 'cursor-pointer'} w-100`}
                  onClick={() => {
                    if (isLocked) return
                    setEditingField('boot_type')
                  }}
                >
                  {bootTypes?.[sheet?.boot_type_id]?.label ??
                    (sheet?.boot_type && sheet.boot_type.id === sheet?.boot_type_id
                      ? `${sheet.boot_type?.settings?.code ?? 'N/A'} - ${sheet.boot_type?.name ?? 'N/A'}`
                      : 'Seleccionar...')}
                </div>
              )}
            </div>
            {getFieldErrors('boot_type_id').length > 0 && (
              <div style={{ position: 'relative' }}>
                <span
                  className="cursor-pointer"
                  style={{ color: '#ef4444' }}
                  onClick={() =>
                    setOpenPopover(openPopover === 'boot_type_id' ? null : 'boot_type_id')
                  }
                >
                  <BadgeAlert size={16} />
                </span>
                <CPopover
                  visible={openPopover === 'boot_type_id'}
                  placement="top"
                  onHide={() => setOpenPopover(null)}
                  title={
                    <div
                      className="d-flex align-items-center gap-2 font-montserrat fw-bold fs-sm"
                      style={{ color: 'var(--kanri-danger-dark)', padding: '2px 0' }}
                    >
                      <BadgeAlert size={15} className="text-danger" />
                      <span>Errores de validación</span>
                    </div>
                  }
                  content={
                    <div
                      className="font-inter custom-popover-error fs-sm"
                      style={{ maxWidth: '260px' }}
                    >
                      {getFieldErrors('boot_type_id').map((err, i) => (
                        <div key={i} className="d-flex align-items-start gap-2 p-1 rounded-2">
                          <span className="ws-pre-line">{err}</span>
                        </div>
                      ))}
                    </div>
                  }
                >
                  <span className="position-absolute" style={{ transform: 'translateY(-10px)' }} />
                </CPopover>
              </div>
            )}
          </div>
        </td>
        <td rowSpan={2} className={getCellClass('observation', 'cell-width-observation')}>
          <div className="d-flex align-items-center gap-2">
            {editingField === `observation-${sheetId}` ? (
              <CFormTextarea
                ref={(el) => (inputRefs.current[`observation-${sheetId}`] = el)}
                disabled={isLocked}
                rows={3}
                value={observationDraft ?? ''}
                placeholder="Ingresar..."
                onChange={(e) => setObservationDraft(e.target.value.toUpperCase())}
                onBlur={() => setEditingField(null)}
                className="table-input border-0 shadow-none px-2 py-1 font-inter w-100"
                style={{ resize: 'none' }}
              />
            ) : (
              <div
                className={`table-input border-0 shadow-none px-2 py-2 font-inter ${isLocked ? 'cursor-locked' : 'cursor-pointer'} w-100 me-auto table-cell-clamp-3`}
                data-editing-field={`observation-${sheetId}`}
                onClick={() => {
                  if (isLocked) return
                  setObservationDraft(sheet?.observation || '')
                  setEditingField(`observation-${sheetId}`)
                }}
              >
                {sheet?.observation || '-'}
              </div>
            )}
            {getFieldErrors('observation').length > 0 && (
              <div style={{ position: 'relative' }}>
                <span
                  className="cursor-pointer"
                  style={{ color: '#ef4444' }}
                  onClick={() =>
                    setOpenPopover(openPopover === 'observation' ? null : 'observation')
                  }
                >
                  <BadgeAlert size={16} />
                </span>
                <CPopover
                  visible={openPopover === 'observation'}
                  placement="top"
                  onHide={() => setOpenPopover(null)}
                  title={
                    <div
                      className="d-flex align-items-center gap-2 font-montserrat fw-bold fs-sm"
                      style={{ color: 'var(--kanri-danger-dark)', padding: '2px 0' }}
                    >
                      <BadgeAlert size={15} className="text-danger" />
                      <span>Errores de validación</span>
                    </div>
                  }
                  content={
                    <div
                      className="font-inter custom-popover-error fs-sm"
                      style={{ maxWidth: '260px' }}
                    >
                      {getFieldErrors('observation').map((err, i) => (
                        <div key={i} className="d-flex align-items-start gap-2 p-1 rounded-2">
                          <span className="ws-pre-line">{err}</span>
                        </div>
                      ))}
                    </div>
                  }
                >
                  <span className="position-absolute" style={{ transform: 'translateY(-10px)' }} />
                </CPopover>
              </div>
            )}
          </div>
        </td>
        <td rowSpan={2} className={`${getCellClass('photo_d')}`}>
          <div className="d-flex align-items-center justify-content-center gap-2">
            <PreviewPopover
              image={sheet['photo_d']}
              original={sheet['photo_d_original']}
              field={'photo_d'}
              updateSheetField={updateSheetField}
              isLocked={isLocked}
            />
            {getFieldErrors('photo_d').length > 0 && (
              <div style={{ position: 'relative' }}>
                <span
                  className="cursor-pointer"
                  ref={errorIconRef}
                  style={{ color: '#ef4444' }}
                  onClick={() => setOpenPopover(openPopover === 'photo_d' ? null : 'photo_d')}
                >
                  <BadgeAlert size={16} />
                </span>
                <CPopover
                  visible={openPopover === 'photo_d'}
                  placement="top"
                  onHide={() => setOpenPopover(null)}
                  title={
                    <div
                      className="d-flex align-items-center gap-2 font-montserrat fw-bold fs-sm"
                      style={{ color: 'var(--kanri-danger-dark)', padding: '2px 0' }}
                    >
                      <BadgeAlert size={15} className="text-danger" />
                      <span>Errores de validación</span>
                    </div>
                  }
                  content={
                    <div
                      ref={errorPopoverRef}
                      className="font-inter custom-popover-error fs-sm"
                      style={{ maxWidth: '260px' }}
                    >
                      {getFieldErrors('photo_d').map((err, i) => (
                        <div key={i} className="d-flex align-items-start gap-2 p-1 rounded-2">
                          <span className="ws-pre-line">{err}</span>
                        </div>
                      ))}
                    </div>
                  }
                >
                  <span className="position-absolute" style={{ transform: 'translateY(-10px)' }} />
                </CPopover>
              </div>
            )}
          </div>
        </td>
        <td rowSpan={2} className={`${getCellClass('photo_t')}`}>
          <div className="d-flex align-items-center justify-content-center gap-2">
            <PreviewPopover
              image={sheet['photo_t']}
              original={sheet['photo_t_original']}
              field={'photo_t'}
              updateSheetField={updateSheetField}
              isLocked={isLocked}
            />
            {getFieldErrors('photo_t').length > 0 && (
              <div style={{ position: 'relative' }}>
                <span
                  className="cursor-pointer"
                  style={{ color: '#ef4444' }}
                  onClick={() => setOpenPopover(openPopover === 'photo_t' ? null : 'photo_t')}
                >
                  <BadgeAlert size={16} />
                </span>
                <CPopover
                  visible={openPopover === 'photo_t'}
                  placement="top"
                  onHide={() => setOpenPopover(null)}
                  title={
                    <div
                      className="d-flex align-items-center gap-2 font-montserrat fw-bold fs-sm"
                      style={{ color: 'var(--kanri-danger-dark)', padding: '2px 0' }}
                    >
                      <BadgeAlert size={15} className="text-danger" />
                      <span>Errores de validación</span>
                    </div>
                  }
                  content={
                    <div
                      className="font-inter custom-popover-error fs-sm"
                      style={{ maxWidth: '260px' }}
                    >
                      {getFieldErrors('photo_t').map((err, i) => (
                        <div key={i} className="d-flex align-items-start gap-2 p-1 rounded-2">
                          <span className="ws-pre-line">{err}</span>
                        </div>
                      ))}
                    </div>
                  }
                >
                  <span className="position-absolute" style={{ transform: 'translateY(-10px)' }} />
                </CPopover>
              </div>
            )}
          </div>
        </td>
        {supplyTypes.length === 0 ? (
          <td rowSpan={2} className="table-cell">
            <div
              className="d-flex flex-column align-items-center justify-content-center gap-1 py-1"
              style={{
                color: 'var(--kanri-gray-500)',
              }}
            >
              <BadgeAlert size={20} />
              <span className="fs-xs" style={{ textAlign: 'center', lineHeight: '1' }}>
                No hay tipos de insumo registrados.
              </span>
            </div>
          </td>
        ) : (
          supplyTypes.map((supplyType) => {
            return (
              <td
                rowSpan={2}
                key={supplyType.id}
                className={getCellClass(`supply.${supplyType.id}`)}
              >
                <div className="d-flex align-items-center gap-2 w-100">
                  <div className="flex-grow-1">
                    {editingField === `supply.${supplyType.id}` ? (
                      <Select
                        noOptionsMessage={noOptions('insumos')}
                        ref={(el) => (inputRefs.current[`supply.${supplyType.id}`] = el)}
                        isDisabled={isLocked}
                        options={supplies[supplyType.id] || []}
                        value={
                          supplies[supplyType.id]?.find(
                            (opt) => opt.value === sheet?.supplies?.[supplyType.id]?.id,
                          ) || null
                        }
                        onChange={(selected) => {
                          updateSheetField(
                            supplyType.id,
                            selected.data,
                            'supplies',
                            `supply.${supplyType.id}`,
                          )
                          setEditingField(null)
                        }}
                        onBlur={() => setEditingField(null)}
                        isSearchable
                        menuPortalTarget={document.body}
                        menuPosition="fixed"
                        styles={selectStylesWithPortal}
                      />
                    ) : (
                      <div
                        className={`table-input border-0 shadow-none px-2 py-2 font-inter ${isLocked ? 'cursor-locked' : 'cursor-pointer'} w-100`}
                        onClick={() => {
                          if (isLocked) return
                          setEditingField(`supply.${supplyType.id}`)
                        }}
                      >
                        {supplies[supplyType.id]?.find(
                          (opt) => opt.value === sheet?.supplies?.[supplyType.id],
                        )?.label ||
                          (sheet?.supplies?.[supplyType.id]
                            ? `${sheet.supplies[supplyType.id]?.name ?? 'N/A'} - ${
                                sheet.supplies[supplyType.id]?.description ?? 'N/A'
                              }`
                            : 'Seleccionar...')}
                      </div>
                    )}
                  </div>
                  {getFieldErrors(`supply.${supplyType.id}`).length > 0 && (
                    <div style={{ position: 'relative' }}>
                      <span
                        className="cursor-pointer"
                        style={{ color: '#ef4444' }}
                        onClick={() =>
                          setOpenPopover(
                            openPopover === `supply.${supplyType.id}`
                              ? null
                              : `supply.${supplyType.id}`,
                          )
                        }
                      >
                        <BadgeAlert size={16} />
                      </span>
                      <CPopover
                        visible={openPopover === `supply.${supplyType.id}`}
                        placement="top"
                        onHide={() => setOpenPopover(null)}
                        title={
                          <div
                            className="d-flex align-items-center gap-2 font-montserrat fw-bold fs-sm"
                            style={{ color: 'var(--kanri-danger-dark)', padding: '2px 0' }}
                          >
                            <BadgeAlert size={15} className="text-danger" />
                            <span>Errores de validación</span>
                          </div>
                        }
                        content={
                          <div
                            className="font-inter custom-popover-error fs-sm"
                            style={{ maxWidth: '260px' }}
                          >
                            {getFieldErrors(`supply.${supplyType.id}`).map((err, i) => (
                              <div key={i} className="d-flex align-items-start gap-2 p-1 rounded-2">
                                <span className="ws-pre-line">{err}</span>
                              </div>
                            ))}
                          </div>
                        }
                      >
                        <span
                          className="position-absolute"
                          style={{ transform: 'translateY(-10px)' }}
                        />
                      </CPopover>
                    </div>
                  )}
                </div>
              </td>
            )
          })
        )}
        {processes.map((process, index) => {
          return (
            <>
              <td
                className={`table-cell ${getCellClass(`process-${process.id}-typology`)} ${getErrorProcess(`technical_sheet_details.${index}`)}`}
                style={{
                  minWidth: '180px',
                  width: '180px',
                  maxWidth: '180px',
                }}
              >
                <div className="d-flex align-items-center gap-2 w-100">
                  <div className="flex-grow-1">
                    {editingField === `process-${process.id}-typology` ? (
                      <Select
                        noOptionsMessage={noOptions('tipologías')}
                        ref={(el) => (inputRefs.current[`process-${process.id}-typology`] = el)}
                        isDisabled={
                          isLocked ||
                          sheet?.technical_sheet_details?.[process.id]?.status === 'Aprobado'
                        }
                        options={typologies.filter((item) => item.processes.includes(process.id))}
                        value={
                          Array.isArray(typologies)
                            ? typologies.find(
                                (item) =>
                                  item.value ===
                                  sheet?.technical_sheet_details?.[process.id]?.typology?.[0]?.id,
                              ) || null
                            : null
                        }
                        onChange={(selected) => updateProcessTypology(process, selected?.value)}
                        isSearchable
                        isClearable
                        menuPortalTarget={document.body}
                        menuPosition="fixed"
                        styles={typologySelectStyles}
                      />
                    ) : (
                      <div
                        className={`table-input border-0 shadow-none px-2 py-2 font-inter ${
                          isLocked ||
                          sheet?.technical_sheet_details?.[process.id]?.status === 'Aprobado'
                            ? 'cursor-locked'
                            : 'cursor-pointer'
                        } w-100`}
                        onClick={() => {
                          if (
                            isLocked ||
                            sheet?.technical_sheet_details?.[process.id]?.status === 'Aprobado'
                          ) {
                            return
                          }
                          setEditingField(`process-${process.id}-typology`)
                        }}
                      >
                        {typologies.find(
                          (item) =>
                            item.value ===
                            sheet?.technical_sheet_details?.[process.id]?.typology?.[0]?.id,
                        )?.label ||
                          sheet?.technical_sheet_details?.[process.id]?.typology?.[0]?.name ||
                          '-'}
                      </div>
                    )}
                  </div>
                  {getFieldErrors(`technical_sheet_details.${index}`).length > 0 && (
                    <div style={{ position: 'relative' }}>
                      <span
                        className="cursor-pointer"
                        style={{ color: '#ef4444' }}
                        onClick={() =>
                          setOpenPopover(
                            openPopover === `technical_sheet_details.${index}`
                              ? null
                              : `technical_sheet_details.${index}`,
                          )
                        }
                      >
                        <BadgeAlert size={16} />
                      </span>
                      <CPopover
                        visible={openPopover === `technical_sheet_details.${index}`}
                        placement="top"
                        onHide={() => setOpenPopover(null)}
                        title={
                          <div
                            className="d-flex align-items-center gap-2 font-montserrat fw-bold fs-sm"
                            style={{ color: 'var(--kanri-danger-dark)', padding: '2px 0' }}
                          >
                            <BadgeAlert size={15} className="text-danger" />
                            <span>Errores de validación</span>
                          </div>
                        }
                        content={
                          <div
                            className="font-inter custom-popover-error fs-sm"
                            style={{ maxWidth: '260px' }}
                          >
                            {getFieldErrors(`technical_sheet_details.${index}`).map((err, i) => (
                              <div key={i} className="d-flex align-items-start gap-2 p-1 rounded-2">
                                <span className="ws-pre-line">{err}</span>
                              </div>
                            ))}
                          </div>
                        }
                      >
                        <span
                          className="position-absolute"
                          style={{ transform: 'translateY(-10px)' }}
                        />
                      </CPopover>
                    </div>
                  )}
                </div>
              </td>
            </>
          )
        })}
        <td
          rowSpan={2}
          className={`table-cell cell-width-125 ${getStatusClass(sheet?.status)} ${getErrorProcess('status')}`}
        >
          <div className="d-flex align-items-center gap-2 w-100">
            <div className="flex-grow-1">
              {editingField === 'status' ? (
                <Select
                  noOptionsMessage={noOptions('estados')}
                  ref={(el) => (inputRefs.current.status = el)}
                  isDisabled={sheet?.status === 'Aprobado' || sheet?.status === 'En revision'}
                  options={
                    String(sheetId).startsWith('temp-')
                      ? optionsStatus
                      : sheet?.status === 'Cancelado'
                        ? []
                        : sheet?.status === 'Pendiente'
                          ? optionsStatus
                          : optionsStatus.filter((option) => option.value !== 'Pendiente')
                  }
                  value={optionsStatus.find((opt) => opt.value === sheet?.status)}
                  onChange={(selected) => {
                    updateSheetField('status', selected.value)
                    setEditingField(null)
                  }}
                  onBlur={() => setEditingField(null)}
                  isSearchable
                  menuPortalTarget={document.body}
                  menuPosition="fixed"
                  styles={statusSelectStyles}
                />
              ) : (
                <div
                  className="table-input border-0 shadow-none px-2 py-2 font-inter cursor-pointer w-100"
                  onClick={() => setEditingField('status')}
                >
                  {sheet?.status.toUpperCase() || 'Seleccionar...'}
                </div>
              )}
            </div>
            {getFieldErrors('status').length > 0 && (
              <div style={{ position: 'relative' }}>
                <span
                  className="cursor-pointer"
                  style={{ color: '#ef4444' }}
                  onClick={() => setOpenPopover(openPopover === 'status' ? null : 'status')}
                >
                  <BadgeAlert size={16} />
                </span>
                <CPopover
                  visible={openPopover === 'status'}
                  placement="top"
                  onHide={() => setOpenPopover(null)}
                  title={
                    <div
                      className="d-flex align-items-center gap-2 font-montserrat fw-bold fs-sm"
                      style={{ color: 'var(--kanri-danger-dark)', padding: '2px 0' }}
                    >
                      <BadgeAlert size={15} className="text-danger" />
                      <span>Errores de validación</span>
                    </div>
                  }
                  content={
                    <div
                      className="font-inter custom-popover-error fs-sm"
                      style={{ maxWidth: '260px' }}
                    >
                      {getFieldErrors('status').map((err, i) => (
                        <div key={i} className="d-flex align-items-start gap-2 p-1 rounded-2">
                          <span className="ws-pre-line">{err}</span>
                        </div>
                      ))}
                    </div>
                  }
                >
                  <span className="position-absolute" style={{ transform: 'translateY(-10px)' }} />
                </CPopover>
              </div>
            )}
          </div>
        </td>
      </tr>
      <tr key={`${sheetId}-2`} className={rowHasErrors ? 'sheet-row-error-bottom' : undefined}>
        {processes.map((process, index) => {
          return (
            <>
              <td
                key={process.id}
                className={`table-cell ${getProcessClass(
                  sheet?.technical_sheet_details?.[process.id]?.status || '',
                )} ${getErrorProcess(`technical_sheet_details.${index}`)}`}
                style={{
                  minWidth: '180px',
                  width: '180px',
                  maxWidth: '180px',
                }}
              >
                <div className="d-flex align-items-center gap-2 w-100">
                  <div className="flex-grow-1">
                    {editingField === `process-${process.id}` ? (
                      <Select
                        noOptionsMessage={noOptions('estados')}
                        ref={(el) => (inputRefs.current[`process-${process.id}`] = el)}
                        isDisabled={
                          isProcessLocked ||
                          sheet?.technical_sheet_details?.[process.id]?.status === 'Aprobado'
                        }
                        options={optionsProcess}
                        value={optionsProcess.find(
                          (opt) =>
                            opt.value === sheet?.technical_sheet_details?.[process.id]?.status,
                        )}
                        onChange={(selected) => updateProcessStatus(process, selected.value)}
                        isSearchable
                        menuPortalTarget={document.body}
                        menuPosition="fixed"
                        styles={selectStylesWithPortal}
                      />
                    ) : (
                      <div
                        className={`table-input border-0 shadow-none px-2 py-2 font-inter ${
                          isProcessLocked ||
                          sheet?.technical_sheet_details?.[process.id]?.status === 'Aprobado'
                            ? 'cursor-locked'
                            : 'cursor-pointer'
                        } w-100`}
                        onClick={() => {
                          if (
                            isProcessLocked ||
                            sheet?.technical_sheet_details?.[process.id]?.status === 'Aprobado'
                          ) {
                            return
                          }
                          setEditingField(`process-${process.id}`)
                        }}
                      >
                        {sheet?.technical_sheet_details?.[process.id]?.status.toUpperCase() ||
                          'Seleccionar...'}
                      </div>
                    )}
                  </div>
                  {getFieldErrors(`technical_sheet_details.${index}`).length > 0 && (
                    <div style={{ position: 'relative' }}>
                      <span
                        className="cursor-pointer"
                        style={{ color: '#ef4444' }}
                        onClick={() =>
                          setOpenPopover(
                            openPopover === `technical_sheet_details.${index}`
                              ? null
                              : `technical_sheet_details.${index}`,
                          )
                        }
                      >
                        <BadgeAlert size={16} />
                      </span>
                      <CPopover
                        visible={openPopover === `technical_sheet_details.${index}`}
                        placement="top"
                        onHide={() => setOpenPopover(null)}
                        title={
                          <div
                            className="d-flex align-items-center gap-2 font-montserrat fw-bold fs-sm"
                            style={{ color: 'var(--kanri-danger-dark)', padding: '2px 0' }}
                          >
                            <BadgeAlert size={15} className="text-danger" />
                            <span>Errores de validación</span>
                          </div>
                        }
                        content={
                          <div
                            className="font-inter custom-popover-error fs-sm"
                            style={{ maxWidth: '260px' }}
                          >
                            {getFieldErrors(`technical_sheet_details.${index}`).map((err, i) => (
                              <div key={i} className="d-flex align-items-start gap-2 p-1 rounded-2">
                                <span className="ws-pre-line">{err}</span>
                              </div>
                            ))}
                          </div>
                        }
                      >
                        <span
                          className="position-absolute"
                          style={{ transform: 'translateY(-10px)' }}
                        />
                      </CPopover>
                    </div>
                  )}
                </div>
              </td>
            </>
          )
        })}
      </tr>
    </>
  )
}

export default React.memo(ManagementCollectionTechnicalSheetRow)
