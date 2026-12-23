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
  CSpinner,
} from '@coreui/react'
import {
  ChartSpline,
  ArrowRightLeft,
  Plus,
  TextInitial,
  BadgeAlert,
  BadgeCheck,
  Save,
  Edit,
} from 'lucide-react'
import { useEffect, useState } from 'react'
import useModalPresence from '@/hooks/useModalPresence'
import { thStyle, thStyleGroup } from '@/components/StyleManagementCollection'
import { Toast } from '@/components/Toast'
import Swal from 'sweetalert2'
import Select from 'react-select'
import { getSelectStylesInsertUniq } from '@/components/StyleManagementCollection'
import ModalAddReassignmentCurve, {
  reassignableProductsParams,
} from '@/components/ModalAddReassignmentCurve'
import { useSelector } from 'react-redux'
import noOptions from '@/utils/noOptions'
import { customFilterOption } from '@/utils/filterOption'
import ModalHeader from '@/components/ModalHeader'

const TableCurveSpecifications = ({
  technical_sheet,
  products,
  fetchProducts,
  product,
  sizes,
  data,
  setData,
  errors,
  trademarks,
  createProduct,
  product_stara,
  errors_create,
  selectedReference,
  setSelectedReference,
  dataNew,
  setDataNew,
  production_order,
  is_reasigned,
  hasReassignment,
  setHasReassignment,
  cancelled,
}) => {
  const saving = useSelector((state) => state.saving)
  const [focusedInput, setFocusedInput] = useState(null)
  const [modalAddProduct, setModalAddProduct] = useState(false)
  const [modalAddSpecification, setModalAddSpecification] = useState(false)
  const showModalAddSpecification = useModalPresence(modalAddSpecification)
  const initialFormData = () => ({
    code: '',
    reference_relation: true,
    trademark_id: trademarks?.find((trademark) => trademark.name === 'STARA DENIM')?.id ?? null,
    subcategory_id: product?.subcategory_id,
    category_id: product?.subcategory?.category?.[0]?.id,
    technical_sheet_id: technical_sheet?.id,
  })
  const [formData, setFormData] = useState(initialFormData)
  const [validatedAdd, setValidatedAdd] = useState(null)
  const [openPopover, setOpenPopover] = useState({
    id: null,
  })
  const [selectedReferences, setSelectedReferences] = useState([])

  const createErrors = validatedAdd ? errors_create : null
  const isInvalidTrademark = !!createErrors?.trademark_id
  const isValidTrademark = !createErrors?.trademark_id && !!formData.trademark_id && validatedAdd
  const isInvalidCategory = validatedAdd
  const isValidCategory = validatedAdd
  const isInvalidSubcategory = !!createErrors?.subcategory_id
  const isValidSubcategory =
    !createErrors?.subcategory_id && !!formData.subcategory_id && validatedAdd

  const loadReferences = async () => {
    if (products) return
    try {
      await fetchProducts(reassignableProductsParams(product))
    } catch (error) {
      console.error(error)
    }
  }

  const getCodeErrors = (code) => {
    if (!code) {
      return []
    }

    const trademark = trademarks?.find((item) => item.id === formData.trademark_id)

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

  const codeErrors = validatedAdd ? getCodeErrors(formData.code) : []

  const openModalAddProduct = () => {
    setFormData(initialFormData())
    setValidatedAdd(null)
    setModalAddProduct(true)
  }

  const closeModalAddProduct = () => {
    setModalAddProduct(false)
    setFormData(initialFormData())
    setValidatedAdd(null)
  }

  useEffect(() => {
    if (!selectedReference) return

    const data = selectedReference.specification_curve
      .filter((item) => item.model_type === 'App\\Models\\Product')
      .map((item) => ({
        location: item.destination,
        reference: item.model.code,
        product_id: item.model_id,
        sizes: selectedReference.sizes.reduce((acc, size) => {
          const quantity = item.production_order_detail_quantities.find(
            (aux) => aux.size_id === size.id,
          )

          acc[size.id] = {
            id: quantity?.id ?? null,
            size_id: size.id,
            name: size.name,
            quantity: quantity?.quantity ?? 0,
          }

          return acc
        }, {}),
      }))

    ;['NACIONAL', 'MEDELLIN', 'STARA'].forEach((location) => {
      if (!data.some((item) => item.location === location)) {
        data.push({
          location,
          reference: null,
          product_id: null,
          sizes: selectedReference.sizes.reduce((acc, size) => {
            acc[size.id] = {
              id: null,
              size_id: size.id,
              name: size.name,
              quantity: 0,
            }

            return acc
          }, {}),
        })
      }
    })
  }, [selectedReference])

  const handleChange = (rowIndex, sizeId, value) => {
    setData((prev) =>
      prev.map((row, index) => {
        if (index !== rowIndex) return row

        return {
          ...row,
          sizes: {
            ...row.sizes,
            [sizeId]: {
              ...row.sizes[sizeId],
              quantity: Number(value),
            },
          },
        }
      }),
    )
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

  const handleChangeData = (e) => {
    const { name, value } = e.target

    setFormData((prev) => ({
      ...prev,
      ['code']: value.toUpperCase(),
    }))
  }

  const handleSubmit = async () => {
    if (getCodeErrors(formData.code).length > 0) {
      setValidatedAdd(true)
      return
    }

    Swal.fire({
      title: 'Crear Producto',
      html: `<div style="font-size:14px">
                Se guardará la información del producto en el sistema.<br/>
                <strong>¿Deseas continuar?</strong>
              </div>`,
      icon: 'question',
      showCancelButton: true,
      confirmButtonColor: '#3085d6',
      cancelButtonColor: '#d33',
      confirmButtonText: 'Sí, crear',
      cancelButtonText: 'Cancelar',
    }).then(async (result) => {
      if (result.isConfirmed) {
        try {
          const response = await createProduct(formData)
          closeModalAddProduct()
          Toast.fire({
            icon: 'success',
            title: response.message,
          })
        } catch (error) {
          setValidatedAdd(true)
        }
      } else {
        Toast.fire({
          icon: 'info',
          title: 'Acción cancelada',
        })
      }
    })
  }

  const options = product
    ? [
        {
          value: null,
          label: '-',
        },
        {
          value: product.id,
          label: product.code,
        },
      ]
    : []

  const options_stara =
    product_stara !== null
      ? [
          {
            value: null,
            label: '-',
          },
          {
            value: product_stara.id,
            label: product_stara.code,
          },
        ]
      : []

  useEffect(() => {
    if (!production_order?.model) {
      return
    }

    setSelectedReference((prev) => ({
      label: `${production_order.model.technical_sheet?.product?.code} - ${production_order.cut}`,
      specification_curve: production_order.model.production_order_details.filter(
        (item) => item.model_type === 'App\\Models\\Product',
      ),
      sizes: production_order.model.technical_sheet?.product?.trademark?.sizes || [],
    }))
  }, [production_order?.model])

  return (
    <>
      <div className="bg-white border rounded-3 overflow-hidden mt-3 border-kanri">
        <div
          className="table-card-header px-3 py-2"
          style={{ borderBottom: '1px solid var(--kanri-gray-200)' }}
        >
          <div className="d-flex align-items-center text-center gap-2">
            <div className="bg-white p-2 rounded shadow-sm">
              <ChartSpline className="text-kanri-red" size={18} />
            </div>
            <span
              className="fw-semibold font-montserrat justify-content-center gap-2 text-kanri-strong"
              style={{ fontSize: '.88rem' }}
            >
              ESPECIFICACIONES DE CURVA
            </span>
          </div>
          <div className="table-card-actions font-inter">
            {!is_reasigned &&
              !production_order?.in_traceability &&
              (!cancelled || hasReassignment) && (
                <CButton
                  size="sm"
                  className="d-flex align-items-center gap-2 px-3 shadow-sm text-white fw-normal btn-reasignar-lote smooth-transition"
                  onClick={async () => {
                    await loadReferences()
                    setModalAddSpecification(true)
                  }}
                >
                  {hasReassignment ? (
                    <>
                      <Edit size={14} style={{ color: '#FFFFFF' }} />
                      Editar Reasignación
                    </>
                  ) : (
                    <>
                      <ArrowRightLeft size={14} style={{ color: '#FFFFFF' }} />
                      Reasignar Lote
                    </>
                  )}
                </CButton>
              )}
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
                  colSpan={sizes.length}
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
                {sizes.map((size) => {
                  return (
                    <th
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
                        value={options.find((option) => option.value === row.product_id) ?? null}
                        options={options}
                        onChange={(selected) => handleChangeReference(row.location, selected.value)}
                        isSearchable
                        filterOption={customFilterOption}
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
                          options_stara.find((option) => option.value === row.product_id) ?? null
                        }
                        options={options_stara}
                        onChange={(selected) => handleChangeReference(row.location, selected.value)}
                        isSearchable
                        filterOption={customFilterOption}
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
                        onClick={openModalAddProduct}
                      >
                        <Plus size={14} />
                        <span>Agregar producto</span>
                      </CButton>
                    )}
                  </td>
                  {sizes.map((size) => (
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
                            : row.sizes[size.id].quantity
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
                        disabled={!row.product_id || !!production_order?.in_traceability}
                        title={
                          production_order?.in_traceability
                            ? 'Esta referencia ya tiene trabajo: sus unidades no se pueden cambiar.'
                            : undefined
                        }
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
                {sizes.map((size) => {
                  return (
                    <td className="py-3 px-2 text-center border-end border-light fw-bold font-inter fs-sm">
                      {data?.reduce((acc, row) => {
                        return acc + row.sizes[size.id].quantity
                      }, 0)}
                    </td>
                  )
                })}
                <td className="text-primary py-3 px-2 text-center border-end border-light fw-bold font-inter fs-sm">
                  {data?.reduce((total, row) => {
                    return (
                      total +
                      sizes.reduce((subtotal, size) => {
                        return subtotal + Number(row.sizes[size.id].quantity || 0)
                      }, 0)
                    )
                  }, 0)}
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
      <CModal
        visible={modalAddProduct}
        onClose={closeModalAddProduct}
        alignment="center"
        className="font-montserrat"
      >
        <ModalHeader className="modal-header-soft">
          <CModalTitle className="modal-title-soft">Crear Producto</CModalTitle>
        </ModalHeader>
        <CModalBody className="px-4 py-1">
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
                value={formData.code}
                onChange={handleChangeData}
                invalid={codeErrors.length > 0 || !!createErrors?.code}
                valid={
                  codeErrors.length === 0 &&
                  !createErrors?.code &&
                  formData.code !== '' &&
                  validatedAdd
                }
                className="font-montserrat input-custom"
              />
              <CFormFeedback invalid>
                {(codeErrors.length > 0 ? codeErrors : createErrors?.code)?.map((error, index) => (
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
                value={trademarks?.find((opt) => opt.id === formData.trademark_id)?.name ?? ''}
                disabled
                className="font-montserrat custom-input"
                invalid={!!createErrors?.trademark_id}
                valid={!createErrors?.trademark_id && !!formData.trademark_id && validatedAdd}
              />
              <CFormFeedback invalid className={isInvalidTrademark ? 'd-block' : 'd-none'}>
                {createErrors?.trademark_id?.map((error, index) => (
                  <div key={index} className="d-flex align-items-center gap-1 error-message">
                    <BadgeAlert size={13} />
                    <small className="font-inter">{error}</small>
                  </div>
                ))}
              </CFormFeedback>
              <CFormFeedback valid className={isValidTrademark ? 'd-block' : 'd-none'}>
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
                  trademarks?.find((opt) => opt.id === formData.trademark_id)?.group?.[0]?.name ??
                  ''
                }
                disabled
                className="font-montserrat custom-input"
                invalid={!!createErrors?.trademark_id}
                valid={!createErrors?.trademark_id && !!formData.trademark_id && validatedAdd}
              />
              <CFormFeedback invalid>
                {createErrors?.trademark_id?.map((error, index) => (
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
                htmlFor="field-trademark_id-2"
                className="d-flex gap-2 font-inter align-items-center"
              >
                <TextInitial size={15} /> Categoría
                <span className="required-mark">*</span>
              </CFormLabel>
              <CFormInput
                id="field-trademark_id-2"
                type="text"
                name="trademark_id"
                value={product?.subcategory?.category?.[0]?.name ?? ''}
                disabled
                className="font-montserrat custom-input"
                invalid={!!createErrors?.subcategory_id}
                valid={!createErrors?.subcategory_id && !!formData.subcategory_id && validatedAdd}
              />
              <CFormFeedback invalid className={isInvalidCategory ? 'd-block' : 'd-none'}>
                {createErrors?.subcategory_id?.map((error, index) => (
                  <div key={index} className="d-flex align-items-center gap-1 error-message">
                    <BadgeAlert size={13} />
                    <small className="font-inter">{error}</small>
                  </div>
                ))}
              </CFormFeedback>
              <CFormFeedback valid className={isValidCategory ? 'd-block' : 'd-none'}>
                <div className="d-flex align-items-center gap-1 error-message">
                  <BadgeCheck size={13} />
                  <small className="font-inter">Dato válido</small>
                </div>
              </CFormFeedback>
            </CCol>
            <CCol md={12}>
              <CFormLabel
                htmlFor="field-trademark_id-3"
                className="d-flex gap-2 font-inter align-items-center"
              >
                <TextInitial size={15} /> Subcategoría
                <span className="required-mark">*</span>
              </CFormLabel>
              <CFormInput
                id="field-trademark_id-3"
                type="text"
                name="trademark_id"
                value={product?.subcategory?.name ?? ''}
                disabled
                className="font-montserrat custom-input"
                invalid={!!createErrors?.subcategory_id}
                valid={!createErrors?.subcategory_id && !!formData.subcategory_id && validatedAdd}
              />
              <CFormFeedback invalid className={isInvalidSubcategory ? 'd-block' : 'd-none'}>
                {createErrors?.subcategory_id?.map((error, index) => (
                  <div key={index} className="d-flex align-items-center gap-1 error-message">
                    <BadgeAlert size={13} />
                    <small className="font-inter">{error}</small>
                  </div>
                ))}
              </CFormFeedback>
              <CFormFeedback valid className={isValidSubcategory ? 'd-block' : 'd-none'}>
                <div className="d-flex align-items-center gap-1 error-message">
                  <BadgeCheck size={13} />
                  <small className="font-inter">Dato válido</small>
                </div>
              </CFormFeedback>
            </CCol>
          </CForm>
        </CModalBody>
        <CModalFooter className="mt-2">
          <CButton color="secondary" size="sm" onClick={closeModalAddProduct}>
            Cancelar
          </CButton>
          <CButton
            size="sm"
            className="text-white d-flex align-items-center gap-2 bg-kanri-navy border-0"
            onClick={() => handleSubmit()}
            disabled={saving}
          >
            {saving ? <CSpinner size="sm" /> : <Save size={16} />}
            Guardar
          </CButton>
        </CModalFooter>
      </CModal>
      {showModalAddSpecification && (
        <ModalAddReassignmentCurve
          modalAddSpecification={modalAddSpecification}
          setModalAddSpecification={setModalAddSpecification}
          setModalAddProduct={setModalAddProduct}
          selectedReference={selectedReference}
          setSelectedReference={setSelectedReference}
          sizes={sizes}
          product={product}
          products={products}
          product_stara={product_stara}
          setData={setData}
          dataNew={dataNew}
          setDataNew={setDataNew}
          selectedReferences={selectedReferences}
          setSelectedReferences={setSelectedReferences}
          hasReassignment={hasReassignment}
          setHasReassignment={setHasReassignment}
          excluded_production_order_id={production_order?.id}
        />
      )}
    </>
  )
}

export default TableCurveSpecifications
