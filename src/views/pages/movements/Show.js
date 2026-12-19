import { CCard, CButton } from '@coreui/react'
import { useEffect } from 'react'
import { IoMdArrowDropright } from 'react-icons/io'
import { Info, ArrowLeftCircle } from 'lucide-react'
import { thStyle, thStyleGroup } from '@/components/StyleManagementCollection'
import PageSkeleton from '@/components/PageSkeleton'
import UnitTransferSection from '@/components/UnitTransferSection'
import SummaryMovementSection from '@/components/SummaryMovementSection'
import MovementProductivity from '@/components/MovementProductivity'

export const Show = ({
  movement,
  sizes,
  curve_original,
  errors,
  save,
  approve,
  decline,
  cancel,
  onChangeView,
  status_details,
  holding_processes,
  free_processes,
  fetchReassignmentOptions,
  reassignment_options,
  productivity,
}) => {
  if (!movement || !sizes || !status_details) {
    return <PageSkeleton />
  }

  useEffect(() => {
    const fetchDetails = async () => {
      if (!movement?.id || !movement?.production_order_detail_id) return

      try {
        await fetchReassignmentOptions({
          has_destination: true,
          production_order_detail_id: movement.production_order_detail_id,
        })
      } catch (error) {
        console.error('Error al consultar los detalles de órdenes:', error)
      }
    }

    fetchDetails()
  }, [movement?.id, movement?.production_order_detail_id])

  const availableBySize = sizes.reduce((acc, size) => {
    acc[size.id] = Number(curve_original?.[size.id] || 0)
    return acc
  }, {})

  const availableTotal = Object.values(availableBySize).reduce(
    (total, quantity) => total + Number(quantity || 0),
    0,
  )

  const curve = sizes.reduce((acc, size) => {
    const totalInput = movement.movement_details_input
      ?.filter((detail) => detail.status === 'Aprobado')
      ?.reduce((total, detail) => {
        const quantity =
          detail.movement_detail_quantities?.find((item) => item.size_id === size.id)?.quantity ?? 0

        return total + Number(quantity)
      }, 0)

    const totalOutput = movement.movement_details_output
      ?.filter((detail) => detail.status === 'Aprobado' || detail.status === 'Pendiente')
      ?.reduce((total, detail) => {
        const quantity =
          detail.movement_detail_quantities?.find((item) => item.size_id === size.id)?.quantity ?? 0

        const are_output = detail.movement_detail_redistributions
          .filter((item) => item.output_size_id === size.id)
          .reduce((acc, item) => {
            return acc + item.quantity
          }, 0)

        const are_input = detail.movement_detail_redistributions
          .filter((item) => item.input_size_id === size.id)
          .reduce((acc, item) => {
            return acc + item.quantity
          }, 0)

        return total + Number(quantity) - are_input + are_output
      }, 0)

    acc[size.id] = totalInput - totalOutput

    return acc
  }, {})

  const receivedBySize = sizes.reduce((acc, size) => {
    acc[size.id] = movement.movement_details_input
      ?.filter((detail) => detail.status === 'Aprobado')
      ?.reduce((total, detail) => {
        const quantity =
          detail.movement_detail_quantities?.find((item) => item.size_id === size.id)?.quantity ?? 0

        return total + Number(quantity)
      }, 0)

    return acc
  }, {})

  const hasMovementRow = (size) =>
    [...(movement.movement_details_input || []), ...(movement.movement_details_output || [])].some(
      (detail) => detail.movement_detail_quantities?.some((item) => item.size_id === size.id),
    )

  const displaySizes = sizes.filter(
    (size) => !curve_original || size.id in curve_original || hasMovementRow(size),
  )

  const remainingUnits = Object.values(curve).reduce(
    (total, quantity) => total + Number(quantity || 0),
    0,
  )

  return (
    <>
      <CCard className="mb-4 py-4 px-5 shadow-sm border-0 animate-fade-in gap-3">
        <div className="d-flex flex-wrap align-items-center justify-content-between gap-2">
          <div className="d-flex align-items-center">
            <IoMdArrowDropright className="text-kanri-red" size={35} />
            <span className="fw-bold fs-5 font-montserrat">Movimientos de Lote</span>
          </div>
          <CButton
            className="d-flex align-items-center gap-2 font-poppins btn-primary-revolve me-2"
            onClick={() => {
              onChangeView({ name: 'list', title: 'Listar Movimientos', movement: null })
            }}
          >
            <ArrowLeftCircle size={16} /> Volver
          </CButton>
        </div>

        <div className="bg-white border rounded-3 overflow-hidden mt-3 mb-4 border-kanri">
          <div
            className="d-flex flex-wrap align-items-center justify-content-between gap-2 px-3 py-2"
            style={{
              borderBottom: '1px solid var(--kanri-gray-200)',
            }}
          >
            <div className="d-flex align-items-center text-center gap-2">
              <div
                className="d-flex bg-white p-2 rounded shadow-sm"
                style={{ justifyContent: 'center' }}
              >
                <Info className="text-kanri-red" size={18} />
              </div>

              <span
                className="fw-semibold font-montserrat text-kanri-strong"
                style={{ fontSize: '.88rem', lineHeight: '1' }}
              >
                INFORMACION DEL MOVIMIENTO
              </span>
            </div>
          </div>

          <div className="table-responsive ">
            <table
              className="table align-middle mb-0 w-100"
              style={{ borderCollapse: 'separate', borderSpacing: 0 }}
            >
              <thead className="bg-kanri-gray-50">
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
                    PROCESO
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
                    TIPO
                  </th>

                  <th
                    colSpan={displaySizes.length}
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
                      minWidth: '100px',
                    }}
                  >
                    TOTAL
                  </th>
                </tr>

                <tr className="font-poppins">
                  {displaySizes.map((size) => (
                    <th
                      key={size.id}
                      className="text-center"
                      style={{
                        ...thStyleGroup,
                        minWidth: '90px',
                      }}
                    >
                      {size.name}
                    </th>
                  ))}
                </tr>
              </thead>

              <tbody>
                <tr key={movement.id} className="font-inter">
                  <td
                    className="py-2 px-2 text-center border-end border-light align-middle fs-sm"
                    rowSpan={3}
                  >
                    {movement.production_order_detail?.model?.trademark?.name || '-'}
                  </td>

                  <td
                    className="py-2 px-2 text-center border-end border-light align-middle fs-sm"
                    rowSpan={3}
                  >
                    {`${
                      movement.production_order_detail?.production_order?.technical_sheet
                        ?.collection?.name
                    }${
                      movement.production_order_detail?.production_order?.technical_sheet
                        ?.collection?.description
                        ? ` - ${movement.production_order_detail.production_order.technical_sheet.collection.description}`
                        : ''
                    }`}
                  </td>

                  <td
                    className="py-2 px-2 text-center border-end border-light align-middle fs-sm"
                    rowSpan={3}
                  >
                    {movement.model?.name || '-'}
                  </td>

                  <td
                    className="py-2 px-2 text-center border-end border-light align-middle fs-sm"
                    rowSpan={3}
                  >
                    {movement.production_order_detail?.destination || '-'}
                  </td>

                  <td
                    className="py-2 px-2 text-center border-end border-light align-middle fs-sm"
                    rowSpan={3}
                  >
                    {`${movement.production_order_detail?.model?.code || '-'}-${
                      movement.production_order_detail?.production_order?.cut || '-'
                    }`}
                  </td>

                  <td
                    className="py-2 px-2 text-center border-end border-light align-middle border_curva fs-sm"
                    style={{ background: 'var(--kanri-blue-wash)' }}
                  >
                    CURVA
                  </td>

                  {displaySizes.map((size) => (
                    <td
                      key={size.id}
                      className="py-2 px-2 text-center border-end border-light align-middle fs-sm"
                      style={{ background: 'var(--kanri-blue-wash)' }}
                    >
                      {curve_original?.[size.id] ?? 0}
                    </td>
                  ))}

                  <td className="table-input-spc py-2 px-2 text-center border-end border-light align-middle fw-bold">
                    {availableTotal}
                  </td>
                </tr>
                <tr key={movement.id} className="font-inter">
                  <td
                    className="py-2 px-2 text-center border-end border-light align-middle border_ingreso fs-sm"
                    style={{ background: 'var(--kanri-green-wash)' }}
                  >
                    INGRESO
                  </td>

                  {displaySizes.map((size) => (
                    <td
                      key={size.id}
                      className="py-2 px-2 text-center border-end border-light align-middle fs-sm"
                      style={{ background: 'var(--kanri-green-wash)' }}
                    >
                      {movement.movement_details_input
                        ?.filter((item) => item.status === 'Aprobado')
                        ?.reduce((acc, item) => {
                          return (
                            acc +
                            (item.movement_detail_quantities?.find(
                              (item) => item.size_id === size.id,
                            )?.quantity ?? 0)
                          )
                        }, 0)}
                    </td>
                  ))}

                  <td className="table-input-spc py-2 px-2 text-center border-end border-light align-middle fw-bold">
                    {movement.movement_details_input
                      ?.filter((item) => item.status === 'Aprobado')
                      ?.reduce((acc, item) => {
                        return (
                          acc +
                          item.movement_detail_quantities?.reduce((acc, item) => {
                            return acc + item.quantity
                          }, 0)
                        )
                      }, 0)}
                  </td>
                </tr>
                <tr key={movement.id} className="font-inter">
                  <td
                    className="py-2 px-2 text-center border-end border-light align-middle border_salida fs-sm"
                    style={{ background: 'var(--kanri-red-wash)' }}
                  >
                    SALIDA
                  </td>

                  {displaySizes.map((size) => (
                    <td
                      key={size.id}
                      className="py-2 px-2 text-center border-end border-light align-middle fs-sm"
                      style={{ background: 'var(--kanri-red-wash)' }}
                    >
                      {movement.movement_details_output
                        ?.filter(
                          (item) => item.status === 'Aprobado' || item.status === 'Pendiente',
                        )
                        ?.reduce((acc, item) => {
                          return (
                            acc +
                            (item.movement_detail_quantities?.find(
                              (item) => item.size_id === size.id,
                            )?.quantity ?? 0)
                          )
                        }, 0)}
                    </td>
                  ))}

                  <td className="table-input-spc py-2 px-2 text-center border-end border-light align-middle fw-bold">
                    {movement.movement_details_output
                      ?.filter((item) => item.status === 'Aprobado' || item.status === 'Pendiente')
                      ?.reduce((acc, item) => {
                        return (
                          acc +
                          item.movement_detail_quantities?.reduce((acc, item) => {
                            return acc + item.quantity
                          }, 0)
                        )
                      }, 0)}
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>

        <div className="mb-4">
          <div className="d-flex align-items-center gap-3">
            <div
              style={{
                flex: 0.02,
                height: '2px',
                backgroundColor: 'var(--kanri-gray-200)',
              }}
            />

            <h5 className="mb-0 fw-bold font-montserrat">Resumen de Movimientos</h5>

            <div
              style={{
                flex: 1,
                height: '2px',
                backgroundColor: 'var(--kanri-gray-200)',
              }}
            />
          </div>

          <SummaryMovementSection
            movement={movement}
            sizes={displaySizes}
            approve={approve}
            decline={decline}
            cancel={cancel}
            status_details={status_details}
          />
        </div>

        <div className="mb-4">
          <div className="d-flex align-items-center gap-3">
            <div
              style={{
                flex: 0.02,
                height: '2px',
                backgroundColor: 'var(--kanri-gray-200)',
              }}
            />

            <h5 className="mb-0 fw-bold font-montserrat">Traslado de Unidades</h5>

            <div
              style={{
                flex: 1,
                height: '2px',
                backgroundColor: 'var(--kanri-gray-200)',
              }}
            />
          </div>

          {remainingUnits === 0 ? (
            <div
              className="mt-3 px-3 py-3 rounded"
              style={{
                backgroundColor: 'var(--kanri-blue-wash)',
                border: '1px solid var(--kanri-blue-line)',
                margin: '0 auto',
                textAlign: 'center',
              }}
            >
              <div className="mb-2">
                <Info size={27} strokeWidth={2} style={{ color: '#4d91c9' }} />
              </div>

              <div
                className="fw-semibold font-montserrat mb-1"
                style={{
                  fontSize: '16px',
                  color: 'var(--kanri-blue)',
                }}
              >
                UNIDADES YA TRASLADADAS
              </div>

              <div className="font-inter mx-auto fs-base lh-base" style={{ color: '#607d94' }}>
                Los traslados de ingreso registrados ya fueron movidos a un proceso posterior de la
                misma referencia, o fueron reasignados a otras referencias. Por esta razón, no hay
                cantidades disponibles para realizar nuevos traslados desde este proceso.
              </div>
            </div>
          ) : (
            <UnitTransferSection
              movement={movement}
              sizes={displaySizes}
              curve_original={curve}
              received_by_size={receivedBySize}
              errors={errors}
              before_processes={movement.model.before_processes || []}
              after_processes={movement.model.after_processes || []}
              holding_processes={holding_processes || []}
              free_processes={free_processes || []}
              process={movement.model}
              save={save}
              reassignment_options={reassignment_options}
            />
          )}
        </div>

        {movement.model?.settings?.in_production_order && (
          <MovementProductivity movement={movement} load={productivity} />
        )}
      </CCard>
    </>
  )
}

export default Show
