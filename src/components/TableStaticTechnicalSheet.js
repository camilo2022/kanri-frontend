import { CFormInput, CFormTextarea, CFormCheck, CPopover } from '@coreui/react'
import { BadgeAlert, Info } from 'lucide-react'
import { useEffect, useState } from 'react'
import Select from 'react-select'
import { getSelectStylesInsert, thStyle } from '@/components/StyleManagementCollection'
import noOptions from '@/utils/noOptions'

const insertSelectStyles = getSelectStylesInsert()

const centeredSelectStyles = {
  ...insertSelectStyles,
  singleValue: (base, state) => ({
    ...insertSelectStyles.singleValue(base, state),
    textAlign: 'center',
  }),
  valueContainer: (base, state) => (state.hasValue ? base : { ...base, justifyContent: 'center' }),
  placeholder: (base) => ({ ...base, textAlign: 'center' }),
}

const TableStaticTechnicalSheet = ({
  process_id,
  structure,
  setStaticValues,
  values,
  catalogsData,
  models,
  status,
  dataGet,
  errors,
}) => {
  const [openPopover, setOpenPopover] = useState({
    field: null,
  })

  const customFilterOption = (option, rawInput) => {
    const words = rawInput.toLowerCase().split(' ')
    const label = option.label.toLowerCase()
    return words.every((word) => label.includes(word))
  }

  const handleChange = (field, value) => {
    setStaticValues((prev) => ({
      ...prev,
      [process_id]: {
        ...prev[process_id],
        [field]: value,
      },
    }))
  }

  useEffect(() => {
    const closePopover = () => setOpenPopover(null)
    document.addEventListener('click', closePopover)
    return () => {
      document.removeEventListener('click', closePopover)
    }
  }, [])

  return (
    <div className="bg-white border rounded-3 overflow-hidden border-kanri font-inter w-100">
      {(structure?.body?.length ?? 0) > 0 || Object.keys(structure?.header || {}).length > 0 ? (
        <div className="table-responsive">
          <table className="w-100" style={{ minWidth: 'max-content', borderCollapse: 'collapse' }}>
            <thead>
              <tr>
                <th
                  colSpan={structure?.header?.colspan}
                  className="p-3 text-center font-inter position-relative fw-bold text-kanri-red text-uppercase"
                  style={{
                    fontSize: '17px',
                    backgroundColor: 'var(--kanri-gray-50)',
                    borderBottom: '1px solid var(--kanri-gray-200)',
                  }}
                >
                  {structure?.header.label || ''}
                </th>
              </tr>
            </thead>
            {structure.body?.length > 0 ? (
              <tbody>
                {structure.body?.map((row, i) => (
                  <tr key={i}>
                    {row.map((cell, j) => {
                      const cellBaseStyle = {
                        padding: '15px',
                        border: '1px solid var(--kanri-gray-200)',
                        verticalAlign: 'middle',
                        textAlign: 'center',
                        position: 'relative',
                      }
                      const options =
                        cell.type === 'select'
                          ? Object.values(cell.options).map((opt) => ({
                              value: opt.trim(),
                              label: opt.trim(),
                            }))
                          : Object.values(catalogsData[cell.model] || {})
                              .filter(
                                (opt) =>
                                  !opt.deleted_at ||
                                  String(opt.id) === String(values?.[cell.field]),
                              )
                              .map((opt) => {
                                const optionPath = Object.entries(models).find(
                                  ([_, value]) => value?.model === cell?.model,
                                )?.[1]?.option

                                return {
                                  value: opt.id,
                                  label: dataGet(optionPath, opt, ''),
                                }
                              }) || []

                      const nextCell = row[j + 1]
                      const isRequired =
                        cell.cell === 'th' &&
                        nextCell?.cell === 'td' &&
                        nextCell?.rules?.includes('required')

                      const error_data_cell =
                        cell.cell === 'td'
                          ? errors?.[
                              `technical_sheet_details.${process_id}.settings.static.values.${cell.field}`
                            ]
                          : null

                      return (
                        <td
                          key={j}
                          colSpan={cell.colspan}
                          rowSpan={cell.rowspan}
                          style={{
                            ...cellBaseStyle,
                            backgroundColor:
                              cell.cell === 'th'
                                ? 'var(--kanri-gray-50)'
                                : error_data_cell
                                  ? 'var(--kanri-danger-soft)'
                                  : 'var(--kanri-surface)',
                          }}
                          className="preview-cell"
                        >
                          <div className="d-flex align-items-center w-100 gap-2">
                            <div className="flex-grow-1">
                              <div className="d-flex align-items-center justify-content-center">
                                {cell.cell === 'th' ? (
                                  <span
                                    className="text-uppercase font-poppins"
                                    style={{
                                      color: thStyle.color,
                                      fontSize: thStyle.fontSize,
                                      fontWeight: thStyle.fontWeight,
                                    }}
                                  >
                                    {cell.label}{' '}
                                    {isRequired && (
                                      <span className="text-danger fw-bold" title="Requerido">
                                        *
                                      </span>
                                    )}
                                  </span>
                                ) : (
                                  <div
                                    className="d-flex align-items-center gap-2"
                                    style={{ minWidth: '100%' }}
                                  >
                                    {cell.type !== 'select' && cell.type !== 'selectdinamic' ? (
                                      cell.type === 'textarea' ? (
                                        <CFormTextarea
                                          size="sm"
                                          value={values?.[cell.field]}
                                          placeholder={status ? 'Ingrese...' : 'N/A'}
                                          onChange={(e) => handleChange(cell.field, e.target.value)}
                                          disabled={!status}
                                          className="table-input border-0 shadow-none px-2 py-2 font-inter cursor-pointer w-100 h-100 custom-input text-center"
                                        />
                                      ) : cell.type === 'boolean' ? (
                                        <CFormCheck
                                          checked={values?.[cell.field]}
                                          onChange={(e) =>
                                            handleChange(cell.field, e.target.checked)
                                          }
                                          disabled={!status}
                                          className="table-check"
                                        />
                                      ) : (
                                        <CFormInput
                                          size="sm"
                                          type={cell.type}
                                          placeholder={status ? 'Ingrese...' : 'N/A'}
                                          onChange={(e) => handleChange(cell.field, e.target.value)}
                                          value={values?.[cell.field]}
                                          disabled={!status}
                                          className="table-input border-0 shadow-none px-2 py-2 font-inter cursor-pointer w-100 h-100 custom-input text-center"
                                        />
                                      )
                                    ) : (
                                      <Select
                                        noOptionsMessage={noOptions(`opciones de ${cell.label}`)}
                                        value={options.find(
                                          (opt) =>
                                            String(opt.value) === String(values?.[cell.field]),
                                        )}
                                        options={options}
                                        onChange={(selected) =>
                                          handleChange(cell.field, selected?.value ?? null)
                                        }
                                        isSearchable
                                        filterOption={customFilterOption}
                                        className="font-inter w-100 fs-xs"
                                        style={{ with: '100%' }}
                                        placeholder={status ? 'Seleccione...' : 'N/A'}
                                        menuPortalTarget={document.body}
                                        menuPosition="fixed"
                                        styles={centeredSelectStyles}
                                        isDisabled={
                                          !status ||
                                          (cell.type === 'selectdinamic' &&
                                            catalogsData[cell.model] === undefined)
                                        }
                                      />
                                    )}
                                  </div>
                                )}
                              </div>
                            </div>
                            {error_data_cell && (
                              <CPopover
                                visible={openPopover?.field === cell?.field}
                                placement="top"
                                onHide={() => setOpenPopover(null)}
                                trigger="focus"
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
                                    {error_data_cell.map((err, i) => (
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
                                  style={{ color: '#ef4444' }}
                                  onClick={(e) => {
                                    e.stopPropagation()
                                    setOpenPopover((prev) => {
                                      if (prev?.field === cell?.field) {
                                        return null
                                      }
                                      return { field: cell?.field }
                                    })
                                  }}
                                >
                                  <BadgeAlert size={16} />
                                </span>
                              </CPopover>
                            )}
                          </div>
                        </td>
                      )
                    })}
                  </tr>
                ))}
              </tbody>
            ) : (
              <tbody>
                <tr>
                  <td colSpan={structure.header?.colspan}>
                    <div className="p-5 text-center bg-light rounded-bottom">
                      <div className="mb-3">
                        <Info size={40} className="text-muted opacity-50" />
                      </div>

                      <h6 className="font-montserrat fw-bold text-secondary">
                        Aún no hay una estructura definida
                      </h6>
                    </div>
                  </td>
                </tr>
              </tbody>
            )}
          </table>
        </div>
      ) : (
        <div className="p-5 text-center bg-light rounded-bottom">
          <div className="mb-3">
            <Info size={40} className="text-muted opacity-50" />
          </div>
          <h6 className="font-montserrat fw-bold text-secondary">Tabla no definida</h6>
        </div>
      )}
    </div>
  )
}

export default TableStaticTechnicalSheet
