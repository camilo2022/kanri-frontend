import { useState } from 'react'
import {
  CCard,
  CFormInput,
  CCol,
  CButton,
  CForm,
  CFormFeedback,
  CFormLabel,
  CSpinner,
} from '@coreui/react'
import { IoMdArrowDropright } from 'react-icons/io'
import { useEffect } from 'react'
import {
  Save,
  ArrowLeftCircle,
  BadgeCheck,
  BadgeAlert,
  TextInitial,
  Shirt,
  CirclePlus,
  CircleMinus,
} from 'lucide-react'
import { Toast } from '@/components/Toast'
import { changedFields } from '@/utils/changedFields'
import Swal from 'sweetalert2'
import Select from 'react-select'
import { getSelectStyles } from '@/components/StyleManagementCollection'
import LoadingForm from '@/components/LoadingForm'
import { useSelector } from 'react-redux'
import noOptions from '@/utils/noOptions'
import { confirmLeave } from '@/components/ConfirmDialog'
import { customFilterOption } from '@/utils/filterOption'
import { notifyHiddenError } from '@/utils/notifyHiddenError'

const MIN_SET_PRODUCTS = 2
const MAX_SET_PRODUCTS = 3

const Edit = ({
  product,
  trademarks,
  categories,
  subcategories,
  onChangeView,
  fetchSubcategories,
  onSubmit,
  errors,
  productOptions,
  fetchProductOptions,
}) => {
  const saving = useSelector((state) => state.saving)
  const [categorySelected, setCategorySelected] = useState(null)
  const [validated, setValidated] = useState(false)
  const [sentData, setSentData] = useState(null)
  const isChanged = (key) =>
    !!sentData &&
    String(key)
      .split('.')
      .some((part) => part in formData && formData[part] !== sentData[part])
  const errorsOf = (key) => (isChanged(key) ? undefined : errors?.[key])
  const showValid = (key) => validated && !isChanged(key)
  const [formData, setFormData] = useState({})
  const isSet =
    !!categories?.find?.((category) => category.value === categorySelected)?.set &&
    !!formData.subcategory_id
  const garments = isSet
    ? (formData.products ?? []).filter(Boolean).map((option) => option.value)
    : []
  const changes =
    !!product && Object.keys(formData).length > 0
      ? changedFields(
          {
            code: formData.code,
            trademark_id: formData.trademark_id,
            subcategory_id: formData.subcategory_id,
            products: garments,
          },
          { ...product, products: (product.products ?? []).map((garment) => garment.id) },
        )
      : {}
  const hasChanges = Object.keys(changes).length > 0
  const isInvalidProducts = !!errorsOf('products')
  const isValidProducts =
    !errorsOf('products') && formData.products?.every(Boolean) && showValid('products')
  const setGarment = (index, option) =>
    setFormData((prev) => ({
      ...prev,
      products: prev.products.map((current, position) => (position === index ? option : current)),
    }))

  useEffect(() => {
    if (product) {
      setFormData({
        code: product.code || '',
        trademark_id: product.trademark_id || '',
        subcategory_id: product.subcategory_id || '',
        products: [
          ...(product.products ?? []).map((garment) => ({
            value: garment.id,
            label: garment.code,
          })),
          null,
          null,
        ].slice(0, Math.max(MIN_SET_PRODUCTS, product.products?.length ?? 0)),
      })

      setCategorySelected(product.subcategory?.category?.[0]?.id ?? null)
    }
  }, [product])

  const isInvalidTrademark = !!errorsOf('trademark_id')
  const isValidTrademark =
    !errorsOf('trademark_id') && formData.trademark_id !== '' && showValid('trademark_id')

  const isInvalidCategory = validated && !categorySelected
  const isValidCategory = validated && !!categorySelected

  const isInvalidSubcategory = !!errorsOf('subcategory_id')
  const isValidSubcategory =
    !errorsOf('subcategory_id') && formData.subcategory_id !== '' && showValid('subcategory_id')

  useEffect(() => {
    if (!categorySelected) return
    fetchSubcategories(categorySelected)
  }, [categorySelected])

  const handleSubmit = async (event) => {
    event.preventDefault()
    if (!hasChanges) {
      Toast.fire({ icon: 'info', title: 'No hay cambios para guardar' })
      return
    }
    Swal.fire({
      title: 'Editar Producto',
      html: `<div style="font-size:14px">
              Se guardará la nueva información del producto en el sistema.<br/>
              <strong>¿Deseas continuar?</strong>
            </div>`,
      icon: 'question',
      showCancelButton: true,
      confirmButtonColor: '#3085d6',
      cancelButtonColor: '#d33',
      confirmButtonText: 'Sí, actualizar',
      cancelButtonText: 'Cancelar',
    }).then(async (result) => {
      if (result.isConfirmed) {
        try {
          const response = await onSubmit(product.id, {
            ...changes,
            ...(isSet && 'subcategory_id' in changes ? { products: garments } : {}),
          })
          setValidated(true)
          Toast.fire({
            icon: 'success',
            title: response.message,
          })
          setFormData({})
          onChangeView({ name: 'list', title: 'Listar Productos' })
        } catch (error) {
          if (error?.offline) return
          if (error.errors?.fields) {
            Toast.fire({
              icon: 'info',
              title: error.errors.fields[0],
            })
            return
          }
          notifyHiddenError(error.errors, ['trademark_id', 'subcategory_id', 'code', 'products'])
          setSentData(formData)
          setValidated(true)
        }
      } else {
        Toast.fire({
          icon: 'info',
          title: 'Acción cancelada',
        })
      }
    })
  }

  const handleChange = (e) => {
    const { name, value } = e.target

    setFormData((prev) => ({
      ...prev,
      [name]: value.toUpperCase(),
    }))
  }

  if (
    !Array.isArray(trademarks) ||
    !Array.isArray(categories) ||
    !categorySelected ||
    !Array.isArray(subcategories)
  ) {
    return (
      <LoadingForm
        title="Cargando formulario"
        subtitle="Un momento mientras se carga la información..."
        height="400px"
      />
    )
  }

  return (
    <CCard className="mb-4 p-3 p-md-4 shadow-sm border-0 animate-fade-in">
      <div className="d-flex align-items-center mb-3">
        <IoMdArrowDropright className="text-kanri-red" size={35} />
        <span className="fw-bold fs-5 font-montserrat">Editar Producto</span>
      </div>
      <CForm className="row g-3 needs-validation px-0 py-3 p-md-4" onSubmit={handleSubmit}>
        <CCol md={4}>
          <CFormLabel htmlFor="field-code" className="d-flex gap-2 font-inter align-items-center">
            <TextInitial size={15} /> Referencia
            <span className="required-mark">*</span>
          </CFormLabel>
          <CFormInput
            id="field-code"
            type="text"
            name="code"
            disabled={true}
            value={formData.code}
            onChange={handleChange}
            invalid={!!errorsOf('code')}
            valid={!errorsOf('code') && formData.code !== '' && showValid('code')}
            className="font-montserrat input-custom"
          />
          <CFormFeedback invalid>
            {errorsOf('code')?.map((error, index) => (
              <div key={index} className="d-flex align-items-center gap-1">
                <BadgeAlert size={13} />
                <small className="font-inter ws-pre-line">{error}</small>
              </div>
            ))}
          </CFormFeedback>
          <CFormFeedback valid>
            <div className="d-flex align-items-center gap-1">
              <BadgeCheck size={13} />
              <small className="font-inter">Dato válido</small>
            </div>
          </CFormFeedback>
        </CCol>
        <CCol md={4}>
          <CFormLabel htmlFor="field-group" className="d-flex gap-2 font-inter align-items-center">
            <TextInitial size={15} /> Marca
            <span className="required-mark">*</span>
          </CFormLabel>
          <CFormInput
            id="field-group"
            type="text"
            name="group"
            value={product?.trademark.name}
            disabled
            className="font-montserrat custom-input"
            invalid={!!errorsOf('trademark_id')}
            valid={
              !errorsOf('trademark_id') && formData.trademark_id !== '' && showValid('trademark_id')
            }
          />
          <CFormFeedback invalid>
            {errorsOf('trademark_id')?.map((error, index) => (
              <div key={index} className="d-flex align-items-center gap-1">
                <BadgeAlert size={13} />
                <small className="font-inter ws-pre-line">{error}</small>
              </div>
            ))}
          </CFormFeedback>
          <CFormFeedback valid>
            <div className="d-flex align-items-center gap-1">
              <BadgeCheck size={13} />
              <small className="font-inter">Dato válido</small>
            </div>
          </CFormFeedback>
        </CCol>
        <CCol md={4}>
          <CFormLabel
            htmlFor="field-group-2"
            className="d-flex gap-2 font-inter align-items-center"
          >
            <TextInitial size={15} /> Grupo
            <span className="required-mark">*</span>
          </CFormLabel>
          <CFormInput
            id="field-group-2"
            type="text"
            name="group"
            value={trademarks.find((trademark) => trademark.value === formData.trademark_id)?.group}
            disabled
            className="font-montserrat custom-input"
            invalid={!!errorsOf('trademark_id')}
            valid={
              !errorsOf('trademark_id') && formData.trademark_id !== '' && showValid('trademark_id')
            }
          />
          <CFormFeedback invalid>
            {errorsOf('trademark_id')?.map((error, index) => (
              <div key={index} className="d-flex align-items-center gap-1">
                <BadgeAlert size={13} />
                <small className="font-inter ws-pre-line">{error}</small>
              </div>
            ))}
          </CFormFeedback>
          <CFormFeedback valid>
            <div className="d-flex align-items-center gap-1">
              <BadgeCheck size={13} />
              <small className="font-inter">Dato válido</small>
            </div>
          </CFormFeedback>
        </CCol>
        <CCol md={6}>
          <CFormLabel
            htmlFor="field-category"
            className="d-flex gap-2 font-inter align-items-center"
          >
            <TextInitial size={15} /> Categoria
            <span className="required-mark">*</span>
          </CFormLabel>
          <Select
            inputId="field-category"
            noOptionsMessage={noOptions('categorías')}
            name="category"
            value={
              Array.isArray(categories)
                ? (categories.find((opt) => opt.value === categorySelected) ?? null)
                : null
            }
            onChange={(selected) => {
              setCategorySelected(selected?.value)
              setFormData((prev) => ({
                ...prev,
                subcategory_id: '',
              }))
            }}
            invalid={isInvalidCategory}
            valid={isValidCategory}
            options={categories}
            isDisabled={!Array.isArray(categories)}
            isSearchable
            filterOption={customFilterOption}
            className="w-100 font-montserrat"
            placeholder={'Seleccione una categoría'}
            menuPortalTarget={document.body}
            menuPosition="fixed"
            styles={getSelectStyles({ isInvalid: isInvalidCategory, isValid: isValidCategory })}
          />
          <CFormFeedback invalid className={isInvalidCategory ? 'd-block' : 'd-none'}>
            {errorsOf('subcategory_id')?.map((error, index) => (
              <div key={index} className="d-flex align-items-center gap-1">
                <BadgeAlert size={13} />
                <small className="font-inter">{error}</small>
              </div>
            ))}
          </CFormFeedback>
          <CFormFeedback valid className={isValidCategory ? 'd-block' : 'd-none'}>
            <div className="d-flex align-items-center gap-1">
              <BadgeCheck size={13} />
              <small className="font-inter">Dato válido</small>
            </div>
          </CFormFeedback>
        </CCol>
        <CCol md={6}>
          <CFormLabel
            htmlFor="field-subcategory_id"
            className="d-flex gap-2 font-inter align-items-center"
          >
            <TextInitial size={15} /> Subcategoría
            <span className="required-mark">*</span>
          </CFormLabel>
          <Select
            inputId="field-subcategory_id"
            noOptionsMessage={noOptions('subcategorías')}
            name="subcategory_id"
            value={
              Array.isArray(subcategories)
                ? (subcategories.find((opt) => opt.value === formData.subcategory_id) ?? null)
                : null
            }
            onChange={(selected) =>
              setFormData((prev) => ({
                ...prev,
                ['subcategory_id']: selected?.value,
              }))
            }
            invalid={!!errorsOf('subcategory_id')}
            valid={
              !errorsOf('subcategory_id') &&
              formData.subcategory_id !== '' &&
              showValid('subcategory_id')
            }
            options={subcategories}
            isDisabled={!Array.isArray(subcategories)}
            isSearchable
            filterOption={customFilterOption}
            className="w-100 font-montserrat"
            placeholder={'Seleccione una subcategoría'}
            menuPortalTarget={document.body}
            menuPosition="fixed"
            styles={getSelectStyles({ isInvalid: isInvalidTrademark, isValid: isValidTrademark })}
          />
          <CFormFeedback invalid className={isInvalidSubcategory ? 'd-block' : 'd-none'}>
            {errorsOf('subcategory_id')?.map((error, index) => (
              <div key={index} className="d-flex align-items-center gap-1">
                <BadgeAlert size={13} />
                <small className="font-inter">{error}</small>
              </div>
            ))}
          </CFormFeedback>
          <CFormFeedback valid className={isValidSubcategory ? 'd-block' : 'd-none'}>
            <div className="d-flex align-items-center gap-1">
              <BadgeCheck size={13} />
              <small className="font-inter">Dato válido</small>
            </div>
          </CFormFeedback>
        </CCol>
        {isSet && (
          <CCol xs={12}>
            <CFormLabel className="d-flex gap-2 font-inter align-items-center">
              <Shirt size={15} /> Prendas del conjunto
              <span className="required-mark">*</span>
            </CFormLabel>
            <div className="row g-3">
              {formData.products.map((selected, index) => (
                <CCol md={4} key={index}>
                  <div className="d-flex align-items-center gap-2">
                    <Select
                      inputId={`field-products-${index}`}
                      noOptionsMessage={() => 'Escriba una referencia para buscar'}
                      value={selected}
                      onChange={(option) => setGarment(index, option)}
                      onInputChange={(value, { action }) => {
                        if (action === 'input-change' && value.trim().length >= 2) {
                          fetchProductOptions(value.trim())
                        }
                      }}
                      options={(productOptions ?? []).filter(
                        (option) =>
                          option.value !== product.id &&
                          !formData.products.some((chosen) => chosen?.value === option.value),
                      )}
                      filterOption={() => true}
                      isClearable
                      isSearchable
                      className="w-100 font-montserrat"
                      placeholder={`Prenda ${index + 1}`}
                      menuPortalTarget={document.body}
                      menuPosition="fixed"
                      styles={getSelectStyles({
                        isInvalid: isInvalidProducts,
                        isValid: isValidProducts,
                      })}
                    />
                    {index >= MIN_SET_PRODUCTS && (
                      <CButton
                        color="danger"
                        variant="ghost"
                        className="p-1"
                        title="Quitar prenda"
                        onClick={() =>
                          setFormData((prev) => ({
                            ...prev,
                            products: prev.products.filter((_, position) => position !== index),
                          }))
                        }
                      >
                        <CircleMinus size={18} />
                      </CButton>
                    )}
                  </div>
                </CCol>
              ))}
              {formData.products.length < MAX_SET_PRODUCTS && (
                <CCol md={4} className="d-flex align-items-center">
                  <CButton
                    className="d-flex align-items-center gap-2 font-poppins btn-primary-add"
                    onClick={() =>
                      setFormData((prev) => ({ ...prev, products: [...prev.products, null] }))
                    }
                  >
                    <CirclePlus size={16} /> Agregar prenda
                  </CButton>
                </CCol>
              )}
            </div>
            <CFormFeedback invalid className={isInvalidProducts ? 'd-block' : 'd-none'}>
              {errorsOf('products')?.map((error, index) => (
                <div key={index} className="d-flex align-items-center gap-1">
                  <BadgeAlert size={13} />
                  <small className="font-inter">{error}</small>
                </div>
              ))}
            </CFormFeedback>
            <CFormFeedback valid className={isValidProducts ? 'd-block' : 'd-none'}>
              <div className="d-flex align-items-center gap-1">
                <BadgeCheck size={13} />
                <small className="font-inter">Dato válido</small>
              </div>
            </CFormFeedback>
          </CCol>
        )}
        <div className="d-flex justify-content-between align-items-center gap-2 mt-4 mt-md-5">
          <CButton
            className="d-flex align-items-center gap-2 font-poppins  btn-primary-revolve me-2"
            onClick={() =>
              confirmLeave(hasChanges, () =>
                onChangeView({ name: 'list', title: 'Listar Productos' }),
              )
            }
          >
            <ArrowLeftCircle size={16} /> Volver
          </CButton>
          <CButton
            className="d-flex align-items-center gap-2 font-poppins btn-primary-add"
            type="submit"
            disabled={saving}
          >
            {saving ? <CSpinner size="sm" /> : <Save size={16} />} Guardar
          </CButton>
        </div>
      </CForm>
    </CCard>
  )
}

export default Edit
