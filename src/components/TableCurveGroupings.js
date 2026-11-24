import { CFormInput, CButton, CPopover } from '@coreui/react'
import AppTooltip from '@/components/AppTooltip'
import {
  Plus,
  Trash2,
  ChartNetwork,
  TrendingUp,
  CheckCircle2,
  AlertTriangle,
  BadgeAlert,
} from 'lucide-react'
import { useEffect, useState } from 'react'
import Swal from 'sweetalert2'
import { Toast } from '@/components/Toast'
import {
  thStyle,
  thStyleGroup,
  thStyleSpc,
  thStyleSpcf,
} from '@/components/StyleManagementCollection'

const TableCurveGroupings = ({
  sizes,
  data,
  fabric,
  rows,
  setRows,
  color,
  errors,
  rowErrors = [],
}) => {
  const [info, setInfo] = useState(null)
  const [focusedInput, setFocusedInput] = useState(null)
  const [limits, setLimits] = useState(null)
  const [totalPresupuestado, setTotalPresupuestado] = useState(0)
  const [openPopover, setOpenPopover] = useState({
    id: null,
  })

  const handleChange = (rowIndex, sizeId, value) => {
    const quantity = value === '' ? 0 : Number(value)

    setRows((prev) =>
      prev.map((row, index) => {
        if (index !== rowIndex) return row

        return {
          ...row,
          sizes: {
            ...row.sizes,
            [sizeId]: {
              ...row.sizes[sizeId],
              quantity: Math.max(0, quantity),
            },
          },
        }
      }),
    )
  }

  const buildSizes = () =>
    sizes.reduce((acc, size) => {
      acc[size.id] = {
        id: null,
        size_id: size.id,
        name: size.name,
        quantity: 0,
      }

      return acc
    }, {})

  useEffect(() => {
    setInfo({
      id: 1,
      fabric_name: fabric,
      color: color,
    })

    if (rows.length !== 0) return

    setRows([
      {
        id: 1,
        sizes: buildSizes(),
      },
    ])
  }, [fabric, color])

  useEffect(() => {
    if (!data) return

    setLimits(
      sizes.reduce((accAux, size) => {
        accAux[size.id] = {
          quantity: data.reduce((acc, row) => {
            return acc + row.sizes[size.id].quantity
          }, 0),
        }

        return accAux
      }, {}),
    )

    setTotalPresupuestado(
      data?.reduce((total, row) => {
        return (
          total +
          sizes.reduce((subtotal, size) => {
            return subtotal + Number(row.sizes[size.id].quantity || 0)
          }, 0)
        )
      }, 0),
    )
  }, [data])

  const totalProducido = rows?.reduce((total, row) => {
    return (
      total +
      sizes.reduce((subtotal, size) => {
        return subtotal + Number(row.sizes[size.id].quantity || 0)
      }, 0)
    )
  }, 0)

  const getCellStyle = (producido, esperado) => {
    if (info === null) return
    const diff = (producido ?? 0) - (esperado ?? 0)
    if (diff === 0) {
      return { backgroundColor: 'var(--kanri-success-soft)', color: 'var(--kanri-success-dark)' }
    } else if (diff < 0) {
      return { backgroundColor: 'var(--kanri-danger-soft)', color: 'var(--kanri-danger-dark)' }
    } else {
      return { backgroundColor: 'var(--kanri-info-soft)', color: 'var(--kanri-blue-dark)' }
    }
  }

  const renderStatusBadge = (producido, esperado) => {
    if (info === null) return
    const diferencia = (producido ?? 0) - (esperado ?? 0)
    if (diferencia === 0) {
      return (
        <div className="d-flex align-items-center justify-content-center gap-1 cursor-pointer cursor-pointer">
          <span className="fw-bold text-success fs-sm">0</span>
          <CheckCircle2 size={13} className="text-success" />
        </div>
      )
    } else if (diferencia < 0) {
      return (
        <div className="d-flex align-items-center justify-content-center gap-1 cursor-pointer">
          <span className="fw-bold text-danger fs-sm">{diferencia}</span>
          <AlertTriangle size={13} className="text-danger" />
        </div>
      )
    } else {
      return (
        <div className="d-flex align-items-center justify-content-center gap-1 cursor-pointer">
          <span className="fw-bold fs-sm" style={{ color: 'var(--kanri-blue)' }}>
            +{diferencia}
          </span>
          <TrendingUp size={13} style={{ color: 'var(--kanri-blue)' }} />
        </div>
      )
    }
  }

  const handleDeleteRow = async (index) => {
    const position = rows.findIndex((item) => item.id === index) + 1
    const result = await Swal.fire({
      title: 'Eliminar Agrupación',
      html: `<div style="font-size:14px">
                 Vas a eliminar la <strong>agrupación ${position}</strong> de la curva, con sus cantidades por talla.<br/>
                 <strong>¿Deseas eliminar la agrupación?</strong>
               </div>`,
      icon: 'warning',
      showCancelButton: true,
      confirmButtonColor: '#3085d6',
      cancelButtonColor: '#d33',
      confirmButtonText: 'Si, eliminar',
      cancelButtonText: 'Cancelar',
    })

    if (!result.isConfirmed) {
      Toast.fire({
        icon: 'info',
        title: 'Acción cancelada',
      })
      return false
    }

    setRows((prev) => {
      return prev.filter((item) => item.id !== index)
    })

    Toast.fire({
      icon: 'success',
      title: 'Agrupación eliminada correctamente',
    })
  }

  return (
    <>
      <div className="bg-white border rounded-3 overflow-hidden mt-3 border-kanri">
        <div
          className={`table-card-header px-3 py-2 ${errors?.length > 0 ? 'header-switch-container-error' : ''}`}
          style={{ borderBottom: '1px solid var(--kanri-gray-200)' }}
        >
          <div className="d-flex align-items-center text-center gap-2">
            <div className="bg-white p-2 rounded shadow-sm">
              <ChartNetwork className="text-kanri-red" size={18} />
            </div>
            <span
              className="fw-semibold font-montserrat justify-content-center gap-2 text-kanri-strong"
              style={{ fontSize: '.88rem' }}
            >
              AGRUPACIONES DE CURVA
            </span>
            {errors?.length > 0 && (
              <CPopover
                visible={openPopover?.table === 'group'}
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
                    {errors?.map((err, i) => (
                      <div key={i} className="d-flex align-items-start gap-2 p-1 rounded-2">
                        <span className="ws-pre-line">{err}</span>
                      </div>
                    ))}
                  </div>
                }
              >
                <span
                  className="d-flex align-items-center cursor-pointer"
                  style={{ color: '#ef4444' }}
                  onClick={(e) => {
                    e.stopPropagation()
                    setOpenPopover((prev) => {
                      if (prev?.table === 'group') {
                        return null
                      }
                      return { table: 'group' }
                    })
                  }}
                >
                  <BadgeAlert size={16} />
                </span>
              </CPopover>
            )}
          </div>
          <div className="table-card-actions">
            <CButton
              color="primary"
              disabled={(rows?.length ?? 0) === 0 || (rows?.length ?? 0) === 4}
              size="sm"
              className="d-flex align-items-center gap-2 px-3 shadow-sm font-inter"
              onClick={() => {
                setRows((prev) => {
                  const ids = prev.map((item) => item.id)
                  const newId = ids.length === 0 ? 1 : Math.max(...ids) + 1

                  return [
                    ...prev,
                    {
                      id: newId,
                      sizes: buildSizes(),
                    },
                  ]
                })
              }}
            >
              <Plus size={16} /> Agregar Fila
            </CButton>
          </div>
        </div>
        <div className="table-responsive">
          <table
            className="table align-middle mb-0 w-100"
            style={{ borderCollapse: 'separate', borderSpacing: 0 }}
          >
            <thead className="bg-kanri-gray-50">
              <tr className="font-poppins">
                <th
                  rowSpan={2}
                  className="text-center border-bottom align-middle"
                  style={{ ...thStyle, minWidth: '90px' }}
                  hidden={(rows?.length ?? 0) === 0 || (rows?.length ?? 0) === 1}
                >
                  ACCIONES
                </th>
                <th colSpan={2} className="text-center align-middle" style={{ ...thStyleGroup }}>
                  TELA
                </th>
                <th
                  colSpan={sizes.length}
                  className="text-center align-middle"
                  style={{ ...thStyleGroup }}
                >
                  TALLAS
                </th>
                <th
                  rowSpan={2}
                  className="text-center align-middle"
                  style={{ ...thStyleSpc, minWidth: '90px' }}
                >
                  TOTAL
                </th>
              </tr>
              <tr className="font-poppins">
                <th
                  className="text-center"
                  style={{
                    ...thStyleGroup,
                    minWidth: '250px',
                  }}
                >
                  NOMBRE
                </th>
                <th
                  className="text-center"
                  style={{
                    ...thStyleGroup,
                    minWidth: '150px',
                  }}
                >
                  COLOR
                </th>
                {sizes.map((size) => {
                  return (
                    <th
                      className="text-center"
                      style={{
                        ...thStyleGroup,
                        minWidth: '60px',
                      }}
                    >
                      {size.name}
                    </th>
                  )
                })}
              </tr>
            </thead>
            <tbody>
              {rows?.map((row, rowIndex) => (
                <tr key={row.id} className="font-inter">
                  <td
                    className="py-2 px-4 border-light border-end align-middle"
                    hidden={(rows?.length ?? 0) === 0 || (rows?.length ?? 0) === 1}
                  >
                    <div className="d-flex justify-content-center align-items-center h-100">
                      <AppTooltip content="Eliminar" placement="top" className="font-inter">
                        <button
                          className="td-button-delete"
                          onClick={() => handleDeleteRow(row.id)}
                        >
                          <Trash2 size={16} />
                        </button>
                      </AppTooltip>
                    </div>
                  </td>
                  {rowIndex === 0 && (
                    <>
                      <td
                        className="py-2 px-2 text-muted text-center border-end border-light align-middle fs-sm"
                        rowSpan={rows.length || 0}
                      >
                        {info?.fabric_name || '-'}
                      </td>

                      <td
                        className="py-2 px-2 text-muted text-center border-end border-light align-middle fs-sm"
                        rowSpan={rows?.length || 0}
                      >
                        <div className="d-flex text-center align-items-center gap-2">
                          <span>{info?.color || '-'}</span>
                        </div>
                      </td>
                    </>
                  )}
                  {sizes.map((size) => (
                    <td
                      key={size.id}
                      className={`py-2 px-2 text-muted text-center border-end border-light align-middle ${rowErrors.includes(rowIndex) ? 'table-cell-have-errors' : ''}`}
                    >
                      <CFormInput
                        type="number"
                        min={0}
                        step={1}
                        value={
                          focusedInput?.row === rowIndex &&
                          focusedInput?.size === size.id &&
                          row.sizes[size.id].quantity === 0
                            ? ''
                            : row.sizes[size.id].quantity
                        }
                        className="table-input-spc border-0 shadow-none py-1 font-inter w-100 text-center"
                        onFocus={() =>
                          setFocusedInput({
                            row: rowIndex,
                            size: size.id,
                          })
                        }
                        onBlur={() => {
                          if (row.sizes[size.id].quantity === '') {
                            handleChange(rowIndex, size.id, 0)
                          }
                          setFocusedInput(null)
                        }}
                        onKeyDown={(e) => {
                          if (['e', 'E', '+', '-', '.', ','].includes(e.key)) {
                            e.preventDefault()
                          }
                        }}
                        onChange={(e) => {
                          const value = e.target.value
                          if (/^\d*$/.test(value)) {
                            handleChange(rowIndex, size.id, value)
                          }
                        }}
                        disabled={limits && limits[size.id]?.quantity === 0}
                      />
                    </td>
                  ))}
                  <td className="table-input-spc py-2 px-2 text-muted text-center border-light align-middle fw-bold">
                    {Object.values(row.sizes).reduce((acc, size) => acc + size.quantity, 0)}
                  </td>
                </tr>
              ))}
              <tr className="font-poppins">
                <td
                  colSpan={(rows?.length ?? 0) === 0 || (rows?.length ?? 0) === 1 ? 2 : 3}
                  className="text-center align-middle"
                  style={{ ...thStyle }}
                >
                  TOTALES
                </td>
                {sizes.map((size) => {
                  return (
                    <td
                      className="py-3 px-2 text-center border-end border-light fw-bold font-inter fs-sm"
                      style={{
                        ...getCellStyle(
                          rows?.reduce((acc, row) => acc + row.sizes[size.id].quantity, 0) || 0,
                          data?.reduce((acc, row) => acc + row.sizes[size.id].quantity, 0) || 0,
                        ),
                      }}
                    >
                      {rows?.reduce((acc, row) => acc + row.sizes[size.id].quantity, 0) || 0}
                    </td>
                  )
                })}
                <td
                  className="py-3 px-2 text-center border-light fw-bold font-inter fs-sm"
                  style={{ ...getCellStyle(totalProducido, totalPresupuestado) }}
                >
                  {totalProducido || 0}
                </td>
              </tr>
              <tr className="font-poppins">
                <td
                  colSpan={(rows?.length ?? 0) === 0 || (rows?.length ?? 0) === 1 ? 2 : 3}
                  className="text-center align-middle border-bottom-0"
                  style={{ ...thStyleSpcf }}
                >
                  DIFERENCIA
                </td>
                {sizes.map((size) => {
                  return (
                    <td className="py-3 px-1 text-center border-end border-light font-inter align-middle border-bottom-0 fs-sm">
                      {renderStatusBadge(
                        rows?.reduce((acc, row) => acc + row.sizes[size.id].quantity, 0) || 0,
                        data?.reduce((acc, row) => acc + row.sizes[size.id].quantity, 0) || 0,
                      ) || 0}
                    </td>
                  )
                })}
                <td
                  className="py-3 px-2 text-center border-end border-light fw-extrabold font-inter align-middle"
                  style={{ backgroundColor: 'var(--kanri-gray-100)', fontSize: '13.5px' }}
                >
                  {renderStatusBadge(totalProducido, totalPresupuestado) || 0}
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </>
  )
}

export default TableCurveGroupings
