import { CFormInput, CButton, CFormTextarea, CFormCheck, CPopover } from '@coreui/react'
import AppTooltip from '@/components/AppTooltip'
import { BadgeAlert, Database, Info, Plus, Trash2 } from 'lucide-react'
import { useEffect, useState } from 'react'
import Swal from 'sweetalert2'
import { Toast } from '@/components/Toast'
import Select from 'react-select'
import { getSelectStylesInsert, thStyle } from '@/components/StyleManagementCollection'
import noOptions from '@/utils/noOptions'

const TableDinamicTechnicalSheet = ({
  process_id,
  structure,
  values,
  catalogsData,
  models,
  status,
  locked,
  setDinamicValues,
  dataGet,
  errors,
  validated,
  loadCatalog,
}) => {
  const [editing, setEditing] = useState({})
  const [rows, setRows] = useState([])
  const [openPopover, setOpenPopover] = useState({
    row: null,
    field: null,
  })

  useEffect(() => {
    Object.values(values || {}).forEach((value) => {
      structure?.body?.forEach((field) => {
        const modelParam = Object.values(models).find((model) => model.model === field.param)?.field
        const dependencyValue = field.param ? value?.[modelParam] : null

        if (
          field.type === 'selectdinamic' &&
          field.param &&
          dependencyValue &&
          !catalogsData[`${field.model}_${dependencyValue}`]
        ) {
          loadCatalog(field.model, modelParam, dependencyValue)
        }

        if (field.type !== 'derived') return

        const modelDepend = Object.values(models).find((model) => model.field === field.depend)
        const auxModelDepend = Object.values(models).find(
          (model) => model.model === modelDepend?.param,
        )
        const derivedValue =
          catalogsData[
            modelDepend?.param
              ? `${modelDepend?.model}_${value?.[auxModelDepend?.field]}`
              : `${modelDepend?.model}`
          ]?.[value?.[field.depend]]?.[field.column.replace(/_id$/, '')]
        const columnModel = modelDepend?.column_models?.[field.column?.replace(/_id$/, '')]

        if (
          columnModel &&
          value?.[field.field] &&
          Array.isArray(derivedValue) &&
          !derivedValue.some((opt) => String(opt.id) === String(value?.[field.field])) &&
          !catalogsData[columnModel]
        ) {
          loadCatalog?.(columnModel)
        }
      })
    })
  })

  const customFilterOption = (option, rawInput) => {
    const words = rawInput.toLowerCase().split(' ')
    const label = option.label.toLowerCase()
    return words.every((word) => label.includes(word))
  }

  const clearChildren = (row, parentField) => {
    structure.body.forEach((item) => {
      let depends = false

      if (item.param) {
        const modelParam = Object.values(models).find((model) => model.model === item.param)?.field

        if (modelParam === parentField) {
          depends = true
        }
      }

      if (item.depend === parentField) {
        depends = true
      }

      if (depends) {
        row[item.field] = null

        clearChildren(row, item.field)
      }
    })
  }

  const handleChange = (aux, field, value) => {
    setRows((prev) => (prev.includes(aux) ? prev : [...prev, aux]))
    setEditing((prev) => ({
      ...prev,
      [aux]: prev[aux]?.includes(field) ? prev[aux] : [...(prev[aux] || []), field],
    }))
    setDinamicValues((prev) => {
      prev[process_id][aux][field] = value
      structure.body
        .filter((f) => f.type === 'derived')
        .forEach((f) => {
          const modelDepend = Object.values(models).find((model) => model.field === f.depend)

          const auxModelDepend = Object.values(models).find(
            (model) => model.model === modelDepend?.param,
          )

          const derivedValue =
            catalogsData[
              modelDepend?.param
                ? `${modelDepend.model}_${prev[process_id][aux][auxModelDepend?.field]}`
                : modelDepend?.model
            ]?.[prev[process_id][aux][f.depend]]?.[f.column]
          if (!Array.isArray(derivedValue)) {
            prev[process_id][aux][f.field] = derivedValue ?? null
          }
        })

      clearChildren(prev[process_id][aux], field)
      return prev
    })
  }

  const handleDeleteRow = async (index) => {
    const position = Object.keys(values || {}).indexOf(String(index)) + 1
    const result = await Swal.fire({
      title: 'Eliminar Registro',
      html: `<div style="font-size:14px">
                 Vas a eliminar el <strong>registro ${position}</strong> de la tabla <strong>${structure?.header?.trim() || 'de este proceso'}</strong> de la ficha técnica, con la información que ingresaste en él.<br/>
                 <strong>¿Deseas eliminar el registro?</strong>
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

    setDinamicValues((prev) => {
      const { [index]: deleted, ...restPrev } = prev[process_id]
      return {
        ...prev,
        [process_id]: {
          ...restPrev,
        },
      }
    })

    Toast.fire({
      icon: 'success',
      title: 'Registro eliminado correctamente',
    })
  }

  useEffect(() => {
    const closePopover = () => setOpenPopover(null)

    document.addEventListener('click', closePopover)

    return () => {
      document.removeEventListener('click', closePopover)
    }
  }, [])

  return (
    <div className="bg-white border rounded-3 overflow-hidden border-kanri">
      {structure?.header && (
        <div className="p-2 bg-light border-bottom d-flex flex-wrap align-items-center justify-content-between gap-2">
          <div className="d-flex align-items-center gap-3 flex-grow-1">
            <div className="bg-white p-2 rounded shadow-sm">
              <Database className="text-kanri-red" size={18} />
            </div>
            <div className="d-flex flex-column w-100">
              <div className="d-flex align-items-center gap-2">
                <div className="position-relative flex-grow-1" style={{ maxWidth: '300px' }}>
                  <span
                    size="sm"
                    className="fw-bold font-poppins shadow-none transition-all border-0 p-0 bg-transparent custom-input-readonly text-kanri-red"
                    style={{ fontSize: '17px', minWidth: '200px' }}
                  >
                    {structure?.header || ''}
                  </span>
                </div>
              </div>
            </div>
          </div>
          {!locked && (
            <div className="d-flex align-items-center gap-2">
              <CButton
                color="primary"
                size="sm"
                className="d-flex align-items-center gap-2 px-3 shadow-sm font-inter"
                onClick={() => {
                  const ids = Object.values(values ?? {}).map((item) => Number(item.id))
                  const newId = ids.length === 0 ? 1 : Math.max(...ids) + 1

                  setDinamicValues((prev) => ({
                    ...prev,
                    [process_id]: {
                      ...prev[process_id],
                      [newId]: {
                        id: newId,
                      },
                    },
                  }))
                }}
                disabled={!status}
              >
                <Plus size={16} /> Agregar Fila
              </CButton>
            </div>
          )}
        </div>
      )}
      <div className="table-responsive">
        {structure?.body?.length > 0 ? (
          <table className="table table-hover align-middle mb-0 text-center font-inter grid-table-management">
            <thead>
              <tr className="font-poppins">
                {structure?.body?.map((field) => (
                  <th
                    key={field.id}
                    className="text-center align-middle text-uppercase text-nowrap"
                    style={{ ...thStyle, minWidth: '270px' }}
                  >
                    {field.label}
                    {field.rules.includes('required') && (
                      <span className="text-danger fw-bold ms-1" title="Requerido">
                        *
                      </span>
                    )}
                  </th>
                ))}
                {!locked && (
                  <th
                    className="text-center align-middle text-uppercase"
                    style={{ ...thStyle, width: '100px' }}
                  >
                    Acciones
                  </th>
                )}
              </tr>
            </thead>
            <tbody>
              {!!values && Object.values(values).length > 0 ? (
                Object.entries(values).map(([index, value]) => (
                  <tr key={index}>
                    {structure?.body?.map((field, aux) => {
                      const modelParam = Object.values(models).find(
                        (model) => model.model === field.param,
                      )?.field

                      const dependencyValue = field.param ? value?.[modelParam] : null

                      const options =
                        field.type === 'select'
                          ? Object.values(field.options || {}).map((opt) => ({
                              value: opt.trim(),
                              label: opt.trim(),
                            }))
                          : !field.param
                            ? Object.values(catalogsData?.[field.model] || {})
                                .filter(
                                  (opt) =>
                                    !opt.deleted_at ||
                                    String(opt.id) === String(value?.[field.field]),
                                )
                                .map((opt) => {
                                  const optionPath = Object.entries(models).find(
                                    ([_, value]) => value?.model === field?.model,
                                  )?.[1]?.option
                                  return {
                                    value: opt.id,
                                    label: dataGet(optionPath, opt, ''),
                                  }
                                })
                            : Object.values(
                                catalogsData?.[`${field.model}_${dependencyValue}`] || {},
                              )
                                .filter(
                                  (opt) =>
                                    !opt.deleted_at ||
                                    String(opt.id) === String(value?.[field.field]),
                                )
                                .map((opt) => {
                                  const optionPath = Object.entries(models).find(
                                    ([_, value]) => value?.model === field?.model,
                                  )?.[1]?.option
                                  return {
                                    value: opt.id,
                                    label: dataGet(optionPath, opt, ''),
                                  }
                                })

                      const optionsLoaded =
                        field.type !== 'selectdinamic' ||
                        catalogsData?.[
                          field.param ? `${field.model}_${dependencyValue}` : field.model
                        ] !== undefined
                      const isParamReady = (!field.param || !!value?.[modelParam]) && optionsLoaded

                      const modelDepend = Object.values(models).find(
                        (model) => model.field === field.depend,
                      )

                      const auxModelDepend = Object.values(models).find(
                        (model) => model.model === modelDepend.param,
                      )

                      const derivedValue =
                        catalogsData[
                          modelDepend.param
                            ? `${modelDepend?.model}_${value?.[auxModelDepend?.field]}`
                            : `${modelDepend?.model}`
                        ]?.[value?.[field?.depend]]?.[field.column.replace(/_id$/, '')]
                      const isArray = Array.isArray(derivedValue)
                      const columnModel =
                        modelDepend?.column_models?.[field.column?.replace(/_id$/, '')]
                      const savedDerived = isArray
                        ? derivedValue.some(
                            (opt) => String(opt.id) === String(value?.[field.field]),
                          )
                        : true

                      const derivedOptions = isArray
                        ? [
                            ...derivedValue,
                            ...(savedDerived || !catalogsData[columnModel]?.[value?.[field.field]]
                              ? []
                              : [catalogsData[columnModel][value[field.field]]]),
                          ].map((opt) => ({
                            value: opt.id,
                            label: !opt.settings?.code
                              ? opt.name
                              : `${opt.settings.code} - ${opt.name}`,
                          }))
                        : []

                      const error_data_cell =
                        errors?.[
                          `technical_sheet_details.${process_id}.settings.dinamic.values.${index}.${field.field}`
                        ]

                      return (
                        <td
                          key={aux}
                          className={`table-cell ${validated && error_data_cell ? 'table-cell-errors' : ''} ${validated === false ? (editing[index]?.includes(field.field) ? 'table-cell-modified' : rows.includes(index) ? 'table-cell-row-modified' : '') : ''}`}
                          style={{ minWidth: '270px' }}
                        >
                          <div className="d-flex align-items-center gap-2">
                            {field.type !== 'select' && field.type !== 'selectdinamic' ? (
                              field.type === 'textarea' ? (
                                <CFormTextarea
                                  size="sm"
                                  rows={1}
                                  value={value?.[field.field]}
                                  placeholder={status ? 'Ingrese...' : 'N/A'}
                                  onChange={(e) => handleChange(index, field.field, e.target.value)}
                                  disabled={!status}
                                  className="table-input border-0 shadow-none px-2 py-2 font-inter cursor-pointer me-auto w-100 h-100 custom-input text-center"
                                />
                              ) : field.type === 'boolean' ? (
                                <CFormCheck
                                  checked={
                                    value?.[field.field] === true || value?.[field.field] === 'true'
                                  }
                                  onChange={(e) =>
                                    handleChange(index, field.field, e.target.checked)
                                  }
                                  disabled={!status}
                                  className="table-input border-0 shadow-none px-2 py-2 font-inter cursor-pointer me-auto w-100 h-100 custom-input"
                                />
                              ) : field.type === 'derived' ? (
                                isArray ? (
                                  <Select
                                    noOptionsMessage={noOptions('opciones')}
                                    value={
                                      derivedOptions.find(
                                        (opt) => String(opt.value) === String(value?.[field.field]),
                                      ) || ''
                                    }
                                    options={derivedOptions.filter(
                                      (opt) =>
                                        derivedValue.some(
                                          (item) => String(item.id) === String(opt.value),
                                        ) || String(opt.value) === String(value?.[field.field]),
                                    )}
                                    onChange={(selected) =>
                                      handleChange(index, field.field, selected?.value ?? null)
                                    }
                                    isSearchable
                                    filterOption={customFilterOption}
                                    className="font-inter w-100 fs-xs"
                                    style={{ with: '100%' }}
                                    placeholder={status ? 'Seleccione una opción' : 'N/A'}
                                    menuPortalTarget={document.body}
                                    menuPosition="fixed"
                                    styles={{
                                      ...getSelectStylesInsert(),
                                      valueContainer: (base, state) =>
                                        status || state.hasValue
                                          ? base
                                          : { ...base, justifyContent: 'center' },
                                      placeholder: (base) =>
                                        status ? base : { ...base, textAlign: 'center' },
                                    }}
                                    isDisabled={!status || !isParamReady}
                                  />
                                ) : (
                                  <CFormInput
                                    size="sm"
                                    type="text"
                                    value={derivedValue?.name ?? derivedValue ?? ''}
                                    placeholder="N/A"
                                    disabled
                                    className="table-input border-0 shadow-none px-2 py-2 font-inter cursor-pointer me-auto w-100 h-100 custom-input text-center"
                                  />
                                )
                              ) : (
                                <CFormInput
                                  size="sm"
                                  type={field.type}
                                  value={value?.[field.field]}
                                  placeholder={status ? 'Ingrese...' : 'N/A'}
                                  disabled={!status}
                                  onChange={(e) => handleChange(index, field.field, e.target.value)}
                                  className="table-input border-0 shadow-none px-2 py-2 font-inter cursor-pointer me-auto w-100 h-100 custom-input text-center"
                                />
                              )
                            ) : (
                              <Select
                                noOptionsMessage={noOptions('opciones')}
                                value={
                                  options.find(
                                    (opt) => String(opt.value) === String(value?.[field.field]),
                                  ) || ''
                                }
                                options={options}
                                onChange={(selected) => {
                                  handleChange(index, field.field, selected?.value ?? null)
                                }}
                                isSearchable
                                filterOption={customFilterOption}
                                className="font-inter w-100 fs-xs"
                                style={{ with: '100%' }}
                                placeholder={status ? 'Seleccione una opción' : 'N/A'}
                                menuPortalTarget={document.body}
                                menuPosition="fixed"
                                styles={{
                                  ...getSelectStylesInsert(),
                                  valueContainer: (base, state) =>
                                    status || state.hasValue
                                      ? base
                                      : { ...base, justifyContent: 'center' },
                                  placeholder: (base) =>
                                    status ? base : { ...base, textAlign: 'center' },
                                }}
                                isDisabled={!status || !isParamReady}
                              />
                            )}
                            {error_data_cell && (
                              <CPopover
                                visible={
                                  openPopover?.row === index && openPopover?.field === field.field
                                }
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
                                      if (prev?.row === index && prev?.field === field.field) {
                                        return null
                                      }
                                      return {
                                        row: index,
                                        field: field.field,
                                      }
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
                    {!locked && (
                      <td
                        className={`table-cell ${rows.includes(index) ? 'table-cell-row-modified' : ''}`}
                        style={{ width: '100px' }}
                      >
                        <div className="d-flex justify-content-center align-items-center h-100">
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
                    )}
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={structure.body.length + (locked ? 0 : 1)} className="text-muted p-4">
                    Sin registros
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        ) : (
          <div className="p-5 text-center bg-light rounded-bottom">
            <div className="mb-3">
              <Info size={40} className="text-muted opacity-50" />
            </div>
            <h6 className="font-montserrat fw-bold text-secondary">Tabla no definida</h6>
          </div>
        )}
      </div>
    </div>
  )
}

export default TableDinamicTechnicalSheet
