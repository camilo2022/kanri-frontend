import { useState, useEffect, useRef } from 'react'
import { useDispatch } from 'react-redux'
import { useSearchParams } from 'react-router-dom'
import AuditService from '../../services/audits.service'
import ProductsService from '../../services/products.service'
import ProcessesService from '../../services/processes.service'
import TrademarksService from '../../services/trademarks.service'
import CategoriesService from '../../services/categories.service'
import SubcategoriesService from '../../services/subcategories.service'
import GroupsService from '../../services/groups.service'
import CollectionsService from '../../services/collections.service'
import GarmentTypesService from '../../services/garment_types.service'
import WashTonesService from '../../services/wash_tones.service'
import BootTypesService from '../../services/boot_types.service'
import List from './products/List'
import Create from './products/Create'
import Edit from './products/Edit'
import AuditTimeline from '@/components/AuditTimeline'
import TechnicalSheets from './TechnicalSheets'
import TechnicalSheetsService from '../../services/technical_sheets.service'
import { openPdf } from '../../utils/openPdf'
import Transformation from './Transformation'

const Products = () => {
  const dispatch = useDispatch()
  const [view, setView] = useState({ name: 'list', title: 'Listar Productos' })
  const [data, setData] = useState({})
  const [processes, setProcesses] = useState({})
  const [trademarks, setTrademarks] = useState({})
  const [categories, setCategories] = useState({})
  const [subcategories, setSubcategories] = useState({})
  const [productOptions, setProductOptions] = useState([])
  const [filterOptions, setFilterOptions] = useState({})
  const [process, setProcess] = useState({})
  const [product, setProduct] = useState({})
  const [loading, setLoading] = useState(false)
  const [errors, setErrors] = useState({})
  const [status, setStatus] = useState(null)
  const [timeline, setTimeline] = useState({ audits: [], pagination: null })

  useEffect(() => {
    setLoading(true)
    setProduct('')
    setTimeline({ audits: [], pagination: null })
    if (view.name === 'create' || view.name === 'edit') {
      setSubcategories(null)
      setProductOptions([])
    }
    if (view.name === 'edit' && view.product?.id) {
      findProduct(view.product.id)
    }
    if (view.name === 'technical_sheet' && view.process?.id) {
      findProcess(view.process.id)
    }
    if (view.name === 'list') {
      dispatch({ type: 'set', action: 'Listar Productos' })
      fetchProcesses({ in_technical_sheet: true })
      fetchTrademarks()
      fetchCategories()
    }
  }, [view])

  const changeView = (newView) => {
    setErrors({})
    dispatch({ type: 'set', action: newView.title })
    setLoading(true)
    setView(newView)
  }

  const [searchParams, setSearchParams] = useSearchParams()
  const productParam = searchParams.get('product')
  const actionParam = searchParams.get('action')

  useEffect(() => {
    const titles = {
      edit_technical_sheet: 'Editar Ficha Técnica',
      list_production_orders: 'Listar ordenes de producción',
    }
    if (!productParam || !titles[actionParam]) return
    changeView({
      name: 'technical_sheet',
      title: titles[actionParam],
      product: { id: Number(productParam) },
      action: actionParam,
    })
    setSearchParams({}, { replace: true })
  }, [productParam, actionParam])

  const fetchProductsRequest = useRef(0)

  const fetchProducts = async (params) => {
    const request = ++fetchProductsRequest.current
    try {
      const response = await ProductsService.all(params)
      if (request !== fetchProductsRequest.current) return
      setData(response.data)
      setStatus(response.data.status_technical_sheet)
    } catch (error) {
      if (request !== fetchProductsRequest.current) return
      setErrors(error.error)
      throw error
    } finally {
      if (request === fetchProductsRequest.current) setLoading(false)
    }
  }

  const fetchProcesses = async (params) => {
    try {
      const response = await ProcessesService.all(params)
      setProcesses(
        Array.isArray(response.data.processes)
          ? response.data.processes.map((process) => ({
              label: process.name.charAt(0).toUpperCase() + process.name.slice(1).toLowerCase(),
              key: `technical_sheet_detail_${process.id}`,
              id: process.id,
              sortable: true,
            }))
          : [],
      )
    } catch (error) {
      setErrors(error.error)
      throw error
    } finally {
      setLoading(false)
    }
  }

  const fetchTrademarks = async (params) => {
    try {
      const response = await TrademarksService.all(params)
      setTrademarks(
        Array.isArray(response.data.trademarks)
          ? response.data.trademarks.map((trademark) => ({
              label: trademark.name,
              value: trademark.id,
              group: trademark.group[0].name,
            }))
          : [],
      )
    } catch (error) {
      setErrors(error.error)
      throw error
    } finally {
      setLoading(false)
    }
  }

  const fetchCategories = async (params) => {
    try {
      const response = await CategoriesService.all(params)
      setCategories(
        Array.isArray(response.data.categories)
          ? response.data.categories.map((category) => ({
              label: category.name,
              value: category.id,
              set: !!category.settings?.product_set,
            }))
          : [],
      )
    } catch (error) {
      setErrors(error.error)
      throw error
    } finally {
      setLoading(false)
    }
  }

  const fetchSubcategories = async (category_id, params) => {
    try {
      const response = await SubcategoriesService.all(category_id, params)
      setSubcategories(
        Array.isArray(response.data.subcategories)
          ? response.data.subcategories.map((subcategory) => ({
              label: subcategory.name,
              value: subcategory.id,
            }))
          : [],
      )
    } catch (error) {
      setErrors(error.error)
      throw error
    } finally {
      setLoading(false)
    }
  }

  const fetchFilterOptions = async (key) => {
    const sources = {
      trademark: { service: TrademarksService, list: 'trademarks' },
      group: { service: GroupsService, list: 'groups' },
      category: { service: CategoriesService, list: 'categories' },
      technical_sheet_collection: { service: CollectionsService, list: 'collections' },
      technical_sheet_garment_type: { service: GarmentTypesService, list: 'garment_types' },
      technical_sheet_wash_tone: { service: WashTonesService, list: 'wash_tones' },
      technical_sheet_boot_type: { service: BootTypesService, list: 'boot_types' },
    }
    if (!sources[key]) {
      setFilterOptions((prev) => ({
        ...prev,
        [key]: ['Pendiente', 'En revision', 'Aprobado', 'Cancelado'].map((status) => ({
          label: status,
          value: status,
        })),
      }))
      return
    }
    try {
      const response = await sources[key].service.all()
      setFilterOptions((prev) => ({
        ...prev,
        [key]: response.data[sources[key].list].map((item) => ({
          label: item.name,
          value: item.id,
        })),
      }))
    } catch (error) {
      setFilterOptions((prev) => ({ ...prev, [key]: [] }))
    }
  }

  const fetchProductOptionsRequest = useRef(0)

  const fetchProductOptions = async (search) => {
    const request = ++fetchProductOptionsRequest.current
    try {
      const response = await ProductsService.all({ search, per_page: 20 })
      if (request !== fetchProductOptionsRequest.current) return
      setProductOptions(
        response.data.products
          .filter(
            (product) =>
              !product.subcategory?.category?.some((category) => category.settings?.product_set),
          )
          .map((product) => ({
            label: `${product.code} · ${product.subcategory?.name ?? ''}`,
            value: product.id,
          })),
      )
    } catch (error) {
      if (request !== fetchProductOptionsRequest.current) return
      setProductOptions([])
    }
  }

  const createProduct = async (data) => {
    try {
      const response = await ProductsService.store(data)
      setErrors({})
      return response
    } catch (error) {
      setErrors(error.errors)
      throw error
    }
  }

  const editProduct = async (id, data) => {
    try {
      const response = await ProductsService.update(id, data)
      setErrors({})
      return response
    } catch (error) {
      setErrors(error.errors)
      throw error
    }
  }

  const updateTechnicalSheet = async (id, data) => {
    try {
      const response = await TechnicalSheetsService.update(id, data)
      setErrors({})
      return response
    } catch (error) {
      setErrors(error)
      throw error
    }
  }

  const fetchTimeline = async (page) => {
    try {
      setLoading(true)
      setErrors({})
      const response = await AuditService.timeline(
        view.technical_sheet ? '/technical_sheets' : '/products',
        view.technical_sheet?.id ?? view.product.id,
        {
          page,
          per_page: 20,
        },
      )
      setTimeline((prev) => ({
        audits: page === 1 ? response.data.audits : [...prev.audits, ...response.data.audits],
        pagination: response.data.meta.pagination,
      }))
    } catch (error) {
      setErrors(error)
    } finally {
      setLoading(false)
    }
  }

  const findProduct = async (id) => {
    try {
      const response = await ProductsService.find(id)
      setProduct(response.data.product)
      return response
    } catch (error) {
      throw error
    }
  }

  const findProcess = async (process_id) => {
    try {
      const response = await ProcessesService.find(process_id)
      setProcess(response.data.process)
      return response
    } catch (error) {
      throw error
    }
  }

  const renderView = () => {
    switch (view.name) {
      case 'timeline':
        return (
          <AuditTimeline
            timeline={timeline}
            loading={loading}
            errors={errors}
            fetchTimeline={fetchTimeline}
            onBack={() => changeView({ name: 'list', title: 'Listar Productos' })}
          />
        )

      case 'create':
        return (
          <Create
            trademarks={trademarks}
            categories={categories}
            subcategories={subcategories}
            onChangeView={changeView}
            fetchSubcategories={fetchSubcategories}
            productOptions={productOptions}
            fetchProductOptions={fetchProductOptions}
            onSubmit={createProduct}
            errors={errors}
          />
        )

      case 'edit':
        return (
          <Edit
            product={product}
            trademarks={trademarks}
            categories={categories}
            subcategories={subcategories}
            onChangeView={changeView}
            fetchSubcategories={fetchSubcategories}
            productOptions={productOptions}
            fetchProductOptions={fetchProductOptions}
            onSubmit={editProduct}
            errors={errors}
          />
        )

      case 'technical_sheet':
        return (
          <TechnicalSheets
            key={`${view.product?.id}-${view.action}`}
            product_id={view.product?.id ?? product.id}
            action={view.action}
            process_id={view.process?.id ?? process.id}
          />
        )

      case 'transformation':
        return (
          <Transformation
            product_id={view.product?.id}
            action={view.action}
            production_order_id={view.production_order}
          />
        )

      default:
        return (
          <List
            data={data}
            processes={processes}
            loading={loading}
            fetchProducts={fetchProducts}
            filterOptions={filterOptions}
            fetchFilterOptions={fetchFilterOptions}
            onChangeView={changeView}
            errors={errors}
            status={status}
            updateTechnicalSheet={updateTechnicalSheet}
            openPdf={openPdf}
          />
        )
    }
  }

  return <div>{renderView()}</div>
}

export default Products
