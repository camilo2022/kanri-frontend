import {
  CFormInput,
  CButton,
  CModal,
  CModalTitle,
  CModalBody,
  CModalFooter,
  CForm,
  CCol,
  CFormLabel,
  CFormFeedback,
  CPopover,
} from '@coreui/react'
import {
  Plus,
  TextInitial,
  BadgeAlert,
  BadgeCheck,
  Save,
  ArrowDownRight,
  ArrowRightLeft,
  Edit,
} from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'
import useModalPresence from '@/hooks/useModalPresence'
import ModalAddReassignmentCurve, {
  getReassignableOrders,
  reassignableProductsParams,
} from '@/components/ModalAddReassignmentCurve'
import { thStyle, thStyleGroup } from '@/components/StyleManagementCollection'
import Select from 'react-select'
import { getSelectStylesInsertUniq } from '@/components/StyleManagementCollection'
import noOptions from '@/utils/noOptions'
import ModalHeader from '@/components/ModalHeader'

const TransformationReassignmentCurve = ({
  production_order,
  technical_sheet,
  sizes_now,
  errors,
  trademarks,
  data,
  setData,
  formData,
  dataNew,
  setDataNew,
  hasReassignment,
  setHasReassignment,
  products,
  fetchProducts,
  formDataStara,
  setFormDataStara,
  productStara,
  setProductStara,
}) => {
  const [modalAddProductStara, setModalAddProductStara] = useState(false)
  const [focusedInput, setFocusedInput] = useState(null)
  const [openPopover, setOpenPopover] = useState({
    id: null,
  })
  const [modalAddSpecification, setModalAddSpecification] = useState(false)
  const showModalAddSpecification = useModalPresence(modalAddSpecification)
  const [selectedReference, setSelectedReference] = useState(null)
  const [selectedReferences, setSelectedReferences] = useState([])

  const [validatedAdd, setValidatedAdd] = useState(null)

  const isInvalidTrademarkStara = !!errors?.['product_stara.trademark_id']
  const isValidTrademarkStara =
    !errors?.['product_stara.trademark_id'] && !!formDataStara.trademark_id && validatedAdd
  const isInvalidCategoryStara = validatedAdd
  const isValidCategoryStara = validatedAdd
  const isInvalidSubcategoryStara = !!errors?.['product_stara.subcategory_id']
  const isValidSubcategoryStara = !errors?.['product_stara.subcategory_id'] && validatedAdd

  const getCodeErrors = (code) => {
    if (!code) {
      return ['Es obligatorio.']
    }

    const trademark = trademarks?.find((item) => item.id === formDataStara.trademark_id)

    if (!trademark) {
      return ['No se encontró la marca STARA DENIM.']
    }

    const validations = trademark.settings?.validations ?? []
    const isValid = validations.some((validation) =>
      new RegExp(validation.regex.slice(1, validation.regex.lastIndexOf('/'))).test(code),
    )

    return isValid
      ? []
      : [
          `No cumple con ninguna de las validaciones:\n• ${validations
            .map((validation) => validation.message)
            .join('\n• ')}`,
        ]
  }

  const codeErrors = validatedAdd ? getCodeErrors(formDataStara.code) : []

  const openModalAddProductStara = () => {
    setFormDataStara({
      code: productStara?.code ?? '',
      trademark_id: trademarks?.find((trademark) => trademark.name === 'STARA DENIM')?.id ?? null,
    })
    setValidatedAdd(null)
    setModalAddProductStara(true)
  }

  const closeModalAddProductStara = () => {
    setModalAddProductStara(false)
    setValidatedAdd(null)
  }

  const saveProductStara = () => {
    setValidatedAdd(true)

    if (getCodeErrors(formDataStara.code).length > 0) {
      return
    }

    closeModalAddProductStara()
    setProductStara({
      code: formDataStara.code,
      trademark_id: formDataStara.trademark_id,
    })
  }

  const handleChange = (rowIndex, sizeId, value) => {
    const inputQuantity = value === '' ? 0 : Number(value)

    setData((prev) =>
      prev.map((row, index) => {
        if (index !== rowIndex) return row

        return {
          ...row,
          sizes: {
            ...row.sizes,
            [sizeId]: {
              ...row.sizes[sizeId],
              quantity: inputQuantity,
            },
          },
        }
      }),
    )
  }

  const targetProduct = useMemo(
    () => ({
      id: formData.reference,
      code: formData.reference,
      subcategory_id: technical_sheet.product.subcategory_id,
      trademark: technical_sheet.product.trademark,
    }),
    [formData.reference, technical_sheet],
  )

  const targetProductStara = useMemo(
    () => (productStara ? { id: productStara.code, code: productStara.code } : null),
    [productStara],
  )

  const hasReassignableOrders = useMemo(
    () => getReassignableOrders(products, targetProduct, production_order.id).length > 0,
    [products, targetProduct, production_order.id],
  )

  useEffect(() => {
    if (!products) {
      fetchProducts(reassignableProductsParams(targetProduct, technical_sheet.product.id))
    }
  }, [])

  const openReassignment = () => {
    setSelectedReference({
      label: `${technical_sheet.product.code}-${production_order.cut}`,
      value: production_order.id,
    })
    setModalAddSpecification(true)
  }

  const handleChangeReference = (location, value) => {
    setData((prev) =>
      prev.map((row) => {
        if (row.location !== location) return row

        return {
          ...row,
          ['product_id']: value,
        }
      }),
    )
  }

  const options = formData.reference
    ? [
        {
          value: null,
          label: '-',
        },
        {
          value: formData.reference,
          label: formData.reference,
        },
      ]
    : []

  const options_stara = productStara
    ? [
        {
          value: null,
          label: '-',
        },
        {
          value: productStara.code,
          label: productStara.code,
        },
      ]
    : []

  return (
    <>
      <div>
        {sizes_now?.length > 0 && (
          <>
            <div className="d-flex flex-wrap align-items-center justify-content-between gap-2 mb-2">
              <span className="badge bg-success text-white fw-bold px-2 py-2 rounded text-wrap text-start">
                <ArrowDownRight size={14} className="me-1" /> ESPECIFICACIONES DE CURVA
              </span>
              {formData.reference && hasReassignableOrders && (
                <CButton
                  size="sm"
                  className="d-flex align-items-center gap-2 px-3 shadow-sm text-white"
                  color="primary"
                  onClick={openReassignment}
                >
                  {hasReassignment ? <Edit size={14} /> : <ArrowRightLeft size={14} />}
                  {hasReassignment ? 'Editar Reasignación' : 'Reasignar Lote'}
                </CButton>
              )}
            </div>
            <div className="table-responsive border rounded">
              <table
                className="table align-middle mb-0 w-100"
                style={{ borderCollapse: 'separate', borderSpacing: 0 }}
              >
                <thead className="bg-kanri-gray-50">
                  <tr className="font-poppins">
                    <th
                      rowSpan={2}
                      className="text-center align-middle"
                      style={{ ...thStyle, minWidth: '100px' }}
                    >
                      -
                    </th>
                    <th
                      rowSpan={2}
                      className="text-center align-middle"
                      style={{ ...thStyle, minWidth: '200px' }}
                    >
                      REFERENCIA
                    </th>
                    <th
                      colSpan={sizes_now.length}
                      className="text-center align-middle"
                      style={{ ...thStyleGroup }}
                    >
                      TALLAS
                    </th>
                    <th
                      rowSpan={2}
                      className="text-center align-middle"
                      style={{ ...thStyle, minWidth: '90px' }}
                    >
                      TOTAL
                    </th>
                  </tr>
                  <tr className="font-poppins">
                    {sizes_now.map((size) => {
                      return (
                        <th
                          key={size.id}
                          className="text-center"
                          style={{
                            ...thStyleGroup,
                            minWidth: '100px',
                          }}
                        >
                          {size.name}
                        </th>
                      )
                    })}
                  </tr>
                </thead>
                <tbody>
                  {data?.map((row, rowIndex) => (
                    <tr
                      key={row.location}
                      className={`font-inter ${errors?.[row.location] ? 'table-row-error' : ''}`}
                    >
                      <td
                        className={`justify-content-between gap-2 text-center align-middle ${errors?.[row.location] ? 'd-flex' : ''}`}
                        style={{ ...thStyle, minWidth: '100px' }}
                      >
                        {row.location || '-'}
                        {errors?.[row.location] && (
                          <CPopover
                            visible={openPopover?.location === row.location}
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
                                {errors?.[row.location].map((err, i) => (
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
                                  if (prev?.location === row.location) {
                                    return null
                                  }
                                  return { location: row.location }
                                })
                              }}
                            >
                              <BadgeAlert size={16} />
                            </span>
                          </CPopover>
                        )}
                      </td>
                      <td className="py-2 px-2 text-muted text-center border-end border-light align-middle fs-sm">
                        {row.location !== 'STARA' ? (
                          <Select
                            noOptionsMessage={noOptions('referencias')}
                            value={
                              options.find((option) => option.value === row.product_id) ?? null
                            }
                            options={options}
                            onChange={(selected) =>
                              handleChangeReference(row.location, selected.value)
                            }
                            isSearchable
                            className="font-inter w-100"
                            placeholder="Seleccione..."
                            menuPortalTarget={document.body}
                            menuPosition="fixed"
                            styles={getSelectStylesInsertUniq()}
                          />
                        ) : options_stara.length > 0 ? (
                          <Select
                            noOptionsMessage={noOptions('referencias')}
                            value={
                              options_stara.find((option) => option.value === row.product_id) ??
                              null
                            }
                            options={options_stara}
                            onChange={(selected) =>
                              handleChangeReference(row.location, selected.value)
                            }
                            isSearchable
                            className="font-inter w-100"
                            placeholder="Seleccione..."
                            menuPortalTarget={document.body}
                            menuPosition="fixed"
                            styles={getSelectStylesInsertUniq()}
                          />
                        ) : (
                          <CButton
                            color="primary"
                            variant="outline"
                            size="sm"
                            className="d-inline-flex align-items-center gap-1 py-1 px-2 border-dashed"
                            style={{
                              fontSize: '0.78rem',
                              fontWeight: '500',
                              borderStyle: 'dashed',
                            }}
                            onClick={openModalAddProductStara}
                          >
                            <Plus size={14} />
                            <span>Agregar producto</span>
                          </CButton>
                        )}
                      </td>
                      {sizes_now.map((size) => (
                        <td
                          key={size.id}
                          className="py-2 px-2 text-muted text-center border-end border-light align-middle"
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
                                : row.sizes[size.id]?.quantity
                            }
                            className="table-input border-0 shadow-none py-1 font-inter w-100 text-center"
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
                            disabled={!row.product_id || hasReassignment}
                          />
                        </td>
                      ))}
                      <td className="table-input-spc py-2 px-2 text-muted text-center border-end border-light align-middle fw-bold">
                        {Object.values(row.sizes || {}).reduce((acc, size) => {
                          return acc + size.quantity
                        }, 0)}
                      </td>
                    </tr>
                  ))}
                  <tr className="font-poppins">
                    <td colSpan={2} className="text-center align-middle" style={{ ...thStyle }}>
                      TOTALES:
                    </td>
                    {sizes_now.map((size) => {
                      return (
                        <td
                          key={size.id}
                          className="py-3 px-2 text-center border-end border-light fw-bold font-inter fs-sm"
                        >
                          {data?.reduce((acc, row) => {
                            return acc + row.sizes[size.id]?.quantity
                          }, 0)}
                        </td>
                      )
                    })}
                    <td className="text-primary py-3 px-2 text-center border-end border-light fw-bold font-inter fs-sm">
                      {data?.reduce((total, row) => {
                        return (
                          total +
                          sizes_now.reduce((subtotal, size) => {
                            return subtotal + Number(row.sizes[size.id]?.quantity || 0)
                          }, 0)
                        )
                      }, 0)}
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
          </>
        )}
      </div>
      {showModalAddSpecification && (
        <ModalAddReassignmentCurve
          products={products}
          product={targetProduct}
          sizes={sizes_now}
          setData={setData}
          errors={errors}
          modalAddSpecification={modalAddSpecification}
          setModalAddSpecification={setModalAddSpecification}
          selectedReference={selectedReference}
          setSelectedReference={setSelectedReference}
          product_stara={targetProductStara}
          setModalAddProduct={setModalAddProductStara}
          dataNew={dataNew}
          setDataNew={setDataNew}
          selectedReferences={selectedReferences}
          setSelectedReferences={setSelectedReferences}
          hasReassignment={hasReassignment || dataNew?.length > 0}
          setHasReassignment={setHasReassignment}
          origin_production_order_id={production_order.id}
        />
      )}
      <CModal
        visible={modalAddProductStara}
        onClose={closeModalAddProductStara}
        alignment="center"
        className="font-montserrat"
      >
        <ModalHeader className="modal-header-soft">
          <CModalTitle className="modal-title-soft">Crear Producto</CModalTitle>
        </ModalHeader>
        <CModalBody className="px-3 px-md-4 py-1">
          <CForm className="row g-3 needs-validation px-0 py-3 p-md-4">
            <CCol md={12}>
              <CFormLabel
                htmlFor="field-code"
                className="d-flex gap-2 font-inter align-items-center"
              >
                <TextInitial size={15} /> Referencia
                <span className="required-mark">*</span>
              </CFormLabel>
              <CFormInput
                id="field-code"
                type="text"
                name="code"
                value={formDataStara.code}
                onChange={(e) => {
                  const code = e.target.value.toUpperCase()
                  setFormDataStara((prev) => ({ ...prev, code }))
                }}
                invalid={codeErrors.length > 0 || !!errors?.['product_stara.code']}
                valid={codeErrors.length === 0 && !errors?.['product_stara.code'] && validatedAdd}
                className="font-montserrat input-custom"
              />
              <CFormFeedback invalid>
                {(codeErrors.length > 0 ? codeErrors : errors?.['product_stara.code'])?.map(
                  (error, index) => (
                    <div key={index} className="d-flex align-items-center gap-1 error-message">
                      <BadgeAlert size={13} />
                      <small className="font-inter ws-pre-line">{error}</small>
                    </div>
                  ),
                )}
              </CFormFeedback>
              <CFormFeedback valid>
                <div className="d-flex align-items-center gap-1 error-message">
                  <BadgeCheck size={13} />
                  <small className="font-inter">Dato válido</small>
                </div>
              </CFormFeedback>
            </CCol>
            <CCol md={12}>
              <CFormLabel
                htmlFor="field-trademark_id"
                className="d-flex gap-2 font-inter align-items-center"
              >
                <TextInitial size={15} /> Marca
                <span className="required-mark">*</span>
              </CFormLabel>
              <CFormInput
                id="field-trademark_id"
                type="text"
                name="trademark_id"
                value={trademarks?.find((opt) => opt.id === formDataStara.trademark_id)?.name ?? ''}
                disabled
                className="font-montserrat custom-input"
                invalid={!!errors?.['product_stara.trademark_id']}
                valid={
                  !errors?.['product_stara.trademark_id'] &&
                  !!formDataStara.trademark_id &&
                  validatedAdd
                }
              />
              <CFormFeedback invalid className={isInvalidTrademarkStara ? 'd-block' : 'd-none'}>
                {errors?.['product_stara.trademark_id']?.map((error, index) => (
                  <div key={index} className="d-flex align-items-center gap-1 error-message">
                    <BadgeAlert size={13} />
                    <small className="font-inter">{error}</small>
                  </div>
                ))}
              </CFormFeedback>
              <CFormFeedback valid className={isValidTrademarkStara ? 'd-block' : 'd-none'}>
                <div className="d-flex align-items-center gap-1 error-message">
                  <BadgeCheck size={13} />
                  <small className="font-inter">Dato válido</small>
                </div>
              </CFormFeedback>
            </CCol>
            <CCol md={12}>
              <CFormLabel
                htmlFor="field-group"
                className="d-flex gap-2 font-inter align-items-center"
              >
                <TextInitial size={15} /> Grupo
                <span className="required-mark">*</span>
              </CFormLabel>
              <CFormInput
                id="field-group"
                type="text"
                name="group"
                value={
                  trademarks?.find((opt) => opt.id === formDataStara.trademark_id)?.group?.[0]
                    ?.name ?? ''
                }
                disabled
                className="font-montserrat custom-input"
                invalid={!!errors?.['product_stara.trademark_id']}
                valid={
                  !errors?.['product_stara.trademark_id'] &&
                  !!formDataStara.trademark_id &&
                  validatedAdd
                }
              />
              <CFormFeedback invalid>
                {errors?.['product_stara.trademark_id']?.map((error, index) => (
                  <div key={index} className="d-flex align-items-center gap-1 error-message">
                    <BadgeAlert size={13} />
                    <small className="font-inter ws-pre-line">{error}</small>
                  </div>
                ))}
              </CFormFeedback>
              <CFormFeedback valid>
                <div className="d-flex align-items-center gap-1 error-message">
                  <BadgeCheck size={13} />
                  <small className="font-inter">Dato válido</small>
                </div>
              </CFormFeedback>
            </CCol>
            <CCol md={12}>
              <CFormLabel
                htmlFor="field-category_id"
                className="d-flex gap-2 font-inter align-items-center"
              >
                <TextInitial size={15} /> Categoría
                <span className="required-mark">*</span>
              </CFormLabel>
              <CFormInput
                id="field-category_id"
                type="text"
                name="category_id"
                value={formData.category ? formData.category : ''}
                disabled
                className="font-montserrat custom-input"
                invalid={!!errors?.['product_stara.category_id']}
                valid={!errors?.['product_stara.category_id'] && validatedAdd}
              />
              <CFormFeedback invalid className={isInvalidCategoryStara ? 'd-block' : 'd-none'}>
                {errors?.['product_stara.category_id']?.map((error, index) => (
                  <div key={index} className="d-flex align-items-center gap-1 error-message">
                    <BadgeAlert size={13} />
                    <small className="font-inter">{error}</small>
                  </div>
                ))}
              </CFormFeedback>
              <CFormFeedback valid className={isValidCategoryStara ? 'd-block' : 'd-none'}>
                <div className="d-flex align-items-center gap-1 error-message">
                  <BadgeCheck size={13} />
                  <small className="font-inter">Dato válido</small>
                </div>
              </CFormFeedback>
            </CCol>
            <CCol md={12}>
              <CFormLabel
                htmlFor="field-trademark_id-2"
                className="d-flex gap-2 font-inter align-items-center"
              >
                <TextInitial size={15} /> Subcategoría
                <span className="required-mark">*</span>
              </CFormLabel>
              <CFormInput
                id="field-trademark_id-2"
                type="text"
                name="trademark_id"
                value={formData.subcategory ? formData.subcategory : ''}
                disabled
                className="font-montserrat custom-input"
                invalid={!!errors?.['product_stara.subcategory_id']}
                valid={!errors?.['product_stara.subcategory_id'] && validatedAdd}
              />
              <CFormFeedback invalid className={isInvalidSubcategoryStara ? 'd-block' : 'd-none'}>
                {errors?.['product_stara.subcategory_id']?.map((error, index) => (
                  <div key={index} className="d-flex align-items-center gap-1 error-message">
                    <BadgeAlert size={13} />
                    <small className="font-inter">{error}</small>
                  </div>
                ))}
              </CFormFeedback>
              <CFormFeedback valid className={isValidSubcategoryStara ? 'd-block' : 'd-none'}>
                <div className="d-flex align-items-center gap-1 error-message">
                  <BadgeCheck size={13} />
                  <small className="font-inter">Dato válido</small>
                </div>
              </CFormFeedback>
            </CCol>
          </CForm>
        </CModalBody>
        <CModalFooter className="mt-2">
          <CButton color="secondary" size="sm" onClick={closeModalAddProductStara}>
            Cancelar
          </CButton>
          <CButton
            size="sm"
            className="text-white d-flex align-items-center gap-2 bg-kanri-navy border-0"
            onClick={saveProductStara}
          >
            <Save size={16} />
            Guardar
          </CButton>
        </CModalFooter>
      </CModal>
    </>
  )
}

export default TransformationReassignmentCurve
