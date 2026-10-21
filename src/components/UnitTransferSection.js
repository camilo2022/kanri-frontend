import { useState } from 'react'
import {
  CFormInput,
  CButton,
  CModal,
  CModalHeader,
  CModalTitle,
  CModalBody,
  CModalFooter,
  CFormSelect,
} from '@coreui/react'
import { Group, AlertTriangle, Save, ArrowRight, RefreshCcw, X } from 'lucide-react'
import { thStyle, thStyleGroup, tableSelectStyles } from '@/components/StyleManagementCollection'
import Swal from 'sweetalert2'
import { Toast } from '@/components/Toast'
import Select from 'react-select'

export const UnitTransferSection = ({
  movement,
  sizes,
  curve_original,
  process,
  before_processes,
  after_processes,
  save,
  opt_details,
}) => {
  const [focusedInput, setFocusedInput] = useState(null)
  const [transferQuantities, setTransferQuantities] = useState({})
  const [movementDetailSizeId, setMovementDetailSizeId] = useState(null)

  const [transferDistribution, setTransferDistribution] = useState({})
  const [distributionTargetId, setDistributionTargetId] = useState(null)
  const [distributionDraft, setDistributionDraft] = useState({})

  const [isReassignmentMode, setIsReassignmentMode] = useState(false)
  const [selectedReference, setSelectedReference] = useState('')

  const availableBySize = sizes.reduce((acc, size) => {
    acc[size.id] = Number(curve_original?.[size.id] || 0)
    return acc
  }, {})

  const availableTotal = Object.values(availableBySize).reduce(
    (total, quantity) => total + Number(quantity || 0),
    0,
  )

  const requestedTotal = Object.values(transferQuantities).reduce(
    (total, quantity) => total + Number(quantity || 0),
    0,
  )

  const donatedBySource = sizes.reduce((acc, sourceSize) => {
    acc[sourceSize.id] = sizes.reduce((total, targetSize) => {
      return total + Number(transferDistribution[targetSize.id]?.[sourceSize.id] || 0)
    }, 0)

    return acc
  }, {})

  const receivedByTarget = sizes.reduce((acc, targetSize) => {
    acc[targetSize.id] = Object.values(transferDistribution[targetSize.id] || {}).reduce(
      (total, quantity) => total + Number(quantity || 0),
      0,
    )

    return acc
  }, {})

  const usedFromRequestedSizes = sizes.reduce((acc, size) => {
    const requested = Number(transferQuantities[size.id] || 0)

    const original = Number(availableBySize[size.id] || 0)
    const donated = Number(donatedBySource[size.id] || 0)

    acc[size.id] = Math.min(requested, Math.max(0, original - donated))

    return acc
  }, {})

  const shortageByTarget = sizes.reduce((acc, size) => {
    const requested = Number(transferQuantities[size.id] || 0)
    const usedAutomatically = Number(usedFromRequestedSizes[size.id] || 0)
    const received = Number(receivedByTarget[size.id] || 0)

    const shortage = Math.max(0, requested - usedAutomatically - received)

    if (shortage > 0) {
      acc[size.id] = shortage
    }

    return acc
  }, {})

  const remainingBySize = sizes.reduce((acc, size) => {
    const original = Number(availableBySize[size.id] || 0)
    const donated = Number(donatedBySource[size.id] || 0)
    const usedAutomatically = Number(usedFromRequestedSizes[size.id] || 0)

    acc[size.id] = Math.max(0, original - donated - usedAutomatically)

    return acc
  }, {})

  const remainingTotal = Object.values(remainingBySize).reduce(
    (total, quantity) => total + Number(quantity || 0),
    0,
  )

  const getMovementsForSize = (sizeId) => {
    const used = Number(usedFromRequestedSizes[sizeId] || 0)

    const movements = []

    if (used > 0) {
      movements.push({
        size: sizes.find((size) => String(size.id) === String(sizeId)),
        quantity: used,
        action: 'own',
      })
    }

    sizes.forEach((sourceSize) => {
      const quantity = Number(transferDistribution[sizeId]?.[sourceSize.id] || 0)

      if (quantity > 0) {
        movements.push({
          size: sourceSize,
          quantity,
          action: 'received',
        })
      }
    })

    sizes.forEach((targetSize) => {
      const quantity = Number(transferDistribution[targetSize.id]?.[sizeId] || 0)

      if (quantity > 0) {
        movements.push({
          size: targetSize,
          quantity,
          action: 'donated',
        })
      }
    })

    return movements
  }

  const hasAdditionalMovements = (sizeId) => {
    const movements = getMovementsForSize(sizeId)

    return movements.some((movement) => movement.action !== 'own')
  }

  const movementDetailSize = sizes.find((size) => String(size.id) === String(movementDetailSizeId))

  const movementDetail = movementDetailSize ? getMovementsForSize(movementDetailSize.id) : []

  const pendingDistributionTargets = sizes.filter(
    (size) => Number(shortageByTarget[size.id] || 0) > 0,
  )

  const openDistributionModal = (targetSizeId) => {
    const existingDistribution = transferDistribution[targetSizeId] || {}

    setDistributionDraft({ ...existingDistribution })
    setDistributionTargetId(targetSizeId)
  }

  const closeDistributionModal = () => {
    setDistributionTargetId(null)
    setDistributionDraft({})
  }

  const reconcileDistribution = (quantities, distribution) => {
    const next = Object.fromEntries(
      Object.entries(distribution).map(([targetId, sources]) => [targetId, { ...sources }]),
    )

    for (let iteration = 0; iteration < sizes.length + 1; iteration++) {
      let changed = false

      const donatedBySource = {}

      Object.values(next).forEach((sources) => {
        Object.entries(sources).forEach(([sourceId, quantity]) => {
          donatedBySource[sourceId] = (donatedBySource[sourceId] || 0) + Number(quantity || 0)
        })
      })

      sizes.forEach((size) => {
        const targetId = String(size.id)
        const requested = Number(quantities[targetId] || 0)
        const original = Number(availableBySize[targetId] || 0)
        const donated = Number(donatedBySource[targetId] || 0)

        const ownAvailable = Math.max(0, original - donated)
        const usedAutomatically = Math.min(requested, ownAvailable)
        const needed = Math.max(0, requested - usedAutomatically)

        const sources = next[targetId] || {}

        const received = Object.values(sources).reduce(
          (total, quantity) => total + Number(quantity || 0),
          0,
        )

        if (received > needed) {
          let excess = received - needed

          Object.keys(sources).forEach((sourceId) => {
            if (excess <= 0) return

            const current = Number(sources[sourceId] || 0)
            const returned = Math.min(current, excess)
            const remaining = current - returned

            if (remaining > 0) {
              sources[sourceId] = remaining
            } else {
              delete sources[sourceId]
            }

            excess -= returned
            changed = true
          })

          if (Object.keys(sources).length === 0) {
            delete next[targetId]
          } else {
            next[targetId] = sources
          }
        }
      })

      if (!changed) break
    }

    return next
  }

  const handleTransferChange = (sizeId, value) => {
    if (!/^\d*$/.test(value)) {
      return
    }
    console.log(sizeId, value)

    const currentValue = Number(transferQuantities[sizeId] || 0)
    const numericValue = value === '' ? 0 : Number(value)

    const otherRequestedTotal = requestedTotal - currentValue

    console.log(numericValue, availableTotal, requestedTotal, currentValue, otherRequestedTotal)

    const limitedValue = Math.min(numericValue, Math.max(0, availableTotal - otherRequestedTotal))

    console.log(limitedValue)

    const nextQuantities = {
      ...transferQuantities,
      [sizeId]: limitedValue,
    }

    console.log(nextQuantities)

    setTransferQuantities(nextQuantities)

    setTransferDistribution((prev) => reconcileDistribution(nextQuantities, prev))

    setDistributionDraft((prev) => {
      const next = { ...prev }
      delete next[sizeId]
      return next
    })
  }

  const handleReferenceChange = (selected) => {
    setSelectedReference(selected)

    if (!selected) {
      return
    }

    const allowedSizes = new Set((selected.sizes || []).map((id) => String(id)))

    const nextQuantities = { ...transferQuantities }

    sizes.forEach((size) => {
      if (!allowedSizes.has(String(size.id))) {
        nextQuantities[size.id] = 0
      }
    })

    setTransferQuantities(nextQuantities)

    setTransferDistribution((prev) => {
      const next = { ...prev }

      Object.keys(next).forEach((targetId) => {
        if (!allowedSizes.has(String(targetId))) {
          delete next[targetId]
        }
      })

      Object.keys(next).forEach((targetId) => {
        const sources = { ...next[targetId] }

        Object.keys(sources).forEach((sourceId) => {
          if (!allowedSizes.has(String(sourceId))) {
            delete sources[sourceId]
          }
        })

        if (Object.keys(sources).length === 0) {
          delete next[targetId]
        } else {
          next[targetId] = sources
        }
      })

      return reconcileDistribution(nextQuantities, next)
    })

    setDistributionDraft({})
    setDistributionTargetId(null)
  }

  const distributionTarget = sizes.find((size) => String(size.id) === String(distributionTargetId))

  const distributionTargetShortage = distributionTarget
    ? Number(shortageByTarget[distributionTarget.id] || 0)
    : 0

  const distributionDraftTotal = Object.values(distributionDraft).reduce(
    (total, quantity) => total + Number(quantity || 0),
    0,
  )

  const distributionPending = Math.max(0, distributionTargetShortage - distributionDraftTotal)

  const getAvailableToContribute = (sourceSizeId) => {
    if (distributionTargetId === null || String(sourceSizeId) === String(distributionTargetId)) {
      return 0
    }

    const remaining = Number(remainingBySize[sourceSizeId] || 0)

    const currentDistribution = Number(
      transferDistribution[distributionTargetId]?.[sourceSizeId] || 0,
    )

    return Math.max(0, remaining + currentDistribution)
  }

  const getMaxContribution = (sourceSizeId) => {
    const availableToContribute = getAvailableToContribute(sourceSizeId)

    const otherDraftTotal = Object.entries(distributionDraft).reduce(
      (total, [sizeId, quantity]) => {
        if (String(sizeId) === String(sourceSizeId)) {
          return total
        }

        return total + Number(quantity || 0)
      },
      0,
    )

    return Math.min(
      availableToContribute,
      Math.max(0, distributionTargetShortage - otherDraftTotal),
    )
  }

  const handleDistributionChange = (sourceSizeId, value) => {
    if (!/^\d*$/.test(value)) {
      return
    }

    const numericValue = value === '' ? 0 : Number(value)

    const maxContribution = getMaxContribution(sourceSizeId)

    const limitedValue = Math.min(numericValue, maxContribution)

    setDistributionDraft((prev) => ({
      ...prev,
      [sourceSizeId]: limitedValue,
    }))
  }

  const saveDistribution = () => {
    if (distributionTargetId === null) {
      return
    }

    if (distributionDraftTotal !== distributionTargetShortage) {
      return
    }

    const cleanDistribution = Object.entries(distributionDraft).reduce(
      (acc, [sourceSizeId, quantity]) => {
        const numericQuantity = Number(quantity || 0)

        if (numericQuantity > 0) {
          acc[sourceSizeId] = numericQuantity
        }

        return acc
      },
      {},
    )

    setTransferDistribution((prev) => ({
      ...prev,
      [distributionTargetId]: cleanDistribution,
    }))

    closeDistributionModal()
  }

  const hasUnitsToTransfer = requestedTotal > 0

  const buildRedistributions = () => {
    return Object.entries(transferDistribution).flatMap(([toSizeId, sources]) =>
      Object.entries(sources).map(([fromSizeId, quantity]) => ({
        output_size_id: Number(fromSizeId),
        input_size_id: Number(toSizeId),
        quantity: Number(quantity),
      })),
    )
  }

  const customFilterOption = (option, rawInput) => {
    const words = rawInput.toLowerCase().split(' ')
    const label = option.label.toLowerCase()
    return words.every((word) => label.includes(word))
  }

  const handleTransferToProcess = (item, selected = null) => {
    const originReference = `${movement.production_order_detail?.model?.code || '-'}-${
      movement.production_order_detail?.production_order?.cut || '-'
    } | ${movement.production_order_detail.destination}`

    const destinationReference = selected?.label || originReference

    Swal.fire({
      title:
        '<span class="font-montserrat fw-bold" style="color: #1f2937;">Trasladar Unidades</span>',
      html: `
      <div class="font-inter" style="font-size:14px; text-align:center; margin-bottom:16px;">
        ${
          selected
            ? `
              Se trasladarán las unidades seleccionadas desde el proceso
              <strong>${process.name}</strong> de la referencia
              <strong>${originReference}</strong> hacia el proceso
              <strong>${item.name}</strong> de la referencia
              <strong>${destinationReference}</strong>.
            `
            : `
              Se trasladarán las unidades seleccionadas desde el proceso
              <strong>${process.name}</strong> hacia el proceso
              <strong>${item.name}</strong>.
            `
        }

        <div style="margin-top:12px; text-align:left;">
          <label
            for="transfer-observation"
            style="display:block; font-size:13px; font-weight:600; color:#334155; margin-bottom:6px;"
          >
            Observación
            <span style="font-weight:400; color:#64748B;">(Opcional)</span>
          </label>

          <textarea
            id="transfer-observation"
            class="swal2-textarea"
            placeholder="Escribe una observación sobre el traslado..."
            maxlength="500"
            style="display:block; width:100%; box-sizing:border-box; margin:0; height:90px; resize:vertical; font-size:13px; border:1px solid #CBD5E1; border-radius:6px; padding:10px; box-shadow:none;"
          ></textarea>

          <div style="font-size:11px; color:#94A3B8; text-align:right; margin-top:4px;">
            Máximo 500 caracteres
          </div>
        </div>

        <div style="margin-top:10px; font-weight:600;">
          ¿Deseas continuar con el traslado?
        </div>
      </div>
    `,
      icon: 'question',
      showCancelButton: true,
      confirmButtonColor: '#3085d6',
      cancelButtonColor: '#d33',
      confirmButtonText: 'Sí, trasladar',
      cancelButtonText: 'Cancelar',
      focusConfirm: false,
      preConfirm: () => {
        const observation = document.getElementById('transfer-observation')?.value.trim()

        return {
          observation: observation || null,
        }
      },
    }).then(async (result) => {
      if (!result.isConfirmed) {
        return
      }

      try {
        const response = await save({
          movement_origin_id: movement.id,
          origin: {
            production_order_detail_id: movement.production_order_detail_id,
            process: {
              model_type: 'App\\Models\\Process',
              model_id: process.id,
            },
          },
          destination: {
            production_order_detail_id: selected
              ? selected.value
              : movement.production_order_detail_id,
            process: {
              model_type: 'App\\Models\\Process',
              model_id: item.id,
            },
          },
          quantities: Object.entries(transferQuantities).map(([key, value]) => ({
            id: null,
            size_id: Number(key),
            quantity: Number(value || 0),
          })),
          redistributions: buildRedistributions(),
          observation: result.value?.observation ?? null,
        })

        setTransferQuantities({})
        setTransferDistribution({})
        setFocusedInput(null)
        setMovementDetailSizeId(null)
        setDistributionTargetId(null)
        setDistributionDraft({})

        if (selected !== null) {
          setIsReassignmentMode(false)
          setSelectedReference('')
        }

        Toast.fire({
          icon: 'success',
          title: response.message || 'Traslado realizado correctamente',
        })
      } catch (error) {
        console.error('Error al realizar el traslado:', error)

        Toast.fire({
          icon: 'error',
          title: error.response?.data?.message || 'No fue posible realizar el traslado',
        })
      }
    })
  }

  const canTransferNormally = hasUnitsToTransfer && pendingDistributionTargets.length === 0

  const canTransferInReassignment =
    Boolean(selectedReference) && hasUnitsToTransfer && pendingDistributionTargets.length === 0

  const canTransferProcesses = isReassignmentMode ? canTransferInReassignment : canTransferNormally

  console.log(transferQuantities)
  return (
    <>
      <div
        className="bg-white border rounded-3 overflow-hidden mt-3"
        style={{
          borderColor: '#E2E8F0',
        }}
      >
        <div
          className="d-flex align-items-center justify-content-between px-3 py-2"
          style={{
            borderBottom: '1px solid #E2E8F0',
            gap: '16px',
          }}
        >
          <div className="d-flex align-items-center gap-2">
            <div
              className="d-flex bg-white p-2 rounded shadow-sm"
              style={{
                justifyContent: 'center',
              }}
            >
              <Group
                size={18}
                style={{
                  color: '#C21111',
                }}
              />
            </div>

            <span
              className="fw-semibold font-montserrat"
              style={{
                fontSize: '.88rem',
                color: '#0F172A',
                lineHeight: '1',
                whiteSpace: 'nowrap',
              }}
            >
              UNIDADES DISPONIBLES
            </span>
          </div>

          <div
            className="d-flex flex-wrap align-items-stretch justify-content-end"
            style={{
              gap: '0',
              flex: '1 1 auto',
            }}
          >
            {!isReassignmentMode ? (
              <div
                className="d-flex flex-column px-3 py-1"
                style={{ borderRight: '1px solid #E2E8F0' }}
              >
                <span
                  className="font-inter fw-semibold"
                  style={{
                    fontSize: '.65rem',
                    color: '#64748B',
                    letterSpacing: '.045em',
                    marginBottom: 7,
                  }}
                >
                  REASIGNACIÓN
                </span>

                <CButton
                  size="sm"
                  className="transfer-button transfer-button--next d-flex align-items-center justify-content-center gap-2 font-inter"
                  style={{
                    '--button-color': '#24247F',
                    backgroundColor: '#24247F',
                    borderColor: '#24247F',
                    color: '#FFFFFF',
                    padding: '6px 10px',
                    fontSize: '.7rem',
                  }}
                  disabled={pendingDistributionTargets.length > 0 || !hasUnitsToTransfer}
                  onClick={() => setIsReassignmentMode(true)}
                >
                  <span className="transfer-content">
                    REASIGNAR
                    <ArrowRight size={14} strokeWidth={2.5} />
                  </span>
                </CButton>
              </div>
            ) : (
              <>
                <div
                  className="d-flex flex-column px-3 py-1"
                  style={{
                    gap: 7,
                    borderRight: '1px solid #E2E8F0',
                    minWidth: 230,
                  }}
                >
                  <span
                    className="font-inter fw-semibold"
                    style={{
                      fontSize: '.65rem',
                      color: '#64748B',
                      letterSpacing: '.045em',
                    }}
                  >
                    REASIGNACIÓN
                  </span>

                  <div className="d-flex align-items-center gap-2">
                    <Select
                      options={opt_details}
                      filterOption={customFilterOption}
                      value={selectedReference}
                      onChange={handleReferenceChange}
                      placeholder={'Seleccione...'}
                      styles={{
                        ...tableSelectStyles,
                        control: (provided, state) => ({
                          ...provided,
                          minHeight: '30px',
                          borderRadius: '10px',
                          width: '230px',
                          border: state.isFocused ? '1px solid #24247f' : '1px solid #E2E8F0',
                          boxShadow: state.isFocused ? '0 0 0 3px rgba(36, 36, 127, 0.12)' : 'none',
                        }),
                        valueContainer: (provided) => ({ ...provided, padding: '0 12px' }),
                        indicatorsContainer: (provided) => ({ ...provided, opacity: 1 }),
                      }}
                    />

                    <CButton
                      size="sm"
                      color="light"
                      className="rounded-circle p-0 d-flex align-items-center justify-content-center border-0 btn-close-ref"
                      onClick={() => {
                        setIsReassignmentMode(false)
                        setSelectedReference('')
                      }}
                    >
                      <X size={12} className="text-secondary" />
                    </CButton>
                  </div>
                </div>

                <div
                  className="d-flex flex-column px-3 py-1"
                  style={{
                    gap: 7,
                    borderRight: '1px solid #E2E8F0',
                  }}
                >
                  <span
                    className="font-inter fw-semibold"
                    style={{
                      fontSize: '.65rem',
                      color: '#64748B',
                      letterSpacing: '.045em',
                    }}
                  >
                    ACTUAL
                  </span>

                  <CButton
                    size="sm"
                    className="transfer-button transfer-button--current d-flex align-items-center justify-content-center gap-2 font-inter"
                    style={{
                      '--button-color': process.settings.color,
                      backgroundColor: process.settings.color,
                      borderColor: process.settings.color,
                      color: '#FFFFFF',
                      padding: '6px 10px',
                      fontSize: '.7rem',
                    }}
                    disabled={!canTransferInReassignment}
                    onClick={() => handleTransferToProcess(process, selectedReference)}
                  >
                    <span className="transfer-content">
                      {process.name}
                      <RefreshCcw size={14} />
                    </span>
                  </CButton>
                </div>
              </>
            )}

            {before_processes.length > 0 && (
              <div
                className="d-flex flex-column px-3 py-1"
                style={{
                  gap: '7px',
                  borderRight: '1px solid #E2E8F0',
                }}
              >
                <span
                  className="font-inter fw-semibold"
                  style={{
                    fontSize: '.65rem',
                    color: '#64748B',
                    letterSpacing: '.045em',
                  }}
                >
                  ANTERIORES
                </span>

                <div className="d-flex flex-wrap align-items-center gap-2">
                  {before_processes.map((process) => (
                    <CButton
                      key={process.id}
                      size="sm"
                      className="transfer-button transfer-button--previous d-flex align-items-center justify-content-center gap-2 font-inter"
                      style={{
                        '--button-color': process.settings.color,
                        backgroundColor: process.settings.color,
                        borderColor: process.settings.color,
                        color: '#FFFFFF',
                        padding: '6px 10px',
                        fontSize: '.7rem',
                      }}
                      disabled={!canTransferProcesses}
                      onClick={() => handleTransferToProcess(process, selectedReference)}
                    >
                      <span className="transfer-content">
                        {process.name}
                        <ArrowRight
                          size={14}
                          strokeWidth={2.5}
                          style={{ transform: 'rotate(180deg)' }}
                        />
                      </span>
                    </CButton>
                  ))}
                </div>
              </div>
            )}

            {after_processes.length > 0 && (
              <div
                className="d-flex flex-column"
                style={{
                  gap: '7px',
                  padding: '4px 0px 4px 16px',
                }}
              >
                <span
                  className="font-inter fw-semibold"
                  style={{
                    fontSize: '.65rem',
                    color: '#64748B',
                    letterSpacing: '.045em',
                  }}
                >
                  SIGUIENTES
                </span>

                <div className="d-flex flex-wrap align-items-center gap-2">
                  {after_processes.map((process) => (
                    <CButton
                      key={process.id}
                      size="sm"
                      className="transfer-button transfer-button--next d-flex align-items-center justify-content-center gap-2 font-inter"
                      style={{
                        '--button-color': process.settings.color,
                        backgroundColor: process.settings.color,
                        borderColor: process.settings.color,
                        color: '#FFFFFF',
                        padding: '6px 10px',
                        fontSize: '.7rem',
                      }}
                      disabled={!canTransferProcesses}
                      onClick={() => handleTransferToProcess(process, selectedReference)}
                    >
                      <span className="transfer-content">
                        {process.name}
                        <ArrowRight size={14} strokeWidth={2.5} />
                      </span>
                    </CButton>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>

        <div className="table-responsive">
          <table
            className="table align-middle mb-0"
            style={{
              width: '100%',
              borderCollapse: 'separate',
              borderSpacing: 0,
            }}
          >
            <thead
              style={{
                backgroundColor: '#fdfdfd',
              }}
            >
              <tr className="font-poppins">
                <th
                  rowSpan={2}
                  className="text-center align-middle"
                  style={{
                    ...thStyle,
                    minWidth: '100px',
                  }}
                >
                  -
                </th>

                <th
                  colSpan={sizes.length}
                  className="text-center align-middle"
                  style={{
                    ...thStyleGroup,
                  }}
                >
                  TALLAS
                </th>

                <th
                  rowSpan={2}
                  className="text-center align-middle"
                  style={{
                    ...thStyle,
                    minWidth: '90px',
                  }}
                >
                  TOTAL
                </th>
              </tr>

              <tr className="font-poppins">
                {sizes.map((size) => {
                  const hasMovements = hasAdditionalMovements(size.id)

                  return (
                    <th
                      key={size.id}
                      className="text-center"
                      style={{
                        ...thStyleGroup,
                        minWidth: '100px',
                      }}
                    >
                      <div className="d-flex align-items-center justify-content-center gap-1">
                        <span>{size.name}</span>

                        {hasMovements && (
                          <button
                            type="button"
                            className="border-0 bg-transparent p-0 d-flex align-items-center justify-content-center"
                            style={{
                              color: '#D97706',
                              cursor: 'pointer',
                            }}
                            title={`Ver movimientos de la talla ${size.name}`}
                            onClick={() => setMovementDetailSizeId(size.id)}
                          >
                            <AlertTriangle size={12} strokeWidth={2} />
                          </button>
                        )}
                      </div>
                    </th>
                  )
                })}
              </tr>
            </thead>

            <tbody>
              <tr className="font-inter">
                <td
                  className="justify-content-between gap-2 text-center align-middle"
                  style={{
                    ...thStyle,
                  }}
                >
                  DISPONIBLE
                </td>

                {sizes.map((size) => {
                  const original = availableBySize[size.id] || 0

                  const remaining = remainingBySize[size.id] || 0

                  const isModified = remaining !== original

                  return (
                    <td
                      key={size.id}
                      className="py-2 px-2 text-center border-end border-light align-middle"
                      style={{
                        fontSize: '0.875rem',
                        backgroundColor: !(
                          Boolean(selectedReference) &&
                          !selectedReference.sizes?.some((id) => String(id) === String(size.id))
                        )
                          ? '#FFFFFF'
                          : 'rgb(250, 250, 250)',
                      }}
                    >
                      <div className="d-flex align-items-center justify-content-center gap-1">
                        {isModified && (
                          <>
                            <span className="text-muted text-decoration-line-through small">
                              {original}
                            </span>

                            <span
                              className="text-muted"
                              style={{
                                fontSize: '0.75rem',
                              }}
                            >
                              ➔
                            </span>
                          </>
                        )}

                        <span
                          className={
                            remaining === 0
                              ? 'text-danger'
                              : isModified
                                ? 'text-success'
                                : 'text-dark'
                          }
                        >
                          {remaining}
                        </span>
                      </div>
                    </td>
                  )
                })}

                <td className="table-input-spc py-2 px-2 text-center border-end border-light align-middle fw-bold">
                  <div className="d-flex align-items-center justify-content-center gap-1">
                    {remainingTotal !== availableTotal && (
                      <>
                        <span className="text-muted text-decoration-line-through small">
                          {availableTotal}
                        </span>

                        <span
                          className="text-muted"
                          style={{
                            fontSize: '0.75rem',
                          }}
                        >
                          ➔
                        </span>
                      </>
                    )}

                    <span
                      className={
                        remainingTotal === 0
                          ? 'text-danger'
                          : remainingTotal !== availableTotal
                            ? 'text-success'
                            : 'text-dark'
                      }
                    >
                      {remainingTotal}
                    </span>
                  </div>
                </td>
              </tr>

              <tr className="font-inter">
                <td
                  className="justify-content-between gap-2 text-center align-middle"
                  style={{
                    ...thStyle,
                  }}
                >
                  TRASLADAR
                </td>

                {sizes.map((size) => {
                  const requested = Number(transferQuantities[size.id] || 0)

                  return (
                    <td
                      key={size.id}
                      className="py-2 px-2 text-center border-end border-light align-middle"
                      style={{
                        backgroundColor: !(
                          Boolean(selectedReference) &&
                          !selectedReference.sizes?.some((id) => String(id) === String(size.id))
                        )
                          ? '#FFFFFF'
                          : 'rgb(250, 250, 250)',

                        transition: 'background-color 0.2s ease',
                      }}
                    >
                      <CFormInput
                        type="number"
                        min={0}
                        step={1}
                        value={focusedInput === size.id && requested === 0 ? '' : requested}
                        className="table-input border-0 shadow-none py-1 font-inter w-100 text-center"
                        onFocus={() => setFocusedInput(size.id)}
                        onBlur={() => setFocusedInput(null)}
                        onKeyDown={(e) => {
                          if (['e', 'E', '+', '-', '.', ','].includes(e.key)) {
                            e.preventDefault()
                          }
                        }}
                        onChange={(e) => handleTransferChange(size.id, e.target.value)}
                        disabled={
                          (pendingDistributionTargets.length > 0 && !shortageByTarget[size.id]) ||
                          (Boolean(selectedReference) &&
                            !selectedReference.sizes?.some((id) => String(id) === String(size.id)))
                        }
                        style={{
                          cursor: !(
                            Boolean(selectedReference) &&
                            !selectedReference.sizes?.some((id) => String(id) === String(size.id))
                          )
                            ? 'pointer'
                            : ' not-allowed',
                        }}
                      />
                    </td>
                  )
                })}

                <td className="table-input-spc py-2 px-2 text-muted text-center border-end border-light align-middle fw-bold">
                  {requestedTotal}
                </td>
              </tr>
            </tbody>
          </table>
        </div>

        {pendingDistributionTargets.length > 0 && (
          <div
            className="px-3 py-2 d-flex align-items-center justify-content-between"
            style={{
              borderTop: '1px solid #E5E7EB',
              backgroundColor: '#FFFBEB',
              gap: '12px',
            }}
          >
            <div className="d-flex align-items-center" style={{ gap: '8px' }}>
              <AlertTriangle
                size={17}
                strokeWidth={2}
                style={{
                  color: '#D97706',
                  flexShrink: 0,
                }}
              />

              <span
                className="font-poppins"
                style={{
                  fontSize: '0.75rem',
                  color: '#92400E',
                }}
              >
                Hay unidades pendientes de redistribuir en la talla{' '}
                <strong>{pendingDistributionTargets[0].name}</strong>
              </span>
            </div>

            <CButton
              size="sm"
              className="font-poppins"
              style={{
                backgroundColor: '#D97706',
                borderColor: '#D97706',
                color: '#fff',
                padding: '5px 12px',
                fontSize: '0.72rem',
                whiteSpace: 'nowrap',
                flexShrink: 0,
              }}
              onClick={() => openDistributionModal(pendingDistributionTargets[0].id)}
            >
              Redistribuir
            </CButton>
          </div>
        )}
      </div>

      <CModal
        visible={movementDetailSizeId !== null}
        onClose={() => setMovementDetailSizeId(null)}
        alignment="center"
        size="lg"
        className="font-montserrat"
      >
        <CModalHeader
          style={{
            borderBottom: '1px solid #E2E8F0',
            backgroundColor: '#F8FAFC',
          }}
        >
          <CModalTitle
            style={{
              fontSize: '1rem',
              fontWeight: 700,
              color: '#0F172A',
            }}
          >
            Movimientos de Talla {movementDetailSize?.name}
          </CModalTitle>
        </CModalHeader>

        <CModalBody>
          {movementDetail.length > 0 && (
            <div
              className="border rounded-3 overflow-hidden"
              style={{
                borderColor: '#E2E8F0',
              }}
            >
              <table
                className="table align-middle mb-0"
                style={{
                  width: '100%',
                  borderCollapse: 'separate',
                  borderSpacing: 0,
                }}
              >
                <thead
                  style={{
                    backgroundColor: '#fdfdfd',
                  }}
                >
                  <tr className="font-poppins">
                    <th
                      rowSpan={2}
                      className="text-center align-middle"
                      style={{
                        ...thStyle,
                        minWidth: '70px',
                      }}
                    >
                      TALLA
                    </th>

                    <th
                      colSpan={2}
                      className="text-center align-middle"
                      style={{
                        ...thStyleGroup,
                      }}
                    >
                      MOVIMIENTOS
                    </th>

                    <th
                      rowSpan={2}
                      className="text-center align-middle"
                      style={{
                        ...thStyle,
                        minWidth: '90px',
                      }}
                    >
                      ACUMULADO
                    </th>

                    <th
                      rowSpan={2}
                      className="text-center align-middle"
                      style={{
                        ...thStyle,
                        minWidth: '90px',
                        borderRight: 'none',
                      }}
                    >
                      DISPONIBLE
                    </th>
                  </tr>

                  <tr className="font-poppins">
                    <th
                      className="text-center align-middle"
                      style={{
                        ...thStyle,
                        minWidth: '90px',
                      }}
                    >
                      TALLA
                    </th>

                    <th
                      className="text-center align-middle"
                      style={{
                        ...thStyle,
                        minWidth: '90px',
                      }}
                    >
                      CANTIDAD
                    </th>
                  </tr>
                </thead>

                <tbody>
                  {movementDetail.map((movement, index) => {
                    const isReceived = movement.action === 'received'
                    const isDonated = movement.action === 'donated'

                    return (
                      <tr
                        key={`${movement.action}-${movement.size.id}-${index}`}
                        className="font-inter"
                      >
                        {index === 0 && (
                          <td
                            rowSpan={movementDetail.length}
                            className="py-2 px-2 text-center border-end border-light align-middle"
                            style={{
                              fontSize: '0.875rem',
                              fontWeight: 700,
                              color: '#24247F',
                            }}
                          >
                            {movementDetailSize?.name}
                          </td>
                        )}

                        <td
                          className="py-2 px-2 text-center border-end border-light align-middle"
                          style={{
                            backgroundColor: isReceived
                              ? 'rgba(236, 253, 245, 0.9)'
                              : isDonated
                                ? 'rgba(253, 236, 236, 0.9)'
                                : 'rgba(239, 246, 255, 0.9)',
                            fontSize: '0.78rem',
                            fontWeight: 600,
                          }}
                        >
                          <div className="d-flex align-items-center justify-content-center gap-1">
                            <span>{movement.size.name}</span>
                          </div>
                        </td>

                        <td
                          className="py-2 px-2 text-center border-end border-light align-middle"
                          style={{
                            backgroundColor: isReceived
                              ? 'rgba(236, 253, 245, 0.9)'
                              : isDonated
                                ? 'rgba(253, 236, 236, 0.9)'
                                : 'rgba(239, 246, 255, 0.9)',
                            fontSize: '0.8rem',
                            fontWeight: 700,
                          }}
                        >
                          {movement.quantity}
                        </td>

                        {index === 0 && (
                          <td
                            rowSpan={movementDetail.length}
                            className="py-2 px-2 text-center border-end border-light align-middle"
                            style={{
                              fontSize: '0.8rem',
                              fontWeight: 700,
                              color: '#24247F',
                            }}
                          >
                            {receivedByTarget[movementDetailSize?.id] +
                              usedFromRequestedSizes[movementDetailSize.id]}
                          </td>
                        )}

                        {index === 0 && (
                          <td
                            rowSpan={movementDetail.length}
                            className="py-2 px-2 text-center border-light align-middle"
                            style={{
                              fontSize: '0.8rem',
                              fontWeight: 700,
                              color:
                                remainingBySize[movementDetailSize?.id] === 0
                                  ? '#C21111'
                                  : '#198754',
                            }}
                          >
                            {remainingBySize[movementDetailSize?.id] || 0}
                          </td>
                        )}
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
          )}
        </CModalBody>

        <CModalFooter>
          <CButton color="secondary" size="sm" onClick={() => setMovementDetailSizeId(null)}>
            Cerrar
          </CButton>
        </CModalFooter>
      </CModal>

      <CModal
        visible={distributionTargetId !== null}
        onClose={closeDistributionModal}
        backdrop="static"
        alignment="center"
        size="lg"
        className="font-montserrat"
      >
        <CModalHeader
          style={{
            borderBottom: '1px solid #E2E8F0',
            backgroundColor: '#F8FAFC',
          }}
        >
          <CModalTitle
            style={{
              fontSize: '1.05rem',
              fontWeight: 700,
              color: '#0F172A',
            }}
          >
            Distribuir unidades
          </CModalTitle>
        </CModalHeader>
        <CModalBody>
          {distributionTarget && (
            <>
              <div
                className="rounded-3 p-3 mb-4"
                style={{
                  backgroundColor: '#F8FAFC',
                  border: '1px solid #E2E8F0',
                }}
              >
                <div className="d-flex align-items-center justify-content-between">
                  <div>
                    <div
                      className="fw-bold font-montserrat"
                      style={{
                        color: '#0F172A',
                        fontSize: '1rem',
                      }}
                    >
                      TALLA {distributionTarget.name}
                    </div>

                    <div
                      className="text-muted font-poppins mt-1"
                      style={{
                        fontSize: '0.78rem',
                      }}
                    >
                      La cantidad solicitada supera las unidades disponibles en esta talla.
                    </div>
                  </div>

                  <div className="text-end">
                    <div
                      className="text-muted font-poppins"
                      style={{
                        fontSize: '0.7rem',
                      }}
                    >
                      UNIDADES FALTANTES
                    </div>

                    <div
                      className="fw-bold font-inter"
                      style={{
                        color: '#24247f',
                        fontSize: '1.35rem',
                      }}
                    >
                      {distributionTargetShortage}
                    </div>
                  </div>
                </div>
              </div>
              <div className="mb-3">
                <div
                  className="fw-semibold font-montserrat"
                  style={{
                    fontSize: '0.85rem',
                    color: '#0F172A',
                  }}
                >
                  ¿De qué tallas quieres sacar las unidades faltantes?
                </div>

                <div
                  className="text-muted font-poppins mt-1"
                  style={{
                    fontSize: '0.74rem',
                  }}
                >
                  Selecciona cuánto aporta cada talla disponible.
                </div>
              </div>
              <div className="row g-2 mt-2">
                {sizes
                  .filter((size) => String(size.id) !== String(distributionTargetId))
                  .map((size) => {
                    const available = getAvailableToContribute(size.id)

                    const contribution = Number(distributionDraft[size.id] || 0)

                    const maxContribution = getMaxContribution(size.id)

                    const remaining = Math.max(0, available - contribution)

                    const hasContribution = contribution > 0

                    return (
                      <div key={size.id} className="col-12 col-md-4">
                        <div
                          className="border rounded-3 px-3 py-2"
                          style={{
                            borderColor: hasContribution ? '#24247f' : '#E2E8F0',
                            backgroundColor: hasContribution ? '#f9fbff' : '#FFFFFF',
                          }}
                        >
                          <div className="d-flex align-items-center justify-content-between mb-2">
                            <div
                              className="fw-bold font-montserrat"
                              style={{
                                fontSize: '0.78rem',
                              }}
                            >
                              TALLA {size.name}
                            </div>

                            <div className="d-flex align-items-center gap-1">
                              <span
                                className="font-poppins"
                                style={{ fontSize: '0.66rem', color: '#64748B' }}
                              >
                                DISP.
                              </span>

                              <span
                                className="fw-bold font-inter"
                                style={{ fontSize: '0.82rem', color: '#24247F' }}
                              >
                                {available}
                              </span>
                            </div>
                          </div>

                          <div className="d-flex align-items-center gap-2">
                            <div className="flex-grow-1">
                              <div
                                className="font-poppins mb-1"
                                style={{
                                  fontSize: '0.65rem',
                                  color: '#64748B',
                                }}
                              >
                                APORTAR
                              </div>

                              <CFormInput
                                type="number"
                                min={0}
                                max={maxContribution}
                                step={1}
                                value={
                                  focusedInput === `source-${size.id}` && contribution === 0
                                    ? ''
                                    : contribution
                                }
                                className="font-inter text-center shadow-none"
                                style={{
                                  height: '30px',
                                  fontSize: '0.78rem',
                                  borderColor: hasContribution ? '#24247f' : '#CBD5E1',
                                }}
                                onFocus={() => setFocusedInput(`source-${size.id}`)}
                                onBlur={() => setFocusedInput(null)}
                                onKeyDown={(e) => {
                                  if (['e', 'E', '+', '-', '.', ','].includes(e.key)) {
                                    e.preventDefault()
                                  }
                                }}
                                onChange={(e) => handleDistributionChange(size.id, e.target.value)}
                                disabled={available === 0}
                              />
                            </div>

                            <div
                              className="font-inter"
                              style={{
                                color: '#94A3B8',
                                fontSize: '1rem',
                                marginTop: '18px',
                              }}
                            >
                              →
                            </div>

                            <div
                              className="text-center"
                              style={{
                                minWidth: '58px',
                              }}
                            >
                              <div
                                className="font-poppins"
                                style={{
                                  fontSize: '0.65rem',
                                  color: '#64748B',
                                }}
                              >
                                RESTA
                              </div>

                              <div
                                className="fw-bold font-inter"
                                style={{
                                  fontSize: '0.85rem',
                                  color: hasContribution ? '#198754' : '#64748B',
                                }}
                              >
                                {remaining}
                              </div>
                            </div>
                          </div>
                        </div>
                      </div>
                    )
                  })}
              </div>
              <div
                className="mt-4 rounded-3 px-3 py-3 d-flex align-items-center justify-content-between"
                style={{
                  backgroundColor: distributionPending === 0 ? '#F0FDF4' : '#FFF7ED',
                  border: distributionPending === 0 ? '1px solid #BBF7D0' : '1px solid #FED7AA',
                }}
              >
                <div>
                  <div
                    className="font-inter fw-semibold"
                    style={{
                      fontSize: '0.8rem',
                    }}
                  >
                    {distributionPending === 0
                      ? 'Distribución completa'
                      : 'Unidades por distribuir'}
                  </div>

                  {distributionPending === 0 && (
                    <div
                      className="text-muted font-poppins mt-1"
                      style={{
                        fontSize: '0.7rem',
                      }}
                    >
                      Puedes guardar esta distribución.
                    </div>
                  )}
                </div>

                <strong
                  className="font-inter"
                  style={{
                    fontSize: '1rem',
                    color: distributionPending === 0 ? '#198754' : '#C2410C',
                  }}
                >
                  {distributionDraftTotal} / {distributionTargetShortage}
                </strong>
              </div>
            </>
          )}
        </CModalBody>
        <CModalFooter className="mt-2">
          <CButton color="secondary" size="sm" onClick={closeDistributionModal}>
            Cancelar
          </CButton>
          <CButton
            size="sm"
            className="text-white d-flex align-items-center gap-2"
            style={{
              backgroundColor: '#24247F',
              border: 'none',
            }}
            disabled={distributionPending !== 0}
            onClick={saveDistribution}
          >
            <Save size={16} />
            Guardar
          </CButton>
        </CModalFooter>
      </CModal>
    </>
  )
}

export default UnitTransferSection
