import { CFormInput, CButton, CPopover } from '@coreui/react'
import AppTooltip from '@/components/AppTooltip'
import { Plus, Trash2, ClipboardPaste, ScissorsLineDashed, BadgeAlert } from 'lucide-react'
import { useState } from 'react'
import Swal from 'sweetalert2'
import { Toast } from '@/components/Toast'
import Select from 'react-select'
import { getSelectStylesInsert } from '@/components/StyleManagementCollection'
import { thStyle } from '@/components/StyleManagementCollection'
import noOptions from '@/utils/noOptions'

const TablePieces = ({
  pieces,
  piecesAux,
  setPiecesAux,
  setModalPaste,
  errors,
  validated,
  formData,
}) => {
  const [editing, setEditing] = useState({})
  const [rows, setRows] = useState([])
  const [openPopover, setOpenPopover] = useState({
    id: null,
  })

  const totalQuantities = Object.values(piecesAux).reduce((sum, item) => {
    const qty = parseFloat(item?.quantity)
    return !isNaN(qty) ? sum + qty : sum
  }, 0)

  const customFilterOption = (option, rawInput) => {
    const words = rawInput.toLowerCase().split(' ')
    const label = option.label.toLowerCase()
    return words.every((word) => label.includes(word))
  }

  const handleChange = (index, field, value) => {
    setPiecesAux((prev) => ({
      ...prev,
      [index]: {
        ...prev[index],
        [field]: value,
      },
    }))
  }

  const handleDeleteRow = async (index) => {
    const piece = pieces?.[piecesAux?.[index]?.piece]?.label
    const result = await Swal.fire({
      title: 'Eliminar Pieza',
      html: `<div style="font-size:14px">
                 Vas a quitar ${piece ? `la pieza <strong>${piece}</strong>` : 'la pieza sin seleccionar'} de esta orden de producción, con su cantidad.<br/>
                 <strong>¿Deseas eliminar la pieza?</strong>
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

    setPiecesAux((prev) => {
      const { [index]: deleted, ...restPrev } = prev
      return restPrev
    })

    Toast.fire({
      icon: 'success',
      title: 'Pieza eliminada correctamente',
    })
  }

  return (
    <>
      <div className="bg-white border rounded-3 overflow-hidden mt-3 border-kanri">
        <div
          className={`table-card-header px-3 py-2 ${errors?.['pieces'] ? 'header-switch-container-error' : ''}`}
          style={{ borderBottom: '1px solid var(--kanri-gray-200)' }}
        >
          <div className="d-flex align-items-center text-center gap-2">
            <div className="bg-white p-2 rounded shadow-sm">
              <ScissorsLineDashed className="text-kanri-red" size={18} />
            </div>
            <span
              className="fw-semibold font-montserrat justify-content-center gap-2 text-kanri-strong"
              style={{ fontSize: '.88rem' }}
            >
              PIEZAS DE LA REFERENCIA
            </span>
            {errors?.['pieces'] && (
              <CPopover
                visible={openPopover?.table === 'pieces'}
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
                    {errors?.['pieces'].map((err, i) => (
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
                      if (prev?.table === 'pieces') {
                        return null
                      }
                      return { table: 'pieces' }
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
              color="success"
              size="sm"
              className="d-flex align-items-center gap-2 px-3 shadow-sm font-inter text-white"
              onClick={() => setModalPaste(true)}
              disabled={formData?.cut !== 'A'}
            >
              <ClipboardPaste size={16} /> Insertar filas
            </CButton>
            <CButton
              color="primary"
              size="sm"
              className="d-flex align-items-center gap-2 px-3 shadow-sm font-inter"
              onClick={() => {
                const ids = Object.keys(piecesAux ?? {})
                const newId = ids.length === 0 ? 1 : Math.max(...ids) + 1

                setPiecesAux((prev) => ({
                  ...prev,
                  [newId]: {
                    piece: null,
                    quantity: 1,
                  },
                }))
              }}
              disabled={formData?.cut !== 'A'}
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
                <th className="text-center align-middle" style={{ ...thStyle, minWidth: '350px' }}>
                  PIEZA
                </th>
                <th className="text-center align-middle" style={{ ...thStyle, minWidth: '350px' }}>
                  CANTIDAD
                </th>
                <th className="text-center align-middle" style={{ ...thStyle, minWidth: '100px' }}>
                  ACCIONES
                </th>
              </tr>
            </thead>
            <tbody>
              {!!piecesAux && Object.values(piecesAux).length > 0 ? (
                <>
                  {Object.entries(piecesAux).map(([index, value]) => {
                    const hasError = !!errors?.[value.piece]

                    return (
                      <tr key={index} className={hasError ? 'table-row-error' : ''}>
                        <td
                          key={`${index}-piece`}
                          className="d-flex justify-content-between py-2 px-4 text-muted border-end border-light align-middle"
                          style={{ minWidth: '350px' }}
                        >
                          <div className="w-100 d-flex align-items-center gap-2">
                            <Select
                              noOptionsMessage={noOptions('piezas')}
                              value={pieces?.[value?.piece] ?? null}
                              options={
                                pieces
                                  ? Object.values(pieces).filter(
                                      (piece) =>
                                        !Object.values(piecesAux).some(
                                          (aux) => aux.piece === piece.value,
                                        ),
                                    )
                                  : ''
                              }
                              onChange={(selected) => handleChange(index, 'piece', selected.value)}
                              isSearchable
                              filterOption={customFilterOption}
                              className="font-inter w-100 fs-xs"
                              style={{ with: '100%' }}
                              placeholder="Seleccione una pieza"
                              menuPortalTarget={document.body}
                              menuPosition="fixed"
                              styles={getSelectStylesInsert()}
                            />
                          </div>
                          {hasError && (
                            <CPopover
                              visible={openPopover?.id === value?.piece}
                              placement="left"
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
                                  {errors?.[value.piece].map((err, i) => (
                                    <div
                                      key={i}
                                      className="d-flex align-items-start gap-2 p-1 rounded-2"
                                    >
                                      <span className="ws-pre-line">{err}</span>
                                    </div>
                                  ))}
                                </div>
                              }
                            >
                              <span
                                className="d-flex align-items-center cursor-pointer"
                                style={{ color: '#ef4444', paddingLeft: '4px' }}
                                onClick={(e) => {
                                  e.stopPropagation()
                                  setOpenPopover((prev) => {
                                    if (prev?.id === value?.piece) {
                                      return null
                                    }
                                    return { id: value?.piece }
                                  })
                                }}
                              >
                                <BadgeAlert size={16} />
                              </span>
                            </CPopover>
                          )}
                        </td>
                        <td
                          key={`${index}-quantity`}
                          className={`py-2 px-4 text-muted border-end border-light align-top ${validated && errors?.[index]?.[field.field] ? 'table-cell-errors' : ''} ${validated === false ? (editing[index]?.includes(field.field) ? 'table-cell-modified' : rows.includes(index) ? 'table-cell-row-modified' : '') : ''}`}
                          style={{ minWidth: '350px' }}
                        >
                          <div className="d-flex align-items-center gap-2">
                            <CFormInput
                              size="sm"
                              type="text"
                              value={value?.quantity}
                              placeholder="Ingrese..."
                              onChange={(e) => handleChange(index, 'quantity', e.target.value)}
                              className="table-input border-0 shadow-none px-2 py-2 font-inter cursor-pointer me-auto w-100 h-100 custom-input"
                            />
                          </div>
                        </td>
                        <td
                          className={`py-2 px-4 border-light align-middle ${rows.includes(index) ? 'table-cell-row-modified' : ''}`}
                          style={{ width: '100px' }}
                        >
                          <div className="d-flex justify-content-center align-items-center h-100">
                            <AppTooltip content="Eliminar" placement="top" className="font-inter">
                              <button
                                className="td-button-delete"
                                onClick={() => handleDeleteRow(index)}
                                disabled={formData?.cut !== 'A'}
                              >
                                <Trash2 size={16} />
                              </button>
                            </AppTooltip>
                          </div>
                        </td>
                      </tr>
                    )
                  })}
                  <tr
                    className="bg-kanri-gray-50"
                    style={{ borderTop: '2px solid var(--kanri-gray-200)' }}
                  >
                    <td className="py-3 px-4 border-end border-light fw-bold font-montserrat text-dark">
                      <span className="fs-sm">
                        Total piezas usadas:
                        <span className="text-primary ms-1">{Object.values(piecesAux).length}</span>
                      </span>
                    </td>
                    <td
                      className="py-3 px-4 border-end border-light fw-bold font-montserrat text-dark"
                      colSpan={2}
                    >
                      <span className="fs-sm">
                        Total cantidades:{' '}
                        <span className="text-primary ms-1">{totalQuantities}</span>
                      </span>
                    </td>
                  </tr>
                </>
              ) : (
                <tr>
                  <td
                    colSpan={999}
                    className="font-inter p-2 text-center"
                    style={{ minWidth: '350px' }}
                  >
                    Sin registros
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </>
  )
}

export default TablePieces
