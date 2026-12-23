import { CFormInput, CButton, CPopover } from '@coreui/react'
import AppTooltip from '@/components/AppTooltip'
import { Plus, Trash2, Shell, BadgeAlert, CircleAlert } from 'lucide-react'
import { useState } from 'react'
import Swal from 'sweetalert2'
import { Toast } from '@/components/Toast'
import { thStyle, thStyleGroup } from '@/components/StyleManagementCollection'
import LoadingForm from '@/components/LoadingForm'
import nameWithDescription from '@/utils/nameWithDescription'

const RollUsedInput = ({ value, available, onCommit }) => {
  const [draft, setDraft] = useState(value ? String(value) : '')

  const commit = () => {
    const utilized = draft === '' ? 0 : Number(draft)
    if (utilized !== Number(value || 0)) onCommit(utilized)
  }

  return (
    <CFormInput
      type="number"
      min={0}
      max={available}
      value={draft}
      onChange={(e) => {
        const input = e.target.value
        if (input === '' || Number(input) <= available) setDraft(input)
      }}
      onBlur={commit}
      onKeyDown={(e) => {
        if (e.key === 'Enter') e.currentTarget.blur()
      }}
      className="table-input border-0 shadow-none py-1 font-inter w-100 text-center"
    />
  )
}

