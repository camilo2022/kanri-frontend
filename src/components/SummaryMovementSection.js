import React, { useState } from 'react'
import {
  CFormInput,
  CButton,
  CModal,
  CModalHeader,
  CModalTitle,
  CModalBody,
  CModalFooter,
  CTooltip,
} from '@coreui/react'
import {
  TrendingDown,
  X,
  Check,
  TrendingUp,
  Ban,
  ChevronDown,
  ChevronRight,
  Clock3,
  CircleCheck,
  CircleX,
  Ban as BanIcon,
  ArrowDownToLine,
  List,
  TextAlignJustify,
  LoaderCircle,
} from 'lucide-react'
import { thStyle, thStyleGroup } from '@/components/StyleManagementCollection'
import Swal from 'sweetalert2'
import { Toast } from '@/components/Toast'
import { useSelector } from 'react-redux'

export const SummaryMovementSection = ({
  movement,
  sizes,
  approve,
  decline,
  cancel,
  status_details,
}) => {
  const user_active = useSelector((state) => state.user)

  console.log(user_active)
  const [focusedInput, setFocusedInput] = useState(null)
  const [expandedGroups, setExpandedGroups] = useState([])
  const [editedQuantities, setEditedQuantities] = useState({})
  const [bulkActionLoading, setBulkActionLoading] = useState(null)

  const toggleStatus = (groupKey) => {
    setExpandedGroups((current) =>
      current.includes(groupKey)
        ? current.filter((key) => key !== groupKey)
        : [...current, groupKey],
    )
  }

  const getGroups = (movementDetails = []) => {
    const groups = movementDetails.reduce((acc, item) => {
      const status = item.status || 'Pendiente'

      if (!acc[status]) {
        acc[status] = []
      }

      acc[status].push(item)

      return acc
    }, {})

    return status_details
      .filter((status) => groups[status]?.length > 0)
      .map((status) => ({
        status,
        items: groups[status],
      }))
  }

  const orderedInputGroups = getGroups(movement.movement_details_input).map((group) => ({
    ...group,
    key: `input-${group.status}`,
  }))

  const orderedOutputGroups = getGroups(movement.movement_details_output).map((group) => ({
    ...group,
    key: `output-${group.status}`,
  }))

  const getProcessClass = (status) => {
    switch (status) {
      case 'Aprobado':
        return 'process-approved'

      case 'Rechazado':
        return 'process-declined'

      case 'Cancelado':
        return 'process-canceled'

      default:
        return 'process-pending'
    }
  }

  const getStatusConfig = (status) => {
    switch (status) {
      case 'Pendiente':
        return {
          icon: Clock3,
          color: '#eab308',
          background: '#FFFCF0',
          border: '#F0D875',
          label: 'Pendiente',
        }

      case 'Aprobado':
        return {
          icon: CircleCheck,
          color: '#16A34A',
          background: '#F8FCF9',
          border: '#D7F0DE',
          label: 'Aprobado',
        }

      case 'Rechazado':
        return {
          icon: CircleX,
          color: '#DC2626',
          background: '#FFF9F9',
          border: '#F4D6D6',
          label: 'Rechazado',
        }

      case 'Cancelado':
        return {
          icon: BanIcon,
          color: '#f97316',
          background: '#FFF8F2',
          border: '#F6C9A8',
          label: 'Cancelado',
        }

      default:
        return {
          icon: Clock3,
          color: '#64748B',
          background: '#F8FAFC',
          border: '#E2E8F0',
          label: status,
        }
    }
  }

  const handleConfirmDecline = (item) => {
    const originReference = `${item.model?.production_order_detail?.model?.code || '-'}-${
      item.model?.production_order_detail?.production_order?.cut || '-'
    } | ${item.model?.production_order_detail?.destination || '-'}`

    const destinationReference = `${item.movement?.production_order_detail?.model?.code || '-'}-${
      item.movement?.production_order_detail?.production_order?.cut || '-'
    } | ${item.movement?.production_order_detail?.destination || '-'}`

    Swal.fire({
      title: 'Rechazar traslado',
      html: `
        <div style="font-size:14px">
          ${
            item.model.production_order_detail_id !== item.movement.production_order_detail_id
              ? `
              El traslado desde el proceso
              <strong>${item.model.model.name}</strong> de la referencia
              <strong>${originReference}</strong> hacia el proceso
              <strong>${item.movement.model.name}</strong> de la referencia
              <strong>${destinationReference}</strong>
              será marcado como <strong>RECHAZADO</strong>.
            `
              : `
              El traslado desde el proceso
              <strong>${item.model.model.name}</strong> hacia el proceso
              <strong>${item.movement.model.name}</strong>
              será marcado como <strong>RECHAZADO</strong>.
            `
          }

        <div style="margin-top:12px; text-align:left;">
          <label
            for="decline-observation"
            style="display:block; font-size:13px; font-weight:600; color:#334155; margin-bottom:6px;"
          >
            Observación
            <span style="font-weight:400; color:#64748B;">(Opcional)</span>
          </label>

          <textarea
            id="decline-observation"
            class="swal2-textarea"
            placeholder="Escribe una observación sobre el rechazo..."
            maxlength="500"
            style="display:block; width:100%; box-sizing:border-box; margin:0; height:90px; resize:vertical; font-size:13px; border:1px solid #CBD5E1; border-radius:6px; padding:10px; box-shadow:none; text-transform:uppercase;"
          ></textarea>

          <div style="font-size:11px; color:#94A3B8; text-align:right; margin-top:4px;">
            Máximo 500 caracteres
          </div>
        </div>

        <div style="margin-top:10px; font-weight:600;">
         ¿Deseas rechazar este traslado?
        </div>

        </div>
      `,
      icon: 'warning',
      showCancelButton: true,
      confirmButtonColor: '#3085d6',
      cancelButtonColor: '#d33',
      confirmButtonText: 'Sí, rechazar',
      cancelButtonText: 'Cancelar',
      focusConfirm: false,
      preConfirm: () => {
        const observation = document
          .getElementById('decline-observation')
          ?.value.trim()
          .toUpperCase()

        return {
          observation: observation || null,
        }
      },
    }).then(async (result) => {
      if (result.isConfirmed) {
        try {
          const response = await decline({
            movement_origin_id: item.movement_id,
            movement_detail_id: item.id,
            origin: {
              production_order_detail_id: item.model.production_order_detail_id,
              process: {
                model_type: item.model.model_type,
                model_id: item.model.model_id,
              },
            },
            destination: {
              production_order_detail_id: item.movement.production_order_detail_id,
              process: {
                model_type: item.movement.model_type,
                model_id: item.movement.model_id,
              },
            },
            quantities: [
              ...item.movement_detail_quantities.map((quantity) => ({
                id: quantity.id ?? null,
                size_id: quantity.size_id ?? null,
                quantity: quantity.quantity ?? null,
              })),
            ],
            redistributions: [],
            observation: result.value?.observation ?? null,
            status: 'Rechazado',
          })

          Toast.fire({
            icon: 'success',
            title: response.message || 'Traslado rechazado correctamente',
          })

          console.log(item)
        } catch (error) {
          console.error('Error al realizar el traslado:', error)

          Toast.fire({
            icon: 'error',
            title: error.response?.data?.message || 'No fue posible realizar el traslado',
          })
        }
      } else {
        Toast.fire({
          icon: 'error',
          title: 'Acción cancelada',
        })
      }
    })
  }

  const handleConfirmApprove = (item) => {
    const originReference = `${item.model?.production_order_detail?.model?.code || '-'}-${
      item.model?.production_order_detail?.production_order?.cut || '-'
    } | ${item.model?.production_order_detail?.destination || '-'}`

    const destinationReference = `${item.movement?.production_order_detail?.model?.code || '-'}-${
      item.movement?.production_order_detail?.production_order?.cut || '-'
    } | ${item.movement?.production_order_detail?.destination || '-'}`

    Swal.fire({
      title: 'Aprobar traslado',
      html: `
      <div style="font-size:14px">
        ${
          item.model.production_order_detail_id !== item.movement.production_order_detail_id
            ? `
              El traslado desde el proceso
              <strong>${item.model.model.name}</strong> de la referencia
              <strong>${originReference}</strong> hacia el proceso
              <strong>${item.movement.model.name}</strong> de la referencia
              <strong>${destinationReference}</strong>
              será marcado como <strong>APROBADO</strong>.
            `
            : `
              El traslado desde el proceso
              <strong>${item.model.model.name}</strong> hacia el proceso
              <strong>${item.movement.model.name}</strong>
              será marcado como <strong>APROBADO</strong>.
            `
        }
        <br/>
        <br/>
        <strong>¿Deseas aprobar este traslado?</strong>
      </div>
    `,
      icon: 'question',
      showCancelButton: true,
      confirmButtonColor: '#16a34a',
      cancelButtonColor: '#6c757d',
      confirmButtonText: 'Sí, aprobar',
      cancelButtonText: 'Cancelar',
    }).then(async (result) => {
      if (result.isConfirmed) {
        try {
          const quantities = Object.values(getEditedQuantities(item))
            .filter((quantity) => quantity.id !== null || quantity.quantity !== 0)
            .map((quantity) => ({
              id: quantity.id ?? null,
              size_id: quantity.size_id,
              quantity: Number(quantity.quantity || 0),
            }))

          const response = await approve({
            movement_origin_id: item.movement_id,
            movement_detail_id: item.id,
            origin: {
              production_order_detail_id: item.model.production_order_detail_id,
              process: {
                model_type: item.model.model_type,
                model_id: item.model.model_id,
              },
            },
            destination: {
              production_order_detail_id: item.movement.production_order_detail_id,
              process: {
                model_type: item.movement.model_type,
                model_id: item.movement.model_id,
              },
            },
            quantities,
            redistributions: [],
            status: 'Aprobado',
          })

          Toast.fire({
            icon: 'success',
            title: response.message || 'Traslado aprobado correctamente',
          })
        } catch (error) {
          console.error('Error al aprobar el traslado:', error)

          Toast.fire({
            icon: 'error',
            title:
              error.response?.data?.message ||
              `No fue posible aprobar el traslado. ${Object.values(error.errors || {}).map((item) => item)} `,
          })
        }
      } else {
        Toast.fire({
          icon: 'error',
          title: 'Aprobación cancelada',
        })
      }
    })
  }

  const handleConfirmCancel = (item) => {
    const originReference = `${item.model?.production_order_detail?.model?.code || '-'}-${
      item.model?.production_order_detail?.production_order?.cut || '-'
    } | ${item.model?.production_order_detail?.destination || '-'}`

    const destinationReference = `${item.movement?.production_order_detail?.model?.code || '-'}-${
      item.movement?.production_order_detail?.production_order?.cut || '-'
    } | ${item.movement?.production_order_detail?.destination || '-'}`

    Swal.fire({
      title: 'Cancelar traslado',
      html: `
      <div style="font-size:14px">
      ${
        item.model.production_order_detail_id !== item.movement.production_order_detail_id
          ? `
              El traslado desde el proceso
              <strong>${item.model.model.name}</strong> de la referencia
              <strong>${originReference}</strong> hacia el proceso
              <strong>${item.movement.model.name}</strong> de la referencia
              <strong>${destinationReference}</strong>
              será marcado como <strong>CANCELADO</strong>.
            `
          : `
              El traslado desde el proceso
              <strong>${item.model.model.name}</strong> hacia el proceso
              <strong>${item.movement.model.name}</strong>
              será marcado como <strong>CANCELADO</strong>.
            `
      }

      <div style="margin-top:12px; text-align:left;">
          <label
            for="cancel-observation"
            style="display:block; font-size:13px; font-weight:600; color:#334155; margin-bottom:6px;"
          >
            Observación
            <span style="font-weight:400; color:#64748B;">(Opcional)</span>
          </label>

          <textarea
            id="cancel-observation"
            class="swal2-textarea"
            placeholder="Escribe una observación sobre la cancelación..."
            maxlength="500"
            style="display:block; width:100%; box-sizing:border-box; margin:0; height:90px; resize:vertical; font-size:13px; border:1px solid #CBD5E1; border-radius:6px; padding:10px; box-shadow:none; text-transform:uppercase;"
          ></textarea>

          <div style="font-size:11px; color:#94A3B8; text-align:right; margin-top:4px;">
            Máximo 500 caracteres
          </div>
        </div>

        <div style="margin-top:10px; font-weight:600;">
         ¿Deseas cancelar este traslado?
        </div>
      </div>
    `,
      icon: 'warning',
      showCancelButton: true,
      confirmButtonColor: '#dc2626',
      cancelButtonColor: '#6c757d',
      confirmButtonText: 'Sí, cancelar',
      cancelButtonText: 'Volver',
      focusConfirm: false,
      preConfirm: () => {
        const observation = document
          .getElementById('cancel-observation')
          ?.value.trim()
          .toUpperCase()

        return {
          observation: observation || null,
        }
      },
    }).then(async (result) => {
      if (result.isConfirmed) {
        try {
          const response = await cancel({
            movement_origin_id: item.model_id,
            movement_detail_id: item.id,
            origin: {
              production_order_detail_id: item.model.production_order_detail_id,
              process: {
                model_type: item.model.model_type,
                model_id: item.model.model_id,
              },
            },
            destination: {
              production_order_detail_id: item.movement.production_order_detail_id,
              process: {
                model_type: item.movement.model_type,
                model_id: item.movement.model_id,
              },
            },
            quantities: [
              ...item.movement_detail_quantities.map((quantity) => ({
                id: quantity.id ?? null,
                size_id: quantity.size_id ?? null,
                quantity: quantity.quantity ?? null,
              })),
            ],
            redistributions: [],
            observation: result.value?.observation ?? null,
            status: 'Cancelado',
          })

          Toast.fire({
            icon: 'success',
            title: response.message || 'Traslado cancelado correctamente',
          })

          console.log(item)
        } catch (error) {
          console.error('Error al cancelar el traslado:', error)

          Toast.fire({
            icon: 'error',
            title: error.response?.data?.message || 'No fue posible cancelar el traslado',
          })
        }
      } else {
        Toast.fire({
          icon: 'error',
          title: 'Cancelación anulada',
        })
      }
    })
  }

  const handleConfirmAllDecline = (items) => {
    Swal.fire({
      title: 'Rechazar Traslados',
      html: `
        <div style="font-size:14px; text-align:center;">
          <p style="margin:0 0 12px;">
            Estás a punto de rechazar
            <strong style="color:#DC2626;">${items.length} ${
              items.length === 1 ? 'TRASLADO' : 'TRASLADOS'
            }</strong>
            pendientes.
          </p>

          <p style="margin:0 0 16px;">
            Esta acción cambiará el estado de los traslados seleccionados a
            <strong>RECHAZADO</strong>.
          </p>

          <div style="margin-top:16px; font-weight:600;">
            ¿Deseas continuar con el rechazo masivo?
          </div>
        </div>
      `,
      icon: 'warning',
      showCancelButton: true,
      confirmButtonColor: '#3085d6',
      cancelButtonColor: '#d33',
      confirmButtonText: 'Sí, rechazar',
      cancelButtonText: 'Cancelar',
    }).then(async (result) => {
      if (result.isConfirmed) {
        if (bulkActionLoading) return

        setBulkActionLoading('decline')

        try {
          let successful = 0
          const failed = []

          for (const item of items) {
            try {
              const response = await decline({
                movement_origin_id: item.movement_id,
                movement_detail_id: item.id,
                origin: {
                  production_order_detail_id: item.model?.production_order_detail_id,
                  process: {
                    model_type: item.model?.model_type,
                    model_id: item.model?.model_id,
                  },
                },
                destination: {
                  production_order_detail_id: item.movement?.production_order_detail_id,
                  process: {
                    model_type: item.movement?.model_type,
                    model_id: item.movement?.model_id,
                  },
                },
                quantities: (item.movement_detail_quantities ?? []).map((quantity) => ({
                  id: quantity.id ?? null,
                  size_id: quantity.size_id ?? null,
                  quantity: quantity.quantity ?? null,
                })),
                redistributions: [],
                status: 'Rechazado',
              })

              successful++
            } catch (error) {
              console.error(`Error al rechazar el traslado ${item.id}:`, error)
              failed.push(item.id)
            }
          }

          if (successful > 0 && failed.length === 0) {
            Toast.fire({
              icon: 'success',
              title: `${successful} ${
                successful === 1 ? 'traslado rechazado' : 'traslados rechazados'
              } correctamente`,
            })
          } else if (successful > 0) {
            Toast.fire({
              icon: 'warning',
              title: `${successful} rechazados y ${failed.length} con error`,
            })
          } else {
            Toast.fire({
              icon: 'error',
              title: 'No fue posible rechazar los traslados',
            })
          }
        } catch (error) {
          console.error('Error al realizar el traslado:', error)

          Toast.fire({
            icon: 'error',
            title: error.response?.data?.message || 'No fue posible realizar el rechazo masivo',
          })
        } finally {
          setBulkActionLoading(null)
        }
      } else {
        Toast.fire({
          icon: 'error',
          title: 'Acción cancelada',
        })
      }
    })
  }

  const handleConfirmAllApprove = (items) => {
    Swal.fire({
      title: 'Aprobar Traslados',
      html: `
        <div style="font-size:14px; text-align:center;">
          <p style="margin:0 0 12px;">
            Estás a punto de aprobar
            <strong style="color:#DC2626;">${items.length} ${
              items.length === 1 ? 'TRASLADO' : 'TRASLADOS'
            }</strong>
            pendientes.
          </p>

          <p style="margin:0 0 16px;">
            Esta acción cambiará el estado de los traslados seleccionados a
            <strong>APROBADO</strong>.
          </p>

          <div style="margin-top:16px; font-weight:600;">
            ¿Deseas continuar con el aprobado masivo?
          </div>
        </div>
      `,
      icon: 'warning',
      showCancelButton: true,
      confirmButtonColor: '#16a34a',
      cancelButtonColor: '#6c757d',
      confirmButtonText: 'Sí, aprobar',
      cancelButtonText: 'Cancelar',
    }).then(async (result) => {
      if (result.isConfirmed) {
        if (bulkActionLoading) return
        setBulkActionLoading('approve')

        try {
          let successful = 0
          const failed = []

          for (const item of items) {
            try {
              const quantities = Object.values(getEditedQuantities(item))
                .filter((quantity) => quantity.id !== null || quantity.quantity !== 0)
                .map((quantity) => ({
                  id: quantity.id ?? null,
                  size_id: quantity.size_id,
                  quantity: Number(quantity.quantity || 0),
                }))

              const response = await approve({
                movement_origin_id: item.movement_id,
                movement_detail_id: item.id,
                origin: {
                  production_order_detail_id: item.model?.production_order_detail_id,
                  process: {
                    model_type: item.model?.model_type,
                    model_id: item.model?.model_id,
                  },
                },
                destination: {
                  production_order_detail_id: item.movement?.production_order_detail_id,
                  process: {
                    model_type: item.movement?.model_type,
                    model_id: item.movement?.model_id,
                  },
                },
                quantities,
                redistributions: [],
                status: 'Aprobado',
              })

              successful++
            } catch (error) {
              console.error(`Error al aprobar el traslado ${item.id}:`, error)
              failed.push(item.id)
            }
          }

          if (successful > 0 && failed.length === 0) {
            Toast.fire({
              icon: 'success',
              title: `${successful} ${
                successful === 1 ? 'traslado aprobado' : 'traslados aprobados'
              } correctamente`,
            })
          } else if (successful > 0) {
            Toast.fire({
              icon: 'warning',
              title: `${successful} aprobados y ${failed.length} con error`,
            })
          } else {
            Toast.fire({
              icon: 'error',
              title: 'No fue posible aprobar los traslados',
            })
          }
        } catch (error) {
          console.error('Error al realizar el traslado:', error)

          Toast.fire({
            icon: 'error',
            title: error.response?.data?.message || 'No fue posible realizar el aprobado masivo',
          })
        } finally {
          setBulkActionLoading(null)
        }
      } else {
        Toast.fire({
          icon: 'error',
          title: 'Acción cancelada',
        })
      }
    })
  }

  const handleConfirmAllCancel = (items) => {
    Swal.fire({
      title: 'Cancelar Traslados',
      html: `
        <div style="font-size:14px; text-align:center;">
          <p style="margin:0 0 12px;">
            Estás a punto de cancelar
            <strong style="color:#DC2626;">${items.length} ${
              items.length === 1 ? 'TRASLADO' : 'TRASLADOS'
            }</strong>
            pendientes.
          </p>

          <p style="margin:0 0 16px;">
            Esta acción cambiará el estado de los traslados pendientes a
            <strong>CANCELADO</strong>.
          </p>

          <div style="margin-top:16px; font-weight:600;">
            ¿Deseas continuar con el cancelado masivo?
          </div>
        </div>
      `,
      icon: 'warning',
      showCancelButton: true,
      confirmButtonColor: '#dc2626',
      cancelButtonColor: '#6c757d',
      confirmButtonText: 'Sí, cancelar',
      cancelButtonText: 'Cancelar',
    }).then(async (result) => {
      if (result.isConfirmed) {
        if (bulkActionLoading) return
        setBulkActionLoading('cancel')

        try {
          let successful = 0
          const failed = []

          for (const item of items) {
            try {
              const response = await cancel({
                movement_origin_id: item.model_id,
                movement_detail_id: item.id,
                origin: {
                  production_order_detail_id: item.model?.production_order_detail_id,
                  process: {
                    model_type: item.model?.model_type,
                    model_id: item.model?.model_id,
                  },
                },
                destination: {
                  production_order_detail_id: item.movement?.production_order_detail_id,
                  process: {
                    model_type: item.movement?.model_type,
                    model_id: item.movement?.model_id,
                  },
                },
                quantities: (item.movement_detail_quantities ?? []).map((quantity) => ({
                  id: quantity.id ?? null,
                  size_id: quantity.size_id ?? null,
                  quantity: quantity.quantity ?? null,
                })),
                redistributions: [],
                status: 'Cancelado',
              })

              successful++
            } catch (error) {
              console.error(`Error al cancelar el traslado ${item.id}:`, error)
              failed.push(item.id)
            }
          }

          if (successful > 0 && failed.length === 0) {
            Toast.fire({
              icon: 'success',
              title: `${successful} ${
                successful === 1 ? 'traslado cancelado' : 'traslados cancelados'
              } correctamente`,
            })
          } else if (successful > 0) {
            Toast.fire({
              icon: 'warning',
              title: `${successful} cancelados y ${failed.length} con error`,
            })
          } else {
            Toast.fire({
              icon: 'error',
              title: 'No fue posible cancelar los traslados',
            })
          }
        } catch (error) {
          console.error('Error al realizar el traslado:', error)

          Toast.fire({
            icon: 'error',
            title: error.response?.data?.message || 'No fue posible realizar el rechazo masivo',
          })
        } finally {
          setBulkActionLoading(null)
        }
      } else {
        Toast.fire({
          icon: 'error',
          title: 'Acción cancelada',
        })
      }
    })
  }

  const hasPendingInput = movement.movement_details_input.some(
    (item) => item.status === 'Pendiente',
  )

  const hasPendingOutput = movement.movement_details_output.some(
    (item) => item.status === 'Pendiente',
  )

  const getGroupTotals = (items) => {
    const totalsBySize = {}

    sizes.forEach((size) => {
      totalsBySize[size.id] = 0
    })

    let total = 0

    items.forEach((item) => {
      ;(item.movement_detail_quantities || []).forEach((quantity) => {
        const value = Number(quantity.quantity || 0)

        if (totalsBySize[quantity.size_id] !== undefined) {
          totalsBySize[quantity.size_id] += value
        }

        total += value
      })
    })

    return {
      totalsBySize,
      total,
    }
  }

  const getOriginalQuantities = (movementDetail) => {
    return sizes.reduce((acc, size) => {
      const quantity = movementDetail.movement_detail_quantities?.find(
        (item) => Number(item.size_id) === Number(size.id),
      )

      acc[size.id] = {
        id: quantity?.id ?? null,
        size_id: quantity?.size_id ?? size.id,
        quantity: Number(quantity?.quantity ?? 0),
      }

      return acc
    }, {})
  }

  const getEditedQuantities = (movementDetail) => {
    return editedQuantities[movementDetail.id] ?? getOriginalQuantities(movementDetail)
  }

  const getEditedTotal = (movementDetail) => {
    return Object.values(getEditedQuantities(movementDetail)).reduce(
      (total, item) => total + Number(item.quantity ?? 0),
      0,
    )
  }

  const handleQuantityChange = (movementDetail, sizeId, value) => {
    if (value !== '' && !/^\d+$/.test(value)) {
      return
    }

    const numericValue = value === '' ? 0 : Number(value)

    setEditedQuantities((current) => {
      const currentQuantities = current[movementDetail.id] ?? getOriginalQuantities(movementDetail)

      const allowedValue = Math.min(
        numericValue,
        getOriginalQuantities(movementDetail)?.[sizeId]?.quantity,
      )

      return {
        ...current,
        [movementDetail.id]: {
          ...currentQuantities,
          [sizeId]: {
            ...currentQuantities[sizeId],
            id: currentQuantities[sizeId]?.id ?? null,
            size_id: Number(sizeId),
            quantity: allowedValue,
          },
        },
      }
    })
  }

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
              <TrendingDown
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
              MOVIMIENTOS DE INGRESO
            </span>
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
                    minWidth: '140px',
                  }}
                >
                  MARCA
                </th>

                <th
                  rowSpan={2}
                  className="text-center align-middle"
                  style={{
                    ...thStyle,
                    minWidth: '140px',
                  }}
                >
                  COLECCIÓN
                </th>

                <th
                  rowSpan={2}
                  className="text-center align-middle"
                  style={{
                    ...thStyle,
                    minWidth: '140px',
                  }}
                >
                  DESTINO
                </th>

                <th
                  rowSpan={2}
                  className="text-center align-middle"
                  style={{
                    ...thStyle,
                    minWidth: '140px',
                  }}
                >
                  REFERENCIA
                </th>

                <th
                  rowSpan={2}
                  className="text-center align-middle"
                  style={{
                    ...thStyle,
                    minWidth: '140px',
                  }}
                >
                  PROCESO
                </th>

                <th
                  colSpan={2}
                  className="text-center align-middle"
                  style={{
                    ...thStyleGroup,
                  }}
                >
                  INGRESO
                </th>

                <th
                  colSpan={2}
                  className="text-center align-middle"
                  style={{
                    ...thStyleGroup,
                  }}
                >
                  SALIDA
                </th>

                <th
                  rowSpan={2}
                  className="text-center align-middle"
                  style={{
                    ...thStyle,
                    minWidth: '250px',
                  }}
                >
                  OBSERVACIÓN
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

                {expandedGroups.some((item) => item.startsWith('input')) && (
                  <th
                    rowSpan={2}
                    className="text-center align-middle"
                    style={{
                      ...thStyle,
                      minWidth: '120px',
                    }}
                  >
                    ESTADO
                  </th>
                )}

                {hasPendingInput && (
                  <th
                    rowSpan={2}
                    className="text-center align-middle"
                    style={{
                      ...thStyle,
                      minWidth: '120px',
                    }}
                  >
                    ACCIONES
                  </th>
                )}
              </tr>

              <tr className="font-poppins">
                <th
                  className="text-center align-middle"
                  style={{
                    ...thStyleGroup,
                    minWidth: '160px',
                  }}
                >
                  USUARIO
                </th>

                <th
                  className="text-center align-middle"
                  style={{
                    ...thStyleGroup,
                    minWidth: '100px',
                  }}
                >
                  FECHA
                </th>

                <th
                  className="text-center align-middle"
                  style={{
                    ...thStyleGroup,
                    minWidth: '150px',
                  }}
                >
                  USUARIO
                </th>

                <th
                  className="text-center align-middle"
                  style={{
                    ...thStyleGroup,
                    minWidth: '100px',
                  }}
                >
                  FECHA
                </th>

                {sizes.map((size) => {
                  return (
                    <th
                      key={size.id}
                      className="text-center"
                      style={{
                        ...thStyleGroup,
                        minWidth: '60px',
                      }}
                    >
                      <div className="d-flex align-items-center justify-content-center gap-1">
                        <span>{size.name}</span>
                      </div>
                    </th>
                  )
                })}
              </tr>
            </thead>
            <tbody className="font-inter">
              {orderedInputGroups.map(({ status, items, key }) => {
                const isExpanded = expandedGroups.includes(key)
                const config = getStatusConfig(status)
                const StatusIcon = config.icon

                const { totalsBySize, total } = getGroupTotals(items)

                return (
                  <React.Fragment key={key}>
                    <tr
                      onClick={() => toggleStatus(key)}
                      style={{
                        cursor: 'pointer',
                        backgroundColor: config.background,
                      }}
                    >
                      <td
                        colSpan={10}
                        className="align-middle"
                        style={{
                          padding: '9px 12px',
                          backgroundColor: config.background,
                          borderBottom: !isExpanded
                            ? `1px solid ${config.border}`
                            : `1px solid rgba(243, 244, 247)`,
                          borderLeft: `3px solid ${config.color}`,
                        }}
                      >
                        <div className="d-flex align-items-center">
                          <div
                            className="d-flex align-items-center justify-content-center me-2"
                            style={{
                              width: '26px',
                              height: '26px',
                              borderRadius: '6px',
                              backgroundColor: '#FFFFFF',
                              border: `1px solid ${config.border}`,
                              color: config.color,
                              flexShrink: 0,
                            }}
                          >
                            {isExpanded ? (
                              <ChevronDown size={15} strokeWidth={2.2} />
                            ) : (
                              <ChevronRight size={15} strokeWidth={2.2} />
                            )}
                          </div>

                          <div
                            className="d-flex align-items-center justify-content-center me-2"
                            style={{
                              width: '30px',
                              height: '30px',
                              borderRadius: '50%',
                              backgroundColor: '#FFFFFF',
                              color: config.color,
                              border: `1px solid ${config.border}`,
                              flexShrink: 0,
                            }}
                          >
                            <StatusIcon size={16} strokeWidth={2.2} />
                          </div>

                          <div>
                            <div
                              style={{
                                color: '#334155',
                                fontSize: '0.78rem',
                                fontWeight: 700,
                                letterSpacing: '0.02em',
                              }}
                            >
                              TOTAL {config.label.toUpperCase()}
                            </div>

                            <div
                              style={{
                                color: '#94A3B8',
                                fontSize: '0.70rem',
                                marginTop: '1px',
                              }}
                            >
                              {items.length} {items.length === 1 ? 'movimiento' : 'movimientos'}
                            </div>
                          </div>
                        </div>
                      </td>

                      {sizes.map((size) => (
                        <td
                          key={size.id}
                          className="text-center align-middle"
                          style={{
                            padding: '8px 6px',
                            backgroundColor: config.background,
                            borderBottom: !isExpanded
                              ? `1px solid ${config.border}`
                              : `1px solid rgba(243, 244, 247)`,
                            borderLeft: '1px solid rgba(255,255,255,0.7)',
                            color: '#334155',
                            fontSize: '0.84rem',
                            fontWeight: 700,
                          }}
                        >
                          {totalsBySize[size.id]?.toLocaleString('es-CO') || 0}
                        </td>
                      ))}

                      <td
                        className="text-center align-middle"
                        style={{
                          padding: '8px',
                          backgroundColor: config.background,
                          borderBottom: !isExpanded
                            ? `1px solid ${config.border}`
                            : `1px solid rgba(243, 244, 247)`,
                          borderLeft: '1px solid rgba(255,255,255,0.7)',
                          color: '#1E293B',
                          fontSize: '0.88rem',
                          fontWeight: 700,
                        }}
                      >
                        {total.toLocaleString('es-CO')}
                      </td>

                      {expandedGroups.some((item) => item.startsWith('input')) > 0 && (
                        <td
                          className="align-middle"
                          style={{
                            padding: '9px 12px',
                            backgroundColor: config.background,
                            borderBottom: !isExpanded
                              ? `1px solid ${config.border}`
                              : `1px solid rgba(243, 244, 247)`,
                          }}
                        ></td>
                      )}

                      {hasPendingInput && (
                        <td
                          className="align-middle"
                          style={{
                            padding: '9px 12px',
                            backgroundColor: config.background,
                            borderBottom: !isExpanded
                              ? `1px solid ${config.border}`
                              : `1px solid rgba(243, 244, 247)`,
                            borderLeft: '1px solid rgba(255,255,255,0.7)',
                          }}
                        >
                          {status === 'Pendiente' && (
                            <div className="d-flex gap-2 justify-content-center">
                              <CTooltip
                                content="Rechazar Todo"
                                placement="top"
                                className="font-inter"
                              >
                                <button
                                  className="action-btn delete-btn"
                                  onClick={(event) => {
                                    event.stopPropagation()
                                    handleConfirmAllDecline(items)
                                  }}
                                  disabled={
                                    bulkActionLoading !== null ||
                                    !(user_active?.permissions ?? []).some(
                                      (p) => p.name === 'movements.decline',
                                    ) ||
                                    !(user_active?.processes ?? []).some(
                                      (p) => p.id === movement?.model_id,
                                    )
                                  }
                                >
                                  {bulkActionLoading === 'decline' ? (
                                    <LoaderCircle size={18} className="spinner-icon" />
                                  ) : (
                                    <span className="position-relative d-inline-flex">
                                      <TextAlignJustify size={18} strokeWidth={2.2} />
                                      <X
                                        size={11}
                                        strokeWidth={3}
                                        className="position-absolute"
                                        style={{ right: -4, bottom: -3, background: '#fef2f2' }}
                                      />
                                    </span>
                                  )}
                                </button>
                              </CTooltip>

                              <CTooltip
                                content="Aprobar Todo"
                                placement="top"
                                className="font-inter"
                              >
                                <button
                                  className="action-btn restore-btn"
                                  onClick={(event) => {
                                    event.stopPropagation()
                                    handleConfirmAllApprove(items)
                                  }}
                                  disabled={
                                    bulkActionLoading !== null ||
                                    !(user_active?.permissions ?? []).some(
                                      (p) => p.name === 'movements.approve',
                                    ) ||
                                    !(user_active?.processes ?? []).some(
                                      (p) => p.id === movement?.model_id,
                                    )
                                  }
                                >
                                  {bulkActionLoading === 'approve' ? (
                                    <LoaderCircle size={18} className="spinner-icon" />
                                  ) : (
                                    <span className="position-relative d-inline-flex">
                                      <TextAlignJustify size={18} strokeWidth={2.2} />
                                      <Check
                                        size={11}
                                        strokeWidth={3}
                                        className="position-absolute"
                                        style={{ right: -4, bottom: -3, background: '#f0fdf4' }}
                                      />
                                    </span>
                                  )}
                                </button>
                              </CTooltip>
                            </div>
                          )}
                        </td>
                      )}
                    </tr>

                    {isExpanded &&
                      items.map((movement_detail) => (
                        <tr
                          key={movement_detail.id}
                          style={{
                            backgroundColor: '#FFFFFF',
                          }}
                        >
                          <td
                            className="py-2 px-2 text-center align-middle border-bottom-light"
                            style={{
                              fontSize: '0.875rem',
                              borderLeft: `3px solid ${config.color}`,
                            }}
                          >
                            {movement_detail.model?.production_order_detail?.model?.trademark
                              ?.name || '-'}
                          </td>

                          <td
                            className="py-2 px-2 text-center border-start border-end border-light align-middle"
                            style={{
                              fontSize: '0.875rem',
                            }}
                          >
                            {`${
                              movement_detail.model?.production_order_detail?.production_order
                                ?.technical_sheet?.collection?.settings?.code
                            }-${
                              movement_detail.model?.production_order_detail?.production_order
                                ?.technical_sheet?.collection?.name
                            }`}
                          </td>

                          <td
                            className="py-2 px-2 text-center border-end border-light align-middle"
                            style={{
                              fontSize: '0.875rem',
                            }}
                          >
                            {movement_detail.model?.production_order_detail?.destination || '-'}
                          </td>

                          <td
                            className="py-2 px-2 text-center border-end border-light align-middle"
                            style={{
                              fontSize: '0.875rem',
                            }}
                          >
                            {`${movement_detail.model?.production_order_detail?.model?.code}-${movement_detail.model?.production_order_detail?.production_order?.cut}`}
                          </td>

                          <td
                            className="py-2 px-2 text-center border-end border-light align-middle"
                            style={{
                              fontSize: '0.875rem',
                            }}
                          >
                            {movement_detail.model?.model?.name || '-'}
                          </td>

                          <td
                            className="py-2 px-2 text-center border-end border-light align-middle"
                            style={{
                              fontSize: '0.875rem',
                            }}
                          >
                            {movement_detail.user_created?.employee?.person
                              ? `${movement_detail.user_created.employee.person.names ?? ''} ${movement_detail.user_created.employee.person.last_names ?? ''}`
                              : '-'}
                          </td>

                          <td
                            className="py-2 px-2 text-center border-end border-light align-middle"
                            style={{
                              fontSize: '0.875rem',
                            }}
                          >
                            {movement_detail.created_at
                              ? (() => {
                                  const date = new Date(movement_detail.created_at)

                                  const formattedDate = date.toLocaleDateString('es-CO', {
                                    day: '2-digit',
                                    month: '2-digit',
                                    year: 'numeric',
                                  })

                                  const formattedTime = date.toLocaleTimeString('es-CO', {
                                    hour: 'numeric',
                                    minute: '2-digit',
                                    hour12: true,
                                  })

                                  return (
                                    <div className="d-flex flex-column align-items-center">
                                      <span>{formattedDate}</span>

                                      <span
                                        className="text-muted"
                                        style={{
                                          fontSize: '0.75rem',
                                        }}
                                      >
                                        {formattedTime}
                                      </span>
                                    </div>
                                  )
                                })()
                              : '-'}
                          </td>

                          <td
                            className="py-2 px-2 text-center border-end border-light align-middle"
                            style={{
                              fontSize: '0.875rem',
                            }}
                          >
                            {movement_detail.user_updated?.employee?.person
                              ? `${movement_detail.user_updated.employee.person.names ?? ''} ${movement_detail.user_updated.employee.person.last_names ?? ''}`
                              : '-'}
                          </td>

                          <td
                            className="py-2 px-2 text-center border-end border-light align-middle"
                            style={{
                              fontSize: '0.875rem',
                            }}
                          >
                            {movement_detail.updated_at
                              ? (() => {
                                  const date = new Date(movement_detail.updated_at)

                                  const formattedDate = date.toLocaleDateString('es-CO', {
                                    day: '2-digit',
                                    month: '2-digit',
                                    year: 'numeric',
                                  })

                                  const formattedTime = date.toLocaleTimeString('es-CO', {
                                    hour: 'numeric',
                                    minute: '2-digit',
                                    hour12: true,
                                  })

                                  return (
                                    <div className="d-flex flex-column align-items-center">
                                      <span>{formattedDate}</span>

                                      <span
                                        className="text-muted"
                                        style={{
                                          fontSize: '0.75rem',
                                        }}
                                      >
                                        {formattedTime}
                                      </span>
                                    </div>
                                  )
                                })()
                              : '-'}
                          </td>

                          <td
                            className="py-2 px-2 text-center border-end border-light align-middle"
                            style={{
                              fontSize: '0.8rem',
                            }}
                          >
                            {movement_detail.observation || '-'}
                          </td>

                          {sizes.map((size) => {
                            const isPending = movement_detail.status === 'Pendiente'
                            const currentQuantities = getEditedQuantities(movement_detail)
                            const currentOriginals = getOriginalQuantities(movement_detail)
                            const currentOriginal = currentOriginals[size.id]?.quantity ?? 0

                            const currentValue = currentQuantities[size.id]?.quantity ?? 0

                            return (
                              <td
                                key={size.id}
                                className="py-2 px-2 text-center border-end border-light align-middle"
                                style={{ minWidth: isPending ? 82 : 60, fontSize: '0.875rem' }}
                              >
                                {isPending ? (
                                  <CFormInput
                                    type="number"
                                    size="sm"
                                    min={0}
                                    max={currentOriginal}
                                    step={1}
                                    value={
                                      focusedInput === `${movement_detail.id}-${size.id}` &&
                                      Number(currentValue) === 0
                                        ? ''
                                        : currentValue
                                    }
                                    onClick={(event) => event.stopPropagation()}
                                    onFocus={() =>
                                      setFocusedInput(`${movement_detail.id}-${size.id}`)
                                    }
                                    onBlur={() => setFocusedInput(null)}
                                    onKeyDown={(event) => {
                                      if (['e', 'E', '+', '-', '.', ','].includes(event.key)) {
                                        event.preventDefault()
                                      }
                                    }}
                                    onChange={(event) =>
                                      handleQuantityChange(
                                        movement_detail,
                                        size.id,
                                        event.target.value,
                                      )
                                    }
                                    disabled={currentOriginal === 0}
                                    className="table-input border-0 shadow-none py-1 font-inter w-100 text-center"
                                    style={{
                                      width: 66,
                                      padding: '4px 3px',
                                      fontSize: '.8rem',
                                      borderColor: '#CBD5E1',
                                    }}
                                  />
                                ) : (
                                  (movement_detail.movement_detail_quantities?.find(
                                    (item) => Number(item.size_id) === Number(size.id),
                                  )?.quantity ?? 0)
                                )}
                              </td>
                            )
                          })}

                          <td
                            className="py-2 px-2 text-center border-end border-light align-middle"
                            style={{
                              fontSize: '0.875rem',
                            }}
                          >
                            {movement_detail.status === 'Pendiente'
                              ? getEditedTotal(movement_detail)
                              : (movement_detail.movement_detail_quantities ?? []).reduce(
                                  (total, item) => total + Number(item.quantity || 0),
                                  0,
                                )}
                          </td>

                          <td
                            className={`table-cell text-center ${getProcessClass(movement_detail.status)}`}
                            style={{
                              fontSize: '0.875rem',
                            }}
                          >
                            {movement_detail.status?.toUpperCase()}
                          </td>

                          {hasPendingInput && (
                            <td
                              className="py-2 px-2 text-center border-end border-light align-middle"
                              style={{
                                fontSize: '0.875rem',
                              }}
                            >
                              {movement_detail.status === 'Pendiente' && (
                                <div className="d-flex gap-2 justify-content-center">
                                  <CTooltip
                                    content="Rechazar"
                                    placement="top"
                                    className="font-inter"
                                  >
                                    <button
                                      className="action-btn delete-btn"
                                      onClick={(event) => {
                                        event.stopPropagation()
                                        handleConfirmDecline(movement_detail)
                                      }}
                                      disabled={
                                        bulkActionLoading !== null ||
                                        !(user_active?.permissions ?? []).some(
                                          (p) => p.name === 'movements.decline',
                                        ) ||
                                        !(user_active?.processes ?? []).some(
                                          (p) => p.id === movement?.model_id,
                                        )
                                      }
                                    >
                                      <X size={18} strokeWidth={2.5} />
                                    </button>
                                  </CTooltip>

                                  <CTooltip
                                    content="Aprobar"
                                    placement="top"
                                    className="font-inter"
                                  >
                                    <button
                                      className="action-btn restore-btn"
                                      onClick={(event) => {
                                        event.stopPropagation()
                                        handleConfirmApprove(movement_detail)
                                      }}
                                      disabled={
                                        bulkActionLoading !== null ||
                                        !(user_active?.permissions ?? []).some(
                                          (p) => p.name === 'movements.approve',
                                        ) ||
                                        !(user_active?.processes ?? []).some(
                                          (p) => p.id === movement?.model_id,
                                        )
                                      }
                                    >
                                      <Check size={18} strokeWidth={2.5} />
                                    </button>
                                  </CTooltip>
                                </div>
                              )}
                            </td>
                          )}
                        </tr>
                      ))}
                  </React.Fragment>
                )
              })}
            </tbody>
          </table>
        </div>
      </div>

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
              <TrendingUp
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
              MOVIMIENTOS DE SALIDA
            </span>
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
                    minWidth: '140px',
                  }}
                >
                  MARCA
                </th>

                <th
                  rowSpan={2}
                  className="text-center align-middle"
                  style={{
                    ...thStyle,
                    minWidth: '140px',
                  }}
                >
                  COLECCIÓN
                </th>

                <th
                  rowSpan={2}
                  className="text-center align-middle"
                  style={{
                    ...thStyle,
                    minWidth: '140px',
                  }}
                >
                  DESTINO
                </th>

                <th
                  rowSpan={2}
                  className="text-center align-middle"
                  style={{
                    ...thStyle,
                    minWidth: '140px',
                  }}
                >
                  REFERENCIA
                </th>

                <th
                  rowSpan={2}
                  className="text-center align-middle"
                  style={{
                    ...thStyle,
                    minWidth: '140px',
                  }}
                >
                  PROCESO
                </th>

                <th
                  colSpan={2}
                  className="text-center align-middle"
                  style={{
                    ...thStyleGroup,
                  }}
                >
                  INGRESO
                </th>

                <th
                  colSpan={2}
                  className="text-center align-middle"
                  style={{
                    ...thStyleGroup,
                  }}
                >
                  SALIDA
                </th>

                <th
                  rowSpan={2}
                  className="text-center align-middle"
                  style={{
                    ...thStyle,
                    minWidth: '250px',
                  }}
                >
                  OBSERVACIÓN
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

                {expandedGroups.some((item) => item.startsWith('output')) && (
                  <th
                    rowSpan={2}
                    className="text-center align-middle"
                    style={{
                      ...thStyle,
                      minWidth: '120px',
                    }}
                  >
                    ESTADO
                  </th>
                )}

                {hasPendingOutput && (
                  <th
                    rowSpan={2}
                    className="text-center align-middle"
                    style={{
                      ...thStyle,
                      minWidth: '120px',
                    }}
                  >
                    ACCIONES
                  </th>
                )}
              </tr>

              <tr className="font-poppins">
                <th
                  className="text-center align-middle"
                  style={{
                    ...thStyleGroup,
                    minWidth: '160px',
                  }}
                >
                  USUARIO
                </th>

                <th
                  className="text-center align-middle"
                  style={{
                    ...thStyleGroup,
                    minWidth: '100px',
                  }}
                >
                  FECHA
                </th>

                <th
                  className="text-center align-middle"
                  style={{
                    ...thStyleGroup,
                    minWidth: '150px',
                  }}
                >
                  USUARIO
                </th>

                <th
                  className="text-center align-middle"
                  style={{
                    ...thStyleGroup,
                    minWidth: '100px',
                  }}
                >
                  FECHA
                </th>

                {sizes.map((size) => {
                  return (
                    <th
                      key={size.id}
                      className="text-center"
                      style={{
                        ...thStyleGroup,
                        minWidth: '60px',
                      }}
                    >
                      <div className="d-flex align-items-center justify-content-center gap-1">
                        <span>{size.name}</span>
                      </div>
                    </th>
                  )
                })}
              </tr>
            </thead>
            <tbody className="font-inter">
              {orderedOutputGroups.length === 0 ? (
                <tr>
                  <td
                    colSpan={10 + sizes.length + (hasPendingOutput ? 1 : 0)}
                    className="text-center align-middle py-4"
                    style={{
                      color: '#64748B',
                      fontSize: '0.875rem',
                      borderBottom: '1px solid #E2E8F0',
                    }}
                  >
                    <div className="d-flex flex-column align-items-center gap-2">
                      <span style={{ fontWeight: 600, color: '#475569' }}>
                        Aún no hay movimientos de salida
                      </span>

                      <span style={{ fontSize: '0.8rem', color: '#94A3B8' }}>
                        Los movimientos de salida registrados aparecerán aquí.
                      </span>
                    </div>
                  </td>
                </tr>
              ) : (
                orderedOutputGroups.map(({ status, items, key }) => {
                  console.log(key)
                  const isExpanded = expandedGroups.includes(key)
                  console.log(isExpanded)
                  const config = getStatusConfig(status)
                  const StatusIcon = config.icon

                  const { totalsBySize, total } = getGroupTotals(items)

                  console.log(items)
                  return (
                    <React.Fragment key={key}>
                      <tr
                        onClick={() => toggleStatus(key)}
                        style={{
                          cursor: 'pointer',
                          backgroundColor: config.background,
                        }}
                      >
                        <td
                          colSpan={10}
                          className="align-middle"
                          style={{
                            padding: '9px 12px',
                            backgroundColor: config.background,
                            borderBottom: !isExpanded
                              ? `1px solid ${config.border}`
                              : `1px solid rgba(243, 244, 247)`,
                            borderLeft: `3px solid ${config.color}`,
                          }}
                        >
                          <div className="d-flex align-items-center">
                            <div
                              className="d-flex align-items-center justify-content-center me-2"
                              style={{
                                width: '26px',
                                height: '26px',
                                borderRadius: '6px',
                                backgroundColor: '#FFFFFF',
                                border: `1px solid ${config.border}`,
                                color: config.color,
                                flexShrink: 0,
                              }}
                            >
                              {isExpanded ? (
                                <ChevronDown size={15} strokeWidth={2.2} />
                              ) : (
                                <ChevronRight size={15} strokeWidth={2.2} />
                              )}
                            </div>

                            <div
                              className="d-flex align-items-center justify-content-center me-2"
                              style={{
                                width: '30px',
                                height: '30px',
                                borderRadius: '50%',
                                backgroundColor: '#FFFFFF',
                                color: config.color,
                                border: `1px solid ${config.border}`,
                                flexShrink: 0,
                              }}
                            >
                              <StatusIcon size={16} strokeWidth={2.2} />
                            </div>

                            <div>
                              <div
                                style={{
                                  color: '#334155',
                                  fontSize: '0.78rem',
                                  fontWeight: 700,
                                  letterSpacing: '0.02em',
                                }}
                              >
                                TOTAL {config.label.toUpperCase()}
                              </div>

                              <div
                                style={{
                                  color: '#94A3B8',
                                  fontSize: '0.70rem',
                                  marginTop: '1px',
                                }}
                              >
                                {items.length} {items.length === 1 ? 'movimiento' : 'movimientos'}
                              </div>
                            </div>
                          </div>
                        </td>

                        {sizes.map((size) => (
                          <td
                            key={size.id}
                            className="text-center align-middle"
                            style={{
                              padding: '8px 6px',
                              backgroundColor: config.background,
                              borderBottom: !isExpanded
                                ? `1px solid ${config.border}`
                                : `1px solid rgba(243, 244, 247)`,
                              borderLeft: '1px solid rgba(255,255,255,0.7)',
                              color: '#334155',
                              fontSize: '0.84rem',
                              fontWeight: 700,
                            }}
                          >
                            {totalsBySize[size.id]?.toLocaleString('es-CO') || 0}
                          </td>
                        ))}

                        <td
                          className="text-center align-middle"
                          style={{
                            padding: '8px',
                            backgroundColor: config.background,
                            borderBottom: !isExpanded
                              ? `1px solid ${config.border}`
                              : `1px solid rgba(243, 244, 247)`,
                            borderLeft: '1px solid rgba(255,255,255,0.7)',
                            color: '#1E293B',
                            fontSize: '0.88rem',
                            fontWeight: 700,
                          }}
                        >
                          {total.toLocaleString('es-CO')}
                        </td>

                        {expandedGroups.some((item) => item.startsWith('output')) && (
                          <td
                            className="align-middle"
                            style={{
                              padding: '9px 12px',
                              backgroundColor: config.background,
                              borderBottom: !isExpanded
                                ? `1px solid ${config.border}`
                                : `1px solid rgba(243, 244, 247)`,
                            }}
                          ></td>
                        )}

                        {hasPendingOutput && (
                          <td
                            className="align-middle"
                            style={{
                              padding: '9px 12px',
                              backgroundColor: config.background,
                              borderBottom: !isExpanded
                                ? `1px solid ${config.border}`
                                : `1px solid rgba(243, 244, 247)`,
                            }}
                          >
                            {status === 'Pendiente' && (
                              <div className="d-flex gap-2 justify-content-center">
                                <CTooltip
                                  content="Cancelar Todo"
                                  placement="top"
                                  className="font-inter"
                                >
                                  <button
                                    className="action-btn permisos-btn"
                                    onClick={(event) => {
                                      event.stopPropagation()
                                      handleConfirmAllCancel(items)
                                    }}
                                    disabled={
                                      bulkActionLoading !== null ||
                                      !(user_active?.permissions ?? []).some(
                                        (p) => p.name === 'movements.cancel',
                                      ) ||
                                      !(user_active?.processes ?? []).some(
                                        (p) => p.id === movement?.model_id,
                                      )
                                    }
                                  >
                                    {bulkActionLoading === 'cancel' ? (
                                      <LoaderCircle size={18} className="spinner-icon" />
                                    ) : (
                                      <span className="position-relative d-inline-flex">
                                        <TextAlignJustify size={18} strokeWidth={2.2} />
                                        <Ban
                                          size={10}
                                          strokeWidth={3}
                                          className="position-absolute"
                                          style={{ right: -4, bottom: -3, background: '#fffbeb' }}
                                        />
                                      </span>
                                    )}
                                  </button>
                                </CTooltip>
                              </div>
                            )}
                          </td>
                        )}
                      </tr>

                      {isExpanded &&
                        items.map((movement_detail) => (
                          <tr
                            key={movement_detail.id}
                            style={{
                              backgroundColor: '#FFFFFF',
                            }}
                          >
                            <td
                              className="py-2 px-2 text-center align-middle border-bottom-light"
                              style={{
                                fontSize: '0.875rem',
                                borderLeft: `3px solid ${config.color}`,
                              }}
                            >
                              {movement_detail.model?.production_order_detail?.model?.trademark
                                ?.name || '-'}
                            </td>

                            <td
                              className="py-2 px-2 text-center border-start border-end border-light align-middle"
                              style={{
                                fontSize: '0.875rem',
                              }}
                            >
                              {`${
                                movement_detail.model?.production_order_detail?.production_order
                                  ?.technical_sheet?.collection?.settings?.code
                              }-${
                                movement_detail.model?.production_order_detail?.production_order
                                  ?.technical_sheet?.collection?.name
                              }`}
                            </td>

                            <td
                              className="py-2 px-2 text-center border-end border-light align-middle"
                              style={{
                                fontSize: '0.875rem',
                              }}
                            >
                              {movement_detail.model?.production_order_detail?.destination || '-'}
                            </td>

                            <td
                              className="py-2 px-2 text-center border-end border-light align-middle"
                              style={{
                                fontSize: '0.875rem',
                              }}
                            >
                              {`${movement_detail.movement?.production_order_detail?.model?.code}-${movement_detail.movement?.production_order_detail?.production_order?.cut}`}
                            </td>

                            <td
                              className="py-2 px-2 text-center border-end border-light align-middle"
                              style={{
                                fontSize: '0.875rem',
                              }}
                            >
                              {movement_detail.movement?.model?.name}
                            </td>

                            <td
                              className="py-2 px-2 text-center border-end border-light align-middle"
                              style={{
                                fontSize: '0.875rem',
                              }}
                            >
                              {movement_detail.user_created?.employee?.person
                                ? `${movement_detail.user_created.employee.person.names ?? ''} ${movement_detail.user_created.employee.person.last_names ?? ''}`
                                : '-'}
                            </td>

                            <td
                              className="py-2 px-2 text-center border-end border-light align-middle"
                              style={{
                                fontSize: '0.875rem',
                              }}
                            >
                              {movement_detail.created_at
                                ? (() => {
                                    const date = new Date(movement_detail.created_at)

                                    const formattedDate = date.toLocaleDateString('es-CO', {
                                      day: '2-digit',
                                      month: '2-digit',
                                      year: 'numeric',
                                    })

                                    const formattedTime = date.toLocaleTimeString('es-CO', {
                                      hour: 'numeric',
                                      minute: '2-digit',
                                      hour12: true,
                                    })

                                    return (
                                      <div className="d-flex flex-column align-items-center">
                                        <span>{formattedDate}</span>

                                        <span
                                          className="text-muted"
                                          style={{
                                            fontSize: '0.75rem',
                                          }}
                                        >
                                          {formattedTime}
                                        </span>
                                      </div>
                                    )
                                  })()
                                : '-'}
                            </td>

                            <td
                              className="py-2 px-2 text-center border-end border-light align-middle"
                              style={{
                                fontSize: '0.875rem',
                              }}
                            >
                              {movement_detail.user_updated?.employee?.person
                                ? `${movement_detail.user_updated.employee.person.names ?? ''} ${movement_detail.user_updated.employee.person.last_names ?? ''}`
                                : '-'}
                            </td>

                            <td
                              className="py-2 px-2 text-center border-end border-light align-middle"
                              style={{
                                fontSize: '0.875rem',
                              }}
                            >
                              {movement_detail.updated_at
                                ? (() => {
                                    const date = new Date(movement_detail.updated_at)

                                    const formattedDate = date.toLocaleDateString('es-CO', {
                                      day: '2-digit',
                                      month: '2-digit',
                                      year: 'numeric',
                                    })

                                    const formattedTime = date.toLocaleTimeString('es-CO', {
                                      hour: 'numeric',
                                      minute: '2-digit',
                                      hour12: true,
                                    })

                                    return (
                                      <div className="d-flex flex-column align-items-center">
                                        <span>{formattedDate}</span>

                                        <span
                                          className="text-muted"
                                          style={{
                                            fontSize: '0.75rem',
                                          }}
                                        >
                                          {formattedTime}
                                        </span>
                                      </div>
                                    )
                                  })()
                                : '-'}
                            </td>

                            <td
                              className="py-2 px-2 text-center border-end border-light align-middle"
                              style={{
                                fontSize: '0.8rem',
                              }}
                            >
                              {movement_detail.observation || '-'}
                            </td>

                            {sizes.map((size) => (
                              <td
                                key={size.id}
                                className="py-2 px-2 text-center border-end border-light align-middle"
                                style={{
                                  fontSize: '0.875rem',
                                }}
                              >
                                {movement_detail.movement_detail_quantities?.find(
                                  (item) => item.size_id === size.id,
                                )?.quantity ?? 0}
                              </td>
                            ))}

                            <td
                              className="py-2 px-2 text-center border-end border-light align-middle"
                              style={{
                                fontSize: '0.875rem',
                              }}
                            >
                              {movement_detail.movement_detail_quantities?.reduce(
                                (acc, item) => acc + Number(item.quantity || 0),
                                0,
                              )}
                            </td>

                            <td
                              className={`table-cell text-center ${getProcessClass(movement_detail.status)}`}
                              style={{
                                fontSize: '0.875rem',
                              }}
                            >
                              {movement_detail.status?.toUpperCase()}
                            </td>

                            {hasPendingOutput && (
                              <td
                                className="py-2 px-2 text-center border-end border-light align-middle"
                                style={{
                                  fontSize: '0.875rem',
                                }}
                              >
                                {movement_detail.status === 'Pendiente' && (
                                  <div className="d-flex gap-2 justify-content-center">
                                    <CTooltip
                                      content="Cancelar"
                                      placement="top"
                                      className="font-inter"
                                    >
                                      <button
                                        className="action-btn permisos-btn"
                                        onClick={() => handleConfirmCancel(movement_detail)}
                                        disabled={
                                          bulkActionLoading !== null ||
                                          !(user_active?.permissions ?? []).some(
                                            (p) => p.name === 'movements.cancel',
                                          ) ||
                                          !(user_active?.processes ?? []).some(
                                            (p) => p.id === movement?.model_id,
                                          )
                                        }
                                      >
                                        <Ban size={18} strokeWidth={2.5} />
                                      </button>
                                    </CTooltip>
                                  </div>
                                )}
                              </td>
                            )}
                          </tr>
                        ))}
                    </React.Fragment>
                  )
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </>
  )
}

export default SummaryMovementSection
