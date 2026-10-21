import { CCard, CTooltip, CButton } from '@coreui/react'
import { useEffect } from 'react'
import { IoMdArrowDropright } from 'react-icons/io'
import { Info, TrendingDown, TrendingUp, Check, X, ArrowLeftCircle } from 'lucide-react'
import { thStyle, thStyleGroup } from '@/components/StyleManagementCollection'
import LoadingForm from '@/components/LoadingForm'
import UnitTransferSection from '@/components/UnitTransferSection'
import SummaryMovementSection from '@/components/SummaryMovementSection'

export const Show = ({
  movement,
  sizes,
  curve_original,
  save,
  approve,
  decline,
  cancel,
  onChangeView,
  status_details,
  fethProductionOrderDetails,
  opt_details,
  errors,
}) => {
  if (!movement || !sizes || !status_details) {
    return (
      <LoadingForm
        title="Cargando información"
        subtitle="Un momento mientras se carga la información..."
        height="400px"
      />
    )
  }

  useEffect(() => {
    const fetchDetails = async () => {
      if (!movement?.id || !movement?.production_order_detail_id) return

      try {
        await fethProductionOrderDetails({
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

    console.log(totalInput, totalOutput)

    acc[size.id] = totalInput - totalOutput

    return acc
  }, {})

  const remainingUnits = Object.values(curve).reduce(
    (total, quantity) => total + Number(quantity || 0),
    0,
  )

  console.log(opt_details)
  return (
    <>
      <CCard className="mb-4 py-4 px-5 shadow-sm border-0 animate-fade-in gap-3">
        <div className="d-flex align-items-center justify-content-between">
          <div className="d-flex align-items-center">
            <IoMdArrowDropright style={{ color: '#C21111' }} size={35} />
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

        <div
          className="bg-white border rounded-3 overflow-hidden mt-3 mb-4"
          style={{ borderColor: '#E2E8F0' }}
        >
          <div
            className="d-flex align-items-center justify-content-between px-3 py-2"
            style={{
              borderBottom: '1px solid #E2E8F0',
            }}
          >
            <div className="d-flex align-items-center text-center gap-2">
              <div
                className="d-flex bg-white p-2 rounded shadow-sm"
                style={{ justifyContent: 'center' }}
              >
                <Info size={18} style={{ color: '#C21111' }} />
              </div>

              <span
                className="fw-semibold font-montserrat"
                style={{
                  fontSize: '.88rem',
                  color: '#0F172A',
                  lineHeight: '1',
                }}
              >
                INFORMACION DEL MOVIMIENTO
              </span>
            </div>
          </div>

          <div className="table-responsive ">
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
                      minWidth: '100px',
                    }}
                  >
                    TOTAL
                  </th>
                </tr>

                <tr className="font-poppins">
                  {sizes.map((size) => (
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
                    className="py-2 px-2 text-center border-end border-light align-middle"
                    style={{
                      fontSize: '0.875rem',
                    }}
                    rowSpan={3}
                  >
                    {movement.production_order_detail?.model?.trademark?.name || '-'}
                  </td>

                  <td
                    className="py-2 px-2 text-center border-end border-light align-middle"
                    style={{
                      fontSize: '0.875rem',
                    }}
                    rowSpan={3}
                  >
                    {`${
                      movement.production_order_detail?.production_order?.technical_sheet
                        ?.collection?.settings?.code
                    }-${
                      movement.production_order_detail?.production_order?.technical_sheet
                        ?.collection?.name
                    }`}
                  </td>

                  <td
                    className="py-2 px-2 text-center border-end border-light align-middle"
                    style={{
                      fontSize: '0.875rem',
                    }}
                    rowSpan={3}
                  >
                    {movement.model?.name || '-'}
                  </td>

                  <td
                    className="py-2 px-2 text-center border-end border-light align-middle"
                    style={{
                      fontSize: '0.875rem',
                    }}
                    rowSpan={3}
                  >
                    {movement.production_order_detail?.destination || '-'}
                  </td>

                  <td
                    className="py-2 px-2 text-center border-end border-light align-middle"
                    style={{
                      fontSize: '0.875rem',
                    }}
                    rowSpan={3}
                  >
                    {`${movement.production_order_detail?.model?.code || '-'}-${
                      movement.production_order_detail?.production_order?.cut || '-'
                    }`}
                  </td>

                  <td
                    className="py-2 px-2 text-center border-end border-light align-middle border_curva"
                    style={{
                      fontSize: '0.875rem',
                      background: 'rgba(239, 246, 255, 0.9)',
                    }}
                  >
                    CURVA
                  </td>

                  {sizes.map((size) => (
                    <td
                      key={size.id}
                      className="py-2 px-2 text-center border-end border-light align-middle"
                      style={{
                        fontSize: '0.875rem',
                        background: 'rgba(239, 246, 255, 0.9)',
                      }}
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
                    className="py-2 px-2 text-center border-end border-light align-middle border_ingreso"
                    style={{
                      fontSize: '0.875rem',
                      background: 'rgba(236, 253, 245, 0.9)',
                    }}
                  >
                    INGRESO
                  </td>

                  {sizes.map((size) => (
                    <td
                      key={size.id}
                      className="py-2 px-2 text-center border-end border-light align-middle"
                      style={{
                        fontSize: '0.875rem',
                        background: 'rgba(236, 253, 245, 0.9)',
                      }}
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
                    className="py-2 px-2 text-center border-end border-light align-middle border_salida"
                    style={{
                      fontSize: '0.875rem',
                      background: 'rgba(253, 236, 236, 0.9)',
                    }}
                  >
                    SALIDA
                  </td>

                  {sizes.map((size) => (
                    <td
                      key={size.id}
                      className="py-2 px-2 text-center border-end border-light align-middle"
                      style={{
                        fontSize: '0.875rem',
                        background: 'rgba(253, 236, 236, 0.9)',
                      }}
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
                backgroundColor: '#e9ecef',
              }}
            />

            <h5 className="mb-0 fw-bold font-montserrat">Resumen de Movimientos</h5>

            <div
              style={{
                flex: 1,
                height: '2px',
                backgroundColor: '#e9ecef',
              }}
            />
          </div>

          <SummaryMovementSection
            movement={movement}
            sizes={sizes}
            curve_original={curve}
            after_processes={movement.model.after_processes || []}
            process={movement.model}
            save={save}
            approve={approve}
            decline={decline}
            cancel={cancel}
            status_details={status_details}
            errors={errors}
          />
        </div>

        <div className="mb-4">
          <div className="d-flex align-items-center gap-3">
            <div
              style={{
                flex: 0.02,
                height: '2px',
                backgroundColor: '#e9ecef',
              }}
            />

            <h5 className="mb-0 fw-bold font-montserrat">Traslado de Unidades</h5>

            <div
              style={{
                flex: 1,
                height: '2px',
                backgroundColor: '#e9ecef',
              }}
            />
          </div>

          {remainingUnits === 0 ? (
            <div
              className="mt-3 px-3 py-3 rounded"
              style={{
                backgroundColor: '#f4f8fc',
                border: '1px solid #dbe9f5',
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
                  color: '#3d7199',
                }}
              >
                UNIDADES YA TRASLADADAS
              </div>

              <div
                className="font-inter mx-auto"
                style={{
                  fontSize: '14px',
                  lineHeight: '1.5',
                  color: '#607d94',
                }}
              >
                Los traslados de ingreso registrados ya fueron movidos a un proceso posterior de la
                misma referencia, o fueron reasignados a otras referencias. Por esta razón, no hay
                cantidades disponibles para realizar nuevos traslados desde este proceso.
              </div>
            </div>
          ) : (
            <UnitTransferSection
              movement={movement}
              sizes={sizes}
              curve_original={curve}
              before_processes={movement.model.before_processes || []}
              after_processes={movement.model.after_processes || []}
              process={movement.model}
              save={save}
              opt_details={opt_details}
            />
          )}
        </div>
      </CCard>
    </>
  )
}

export default Show