const TableRolls = ({
  rollsAux,
  setRollsAux,
  setModalAddRoll,
  errors,
  validated,
  rolls,
  fetchRolls,
  supply_type,
  fabric_id,
}) => {
  const [editing, setEditing] = useState({})
  const [rows, setRows] = useState([])
  const [openPopover, setOpenPopover] = useState({
    id: null,
  })

  const handleDeleteRow = async (index) => {
    const roll = rollsAux?.[index]
    const result = await Swal.fire({
      title: '<span class="font-montserrat fw-bold swal-title-text">Eliminar Rollo</span>',
      html: `<div class="font-inter swal-body-text">
                 Vas a quitar el rollo <strong>${roll?.name ?? ''}</strong>${roll?.supply_id?.name ? ` de la tela <strong>${roll.supply_id.name}</strong>` : ''} de esta orden de producción. Los metros que ibas a utilizar de este rollo dejarán de asignarse.<br/>
                 <div class="mt-2 swal-emphasis">¿Deseas eliminar el rollo?</div>
               </div>`,
      icon: 'warning',
      iconColor: '#f0dc2b',
      showCancelButton: true,
      buttonsStyling: false,
      customClass: {
        confirmButton: 'btn btn-danger px-4 py-2 mx-2 shadow-sm fw-bold font-poppins text-white',
        cancelButton: 'btn btn-light px-4 py-2 mx-2 shadow-sm fw-bold font-poppins',
        popup: 'rounded-4 border-0 shadow-lg',
      },
      confirmButtonText: 'Sí, eliminar',
      cancelButtonText: 'Cancelar',
      reverseButtons: true,
      backdrop: 'rgba(0,0,10,0.4)',
    })

    if (!result.isConfirmed) {
      Toast.fire({
        icon: 'info',
        title: 'Acción cancelada',
      })
      return false
    }

    setRollsAux((prev) => {
      const { [index]: deleted, ...restPrev } = prev
      return restPrev
    })

    Toast.fire({
      icon: 'success',
      title: 'Rollo eliminado correctamente',
    })
  }

  const loadRolls = async () => {
    if (rolls) return
    try {
      await fetchRolls(supply_type.id)
    } catch (error) {
      console.error(error)
    }
  }

  if (!supply_type) {
    return (
      <LoadingForm
        title="Cargando tipos de insumos"
        subtitle="Un momento mientras se carga la información..."
        height="400px"
      />
    )
  }

  const rollsArray = rollsAux ? Object.values(rollsAux) : []

  const totalMetros = rollsArray.reduce((sum, item) => {
    const val = parseFloat(item?.meters)
    return !isNaN(val) ? sum + val : sum
  }, 0)

  const totalDisponibles = rollsArray.reduce((sum, item) => {
    const val = parseFloat(item?.available)
    return !isNaN(val) ? sum + val : sum
  }, 0)

  const totalUtilizados = rollsArray.reduce((sum, item) => {
    const val = parseFloat(item?.utilized)
    return !isNaN(val) ? sum + val : sum
  }, 0)

  const withReal = rollsArray.some((item) => item?.real !== null && item?.real !== undefined)

  const totalReales = rollsArray.reduce((sum, item) => sum + Number(item?.real ?? 0), 0)

  return (
    <>
      <div className="bg-white border rounded-3 overflow-hidden mt-3 border-kanri">
        <div
          className={`table-card-header px-3 py-2 ${errors?.['rolls'] ? 'header-switch-container-error' : ''}`}
          style={{ borderBottom: '1px solid var(--kanri-gray-200)' }}
        >
          <div className="d-flex align-items-center text-center gap-2">
            <div className="bg-white p-2 rounded shadow-sm">
              <Shell className="text-kanri-red" size={18} />
            </div>
            <span
              className="fw-semibold font-montserrat justify-content-center gap-2 text-kanri-strong"
              style={{ fontSize: '.88rem' }}
            >
              ROLLOS DE TELA A UTILIZAR
            </span>
            {errors?.['rolls'] && (
              <CPopover
                visible={openPopover?.table === 'rolls'}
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
                    {errors?.['rolls'].map((err, i) => (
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
                      if (prev?.table === 'rolls') {
                        return null
                      }
                      return { table: 'rolls' }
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
              size="sm"
              className="d-flex align-items-center gap-2 px-3 shadow-sm font-inter"
              disabled={!fabric_id}
              onClick={async () => {
                setModalAddRoll(true)
                await loadRolls()
              }}
            >
              <Plus size={16} /> Agregar Rollo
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
                  className="text-center align-middle"
                  style={{ ...thStyle, minWidth: '250px' }}
                >
                  TELA
                </th>
                <th
                  colSpan={withReal ? 8 : 7}
                  className="text-center align-middle"
                  style={{ ...thStyleGroup }}
                >
                  ROLLO
                </th>
                <th
                  rowSpan={2}
                  className="text-center align-middle"
                  style={{ ...thStyle, minWidth: '90px' }}
                >
                  ACCIONES
                </th>
              </tr>
              <tr className="font-poppins">
                <th
                  className="text-center"
                  style={{
                    ...thStyleGroup,
                    minWidth: '120px',
                  }}
                >
                  NOMBRE
                </th>
                <th
                  className="text-center"
                  style={{
                    ...thStyleGroup,
                    minWidth: '120px',
                  }}
                >
                  UBICACIÓN
                </th>
                <th
                  className="text-center"
                  style={{
                    ...thStyleGroup,
                    minWidth: '120px',
                  }}
                >
                  COLOR
                </th>
                <th
                  className="text-center"
                  style={{
                    ...thStyleGroup,
                    minWidth: '120px',
                  }}
                >
                  ANCHO
                </th>
                <th
                  className="text-center"
                  style={{
                    ...thStyleGroup,
                    minWidth: '120px',
                  }}
                >
                  METROS
                </th>
                <th
                  className="text-center"
                  style={{
                    ...thStyleGroup,
                    minWidth: '100px',
                  }}
                >
                  DISPONIBLES
                </th>
                <th
                  className="text-center"
                  style={{
                    ...thStyleGroup,
                    minWidth: '100px',
                  }}
                >
                  UTILIZAR
                </th>
                {withReal && (
                  <th
                    className="text-center"
                    style={{
                      ...thStyleGroup,
                      minWidth: '100px',
                    }}
                  >
                    UTILIZADO REAL
                  </th>
                )}
              </tr>
            </thead>
            <tbody>
              {!!rollsAux && Object.values(rollsAux).length > 0 ? (
                <>
                  {Object.entries(rollsAux).map(([index, value]) => (
                    <tr key={index} className={value.is_new ? 'roll-row-new' : undefined}>
                      <td
                        key={`${index}-fabric`}
                        className={`py-2 px-2 text-muted text-center border-end border-light align-middle ${validated && errors?.[index]?.[field.field] ? 'table-cell-errors' : ''} ${validated === false ? (editing[index]?.includes(field.field) ? 'table-cell-modified' : rows.includes(index) ? 'table-cell-row-modified' : '') : ''}`}
                        style={{ minWidth: '350px' }}
                      >
                        <span className="table-input font-inter">
                          {nameWithDescription(value.supply_id)}{' '}
                        </span>
                      </td>
                      <td
                        key={`${index}-name`}
                        className={`py-2 px-2 text-muted text-center border-end border-light align-middle ${validated && errors?.[index]?.[field.field] ? 'table-cell-errors' : ''} ${validated === false ? (editing[index]?.includes(field.field) ? 'table-cell-modified' : rows.includes(index) ? 'table-cell-row-modified' : '') : ''}`}
                      >
                        <span className="table-input font-inter">{value.name}</span>
                      </td>
                      <td
                        key={`${index}-location`}
                        className={`py-2 px-2 text-muted text-center border-end border-light align-middle ${validated && errors?.[index]?.[field.field] ? 'table-cell-errors' : ''} ${validated === false ? (editing[index]?.includes(field.field) ? 'table-cell-modified' : rows.includes(index) ? 'table-cell-row-modified' : '') : ''}`}
                      >
                        <span className=" table-input font-inter">
                          {value.location && value.location !== '-' ? value.location : 'N/A'}
                        </span>
                      </td>
                      <td
                        key={`${index}-color`}
                        className={`py-2 px-2 text-muted text-center border-end border-light align-middle ${validated && errors?.[index]?.[field.field] ? 'table-cell-errors' : ''} ${validated === false ? (editing[index]?.includes(field.field) ? 'table-cell-modified' : rows.includes(index) ? 'table-cell-row-modified' : '') : ''}`}
                      >
                        <span className=" table-input font-inter">
                          {[value.color_id]
                            .flat()
                            .filter(Boolean)
                            .map((color) => color.name)
                            .join('-') || 'N/A'}
                        </span>
                      </td>
                      <td
                        key={`${index}-width`}
                        className={`py-2 px-2 text-muted text-center border-end border-light align-middle ${validated && errors?.[index]?.[field.field] ? 'table-cell-errors' : ''} ${validated === false ? (editing[index]?.includes(field.field) ? 'table-cell-modified' : rows.includes(index) ? 'table-cell-row-modified' : '') : ''}`}
                      >
                        <span className=" table-input font-inter">{value.width}</span>
                      </td>
                      <td
                        key={`${index}-meters`}
                        className={`py-2 px-2 text-muted text-center border-end border-light align-middle ${validated && errors?.[index]?.[field.field] ? 'table-cell-errors' : ''} ${validated === false ? (editing[index]?.includes(field.field) ? 'table-cell-modified' : rows.includes(index) ? 'table-cell-row-modified' : '') : ''}`}
                      >
                        <span className="table-input font-inter">{value.meters}</span>
                      </td>
                      <td
                        key={`${index}-available`}
                        className={`py-2 px-2 text-muted text-center border-end border-light align-middle ${validated && errors?.[index]?.[field.field] ? 'table-cell-errors' : ''} ${validated === false ? (editing[index]?.includes(field.field) ? 'table-cell-modified' : rows.includes(index) ? 'table-cell-row-modified' : '') : ''}`}
                      >
                        <span className="table-input font-inter">{value.available}</span>
                      </td>
                      <td
                        key={`${index}-used`}
                        className={`py-2 px-2 text-muted text-center border-end border-light align-middle ${validated && errors?.[index]?.[field.field] ? 'table-cell-errors' : ''} ${validated === false ? (editing[index]?.includes(field.field) ? 'table-cell-modified' : rows.includes(index) ? 'table-cell-row-modified' : '') : ''}`}
                      >
                        <RollUsedInput
                          key={`${index}-${value.utilized}`}
                          value={value.utilized}
                          available={value.available}
                          onCommit={(utilized) =>
                            setRollsAux((prev) => ({
                              ...prev,
                              [index]: {
                                ...prev[index],
                                utilized,
                              },
                            }))
                          }
                        />
                      </td>
                      {withReal && (
                        <td
                          key={`${index}-real`}
                          className="py-2 px-2 text-muted text-center border-end border-light align-middle"
                        >
                          <span className="table-input font-inter">{value.real ?? '—'}</span>
                        </td>
                      )}
                      <td
                        className={`py-2 px-4 border-light align-middle ${rows.includes(index) ? 'table-cell-row-modified' : ''}`}
                      >
                        <div className="d-flex justify-content-center align-items-center gap-2 h-100">
                          {value.from?.length > 0 && (
                            <CPopover
                              placement="top"
                              trigger="click"
                              title={
                                <span className="font-montserrat fw-bold fs-sm">
                                  Tela redistribuida
                                </span>
                              }
                              content={
                                <div className="font-inter fs-sm">
                                  {value.from.map((item, position) => (
                                    <div key={position}>
                                      {item.quantity} m vienen de la referencia {item.reference}
                                    </div>
                                  ))}
                                </div>
                              }
                            >
                              <button
                                type="button"
                                className="td-button-reasigned-edit"
                                aria-label="Ver de dónde viene la tela"
                              >
                                <CircleAlert size={16} />
                              </button>
                            </CPopover>
                          )}
                          <AppTooltip content="Eliminar" placement="top" className="font-inter">
                            <button
                              className="td-button-delete"
                              onClick={() => handleDeleteRow(index)}
                            >
                              <Trash2 size={16} />
                            </button>
                          </AppTooltip>
                        </div>
                      </td>
                    </tr>
                  ))}
                  <tr
                    className="bg-kanri-gray-50"
                    style={{ borderTop: '2px solid var(--kanri-gray-200)' }}
                  >
                    <td
                      colSpan={5}
                      className="py-3 px-4 border-end border-light text-end fw-bold font-montserrat text-dark fs-sm"
                    >
                      TOTALES:
                    </td>

                    <td className="py-3 px-2 text-center border-end border-light fw-bold font-inter fs-sm">
                      {totalMetros} m
                    </td>
                    <td className="py-3 px-2 text-center border-end border-light fw-bold font-inter fs-sm">
                      {totalDisponibles} m
                    </td>
                    <td className="py-3 px-2 text-center border-end border-light fw-bold font-inter fs-sm">
                      {totalUtilizados} m
                    </td>
                    {withReal && (
                      <td className="py-3 px-2 text-center border-end border-light fw-bold font-inter fs-sm">
                        {totalReales} m
                      </td>
                    )}
                    <td className=""></td>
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

export default TableRolls
