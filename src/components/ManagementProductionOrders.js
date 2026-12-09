import React from 'react'
import { thStyle, thStyleGroup } from '@/components/StyleManagementCollection'
import ManagementProductionTechnicalSheetRow from '@/components/ManagementProductionTechnicalSheetRow'

const EMPTY_OBJECT = Object.freeze({})

const ManagementProductionOrders = ({
  technical_sheets,
  sizes,
  fabrics,
  suppliers,
  products,
  fetchProducts,
  onCreateOrder,
  onDeleteOrder,
  onOrderChange,
  onReassignmentsChange,
  onDeleteReassignment,
  production_changes,
  production_reassignments,
  productionOriginReassignments,
  aux_trademarks,
  fetchTrademarks,
  errors_create,
  createProduct,
  getCurveActualized,
  getProductionChanges,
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
  return (
    <>
      <table
        className="table align-middle mb-0 table-programation"
        style={{
          borderCollapse: 'separate',
          borderSpacing: 0,
        }}
      >
        <thead>
          <tr className="font-poppins">
            <th
              rowSpan={2}
              className="text-center align-middle"
              style={{ ...thStyle, width: '140px', minWidth: '140px' }}
            >
              CÓDIGO
            </th>
            <th
              rowSpan={2}
              className="text-center align-middle"
              style={{ ...thStyle, width: '150px', minWidth: '150px' }}
            >
              TIPO DE PRENDA
            </th>
            <th
              rowSpan={2}
              className="text-center align-middle"
              style={{ ...thStyle, width: '150px', minWidth: '150px' }}
            >
              TONO DE LAVADO
            </th>
            <th
              rowSpan={2}
              className="text-center align-middle"
              style={{ ...thStyle, width: '150px', minWidth: '150px' }}
            >
              TIPO DE BOTA
            </th>
            <th
              rowSpan={2}
              className="text-center align-middle"
              style={{ ...thStyle, width: '150px', minWidth: '150px' }}
            >
              OBSERVACIÓN
            </th>
            <th
              colSpan={2}
              className="text-center"
              style={{
                ...thStyleGroup,
                width: '300px',
                minWidth: '300px',
              }}
            >
              FOTOS
            </th>
            <th
              rowSpan={2}
              className="text-center"
              style={{ ...thStyle, width: '200px', minWidth: '200px' }}
            >
              TELA
            </th>
            <th
              rowSpan={2}
              className="text-center"
              style={{ ...thStyle, width: '200px', minWidth: '200px' }}
            >
              COLOR
            </th>
            <th
              rowSpan={2}
              className="text-center align-middle"
              style={{ ...thStyle, width: '100px', minWidth: '100px' }}
            >
              LOTE
            </th>
            <th
              rowSpan={2}
              className="text-center align-middle"
              style={{ ...thStyle, width: '200px', minWidth: '200px' }}
            >
              LUGAR DE PRODUCCION
            </th>
            <th
              colSpan={sizes.length + 3}
              className="text-center align-middle"
              style={{
                ...thStyleGroup,
                width: `${130 + 220 + 70 + 60 * sizes.length}px`,
                minWidth: `${130 + 220 + 70 + 60 * sizes.length}px`,
              }}
            >
              CURVA
            </th>

            <th
              colSpan={processes.length}
              className="text-center align-middle"
              style={{
                ...thStyleGroup,
                width: `${160 * processes.length}px`,
                minWidth: `${160 * processes.length}px`,
              }}
            >
              PROCESOS
            </th>

            <th
              rowSpan={2}
              className="text-center align-middle"
              style={{ ...thStyle, width: '160px', minWidth: '160px' }}
            >
              ESTADO
            </th>

            <th
              rowSpan={2}
              className="text-center align-middle"
              style={{ ...thStyle, width: '165px', minWidth: '165px' }}
            >
              PRIORIDAD
            </th>

            <th
              rowSpan={2}
              className="text-center align-middle"
              style={{ ...thStyle, width: '150px', minWidth: '150px' }}
            >
              ACCIONES
            </th>
          </tr>
          <tr className="font-poppins">
            <th
              className="text-center"
              style={{
                ...thStyleGroup,
                minWidth: '150px',
                width: '150px',
                maxWidth: '150px',
                borderTop: '0px',
              }}
            >
              DELANTERA
            </th>
            <th
              className="text-center"
              style={{
                ...thStyleGroup,
                minWidth: '150px',
                width: '150px',
                maxWidth: '150px',
                borderTop: '0px',
              }}
            >
              TRASERA
            </th>

            <th className="text-center w-px-130" style={{ ...thStyleGroup, minWidth: '130px' }}>
              DESTINO
            </th>

            <th
              className="text-center"
              style={{
                ...thStyleGroup,
                width: '170px',
                minWidth: '170px',
              }}
            >
              REFERENCIA
            </th>

            {sizes.map((size) => (
              <th key={size.id} className="text-center" style={{ ...thStyleGroup, width: '60px' }}>
                {size.name}
              </th>
            ))}

            <th className="text-center per-page-select" style={{ ...thStyleGroup }}>
              TOTAL
            </th>

            {processes.map((process) => (
              <th
                key={process.id}
                className="text-center"
                style={{ ...thStyleGroup, width: '160px', minWidth: '160px' }}
              >
                {process.name}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="font-inter">
          {technical_sheets.map((technical_sheet) => (
            <ManagementProductionTechnicalSheetRow
              key={technical_sheet.id}
              technical_sheet={technical_sheet}
              production_changes={production_changes[technical_sheet.id] ?? EMPTY_OBJECT}
              production_reassignments={
                production_reassignments[technical_sheet.id] ?? EMPTY_OBJECT
              }
              sizes={sizes}
              fabrics={fabrics}
              suppliers={suppliers}
              onCreateOrder={onCreateOrder}
              onDeleteOrder={onDeleteOrder}
              onOrderChange={onOrderChange}
              onReassignmentsChange={onReassignmentsChange}
              products={products}
              fetchProducts={fetchProducts}
              aux_trademarks={aux_trademarks}
              fetchTrademarks={fetchTrademarks}
              errors_create={errors_create}
              createProduct={createProduct}
              getCurveActualized={getCurveActualized}
              onDeleteReassignment={onDeleteReassignment}
              productionOriginReassignments={productionOriginReassignments}
              errors={errors}
              opt_status={opt_status}
              builders={builders}
              processes={processes}
              hasReassignment={hasReassignment}
              setHasReassignment={setHasReassignment}
              getProductionChanges={getProductionChanges}
              priority_checks={priority_checks}
              priority_levels={priority_levels}
              priority_rules={priority_rules}
              unworked_dates={unworked_dates}
              worked_processes={worked_processes}
            />
          ))}
        </tbody>
      </table>
    </>
  )
}

export default React.memo(ManagementProductionOrders)
