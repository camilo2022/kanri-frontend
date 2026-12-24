import React, { useMemo, useCallback } from 'react'
import ProductionOrderRow from './ProductionOrderRow'
import TechnicalSheetWithoutOrder from './TechnicalSheetWithoutOrder'
import { CButton } from '@coreui/react'
import { Plus } from 'lucide-react'
import Swal from 'sweetalert2'
import { Toast } from '@/components/Toast'

const EMPTY_OBJECT = Object.freeze({})

const ManagementProductionTechnicalSheetRow = ({
  technical_sheet,
  sizes,
  fabrics,
  suppliers,
  products,
  fetchProducts,
  onCreateOrder,
  onDeleteOrder,
  onOrderChange,
  onReassignmentsChange,
  aux_trademarks,
  fetchTrademarks,
  production_changes,
  getProductionChanges,
  production_reassignments,
  errors_create,
  createProduct,
  getCurveActualized,
  onDeleteReassignment,
  productionOriginReassignments,
  errors,
  opt_status,
  builders,
  processes,
  hasReassignment,
  setHasReassignment,
  priority_checks,
  priority_levels,
  priority_rules,
  unworked_dates,
  worked_processes,
}) => {
  const lastOriginalCut = useMemo(() => {
    const productionOrders = technical_sheet.production_orders ?? []

    if (!productionOrders.length) return null

    return productionOrders.reduce((lastCut, order) => {
      const cut = String(order.cut ?? '')
        .trim()
        .toUpperCase()

      if (!cut) return lastCut

      if (!lastCut) return cut

      return cut.charCodeAt(0) > lastCut.charCodeAt(0) ? cut : lastCut
    }, null)
  }, [technical_sheet.production_orders])

  const firstNewCutCode = useMemo(() => {
    if (!technical_sheet.next_cut && technical_sheet.next_cut !== undefined) return null

    return Math.max(
      (technical_sheet.next_cut ?? 'A').charCodeAt(0),
      lastOriginalCut ? lastOriginalCut.charCodeAt(0) + 1 : 65,
    )
  }, [technical_sheet.next_cut, lastOriginalCut])

  const auxProductionOrders = useMemo(() => {
    const productionOrders = technical_sheet.production_orders ?? []

    const ordersChanges = production_changes?.orders ?? {}

    const newOrders = Object.entries(ordersChanges)
      .filter(([_, changes]) => changes.isNew && !changes.deleted)
      .map(([id, changes]) => ({
        id,
        ...changes,
      }))

    return [...productionOrders, ...newOrders]
  }, [technical_sheet.production_orders, production_changes])

  const getNextCut = (orders) => {
    const usedCuts = orders
      .map((order) => order.cut)
      .filter(Boolean)
      .map((cut) => String(cut).trim().toUpperCase())

    if (firstNewCutCode === null) return ''

    let nextCode = firstNewCutCode

    while (usedCuts.includes(String.fromCharCode(nextCode))) {
      nextCode++
    }

    return nextCode > 90 ? '' : String.fromCharCode(nextCode)
  }

  const handleCreateOrder = () => {
    const tempId = `new-${Date.now()}`
    const nextCut = getNextCut(auxProductionOrders)

    const newOrder = {
      id: tempId,
      production_order_id: null,
      isNew: true,
      deleted: false,
      date: null,
      status: 'Pendiente',
      cut: nextCut,
      color_id: null,
      production_order_details: [],
    }

    onCreateOrder?.(technical_sheet.id, newOrder)
  }

  const handleDeleteOrder = useCallback(
    async (production_order_id) => {
      const result = await Swal.fire({
        title: 'Eliminar Orden de Producción',
        html: `<div style="font-size:14px">
                 Se eliminará la orden de producción. La información ingresada será eliminada.<br/>
                 <strong>¿Deseas continuar?</strong>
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
        return
      }
      const order = auxProductionOrders.find((order) => order.id === production_order_id)

      if (!order) {
        return
      }

      onDeleteOrder(technical_sheet.id, order, firstNewCutCode)

      Toast.fire({
        icon: 'success',
        title: 'Orden de producción eliminada correctamente',
      })
    },
    [auxProductionOrders, onDeleteOrder, technical_sheet.id, firstNewCutCode],
  )

  return (
    <>
      <tr className="technical-sheet-reference-row">
        <td colSpan={sizes.length + processes.length + 18}>
          <div className="technical-sheet-reference-content">
            <span className="reference-code">{technical_sheet.product.code}</span>
          </div>

          <CButton
            color="primary"
            size="sm"
            className="reference-add-button d-flex align-items-center gap-2 px-3 shadow-sm font-inter"
            onClick={() => handleCreateOrder()}
          >
            <Plus size={16} />
            Agregar Orden
          </CButton>
        </td>
      </tr>

      {auxProductionOrders.length > 0 ? (
        auxProductionOrders.map((production_order, index) => (
          <ProductionOrderRow
            key={production_order.id}
            technical_sheet={technical_sheet}
            details={technical_sheet.technical_sheet_details}
            production_order={production_order}
            has_references_reasigned={
              Array.isArray(production_order.reassignments) &&
              production_order.reassignments.length > 0
            }
            technicalSheetRowSpan={auxProductionOrders.length * 4}
            showTechnicalSheetData={index === 0}
            sizes={sizes}
            fabrics={fabrics}
            suppliers={suppliers}
            products={products}
            trademarks={aux_trademarks}
            fetchTrademarks={fetchTrademarks}
            onOrderChange={onOrderChange}
            onReassignmentsChange={onReassignmentsChange}
            onDeleteOrder={handleDeleteOrder}
            onDeleteReassignment={onDeleteReassignment}
            fetchProducts={fetchProducts}
            errors_create={errors_create}
            createProduct={createProduct}
            is_reference_reasigned={
              productionOriginReassignments[production_order.id] ? true : false
            }
            production_changes={production_changes.orders?.[production_order.id] ?? EMPTY_OBJECT}
            production_reassignments={
              production_reassignments.orders?.[production_order.id] ?? EMPTY_OBJECT
            }
            getCurveActualized={getCurveActualized}
            errors={errors?.[production_order.id]}
            opt_status={opt_status}
            processes={processes}
            hasReassignment={hasReassignment}
            setHasReassignment={setHasReassignment}
            getProductionChanges={getProductionChanges}
            product_stara_change={production_changes.product_stara ?? null}
            priority_checks={priority_checks}
            priority_levels={priority_levels}
            priority_rules={priority_rules}
            unworked_dates={unworked_dates}
            worked_processes={worked_processes}
            builders={builders}
          />
        ))
      ) : (
        <TechnicalSheetWithoutOrder
          technical_sheet={technical_sheet}
          sizes={sizes}
          processes={processes}
        />
      )}
    </>
  )
}

export default React.memo(ManagementProductionTechnicalSheetRow)
