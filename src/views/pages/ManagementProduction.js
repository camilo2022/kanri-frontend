import { useState, useEffect, useRef } from 'react'
import CollectionsService from '../../services/collections.service'
import SupplyTypesService from '../../services/supply_types.service'
import SuppliesService from '../../services/supplies.service'
import SupplierTypesService from '../../services/supplier_types.service'
import SuppliersService from '../../services/suppliers.service'
import ProductionManagement from './productionManagement/ProductionManagement'
import ProductsService from '../../services/products.service'
import TrademarksService from '../../services/trademarks.service'
import ProductionManagementService from '../../services/production_management.service'
import CategoriesService from '../../services/categories.service'
import SubcategoriesService from '../../services/subcategories.service'
import BuildersService from '../../services/builders.service'
import ProcessesService from '../../services/processes.service'
import ErrorScreen from '@/components/ErrorScreen'
import { useSearchParams } from 'react-router-dom'
import nameWithDescription from '@/utils/nameWithDescription'

const ManagementProduction = () => {
  const [errorsCreate, setErrorsCreate] = useState({})
  const [errorsBuilder, setErrorsBuilder] = useState({})

  const [collections, setCollections] = useState(null)
  const [collection, setCollection] = useState(null)
  const [trademarks, setTrademarks] = useState(null)
  const [trademarkTabs, setTrademarkTabs] = useState({})
  const [trademarksAux, setTrademarksAux] = useState(null)
  const [supplyTypes, setSupplyTypes] = useState(null)
  const [fabrics, setFabrics] = useState(null)
  const [supplierTypes, setSupplierTypes] = useState(null)
  const [suppliers, setSuppliers] = useState(null)
  const [products, setProducts] = useState(null)
  const [optStatus, setOptStatus] = useState(null)
  const [categories, setCategories] = useState(null)
  const [builders, setBuilders] = useState(null)
  const [processes, setProcesses] = useState(null)
  const [priorityChecks, setPriorityChecks] = useState(null)
  const [priorityLevels, setPriorityLevels] = useState(null)
  const [priorityRules, setPriorityRules] = useState(null)
  const [unworkedDates, setUnworkedDates] = useState([])
  const [workedProcesses, setWorkedProcesses] = useState([])
  const [readyReferences, setReadyReferences] = useState([])
  const lastRequest = useRef(0)
  const catalogsRequested = useRef(false)
  const trademarksRequest = useRef(null)
  const categoriesRequest = useRef(null)
  const [loadError, setLoadError] = useState(false)
  const [searchParams, setSearchParams] = useSearchParams()
  const [linkedView] = useState(() => {
    const collection_id = Number(searchParams.get('collection'))
    return collection_id ? { collection_id, search: searchParams.get('search') ?? '' } : null
  })

  useEffect(() => {
    if (linkedView) setSearchParams({}, { replace: true })
  }, [])

  const fetchCollections = async (params) => {
    try {
      const response = await CollectionsService.all(params)
      setCollections(
        Array.isArray(response.data.collections)
          ? response.data.collections.map((type) => ({
              label: `${type.name} - ${type.description}`,
              value: type.id,
            }))
          : [],
      )
    } catch (error) {
      throw error
    }
  }

  const refreshReadyReferences = async (collection_id) => {
    const response = await ProductionManagementService.find(collection_id)
    setReadyReferences(response.data.ready_references ?? [])
    setUnworkedDates(response.data.unworked_dates ?? [])
    setWorkedProcesses(response.data.worked_processes ?? [])
  }

  const loadCatalogs = async () => {
    try {
      await Promise.all([
        fetchSupplyTypes({ in_production_order: 'true' }),
        fetchSupplierTypes({ in_production_order: 'true' }),
        fetchBuilders(),
        fetchProcesses({ in_production_order: true }),
      ])
    } catch (error) {
      console.error('Error obteniendo los catálogos de la colección:', error)
      setLoadError(true)
    }
  }

  const findCollection = async (collection_id, params) => {
    const request = ++lastRequest.current
    if (!catalogsRequested.current) {
      catalogsRequested.current = true
      loadCatalogs()
    }
    try {
      const response = await ProductionManagementService.find(collection_id, params)
      if (request !== lastRequest.current) return
      const collection = response.data.collection
      setCollection(collection)
      setOptStatus(
        Array.isArray(response.data.status_production_order)
          ? response.data.status_production_order.map((item) => ({
              value: item,
              label: item.toUpperCase(),
            }))
          : [],
      )
      setPriorityChecks(response.data.checks)
      setPriorityLevels(response.data.levels)
      setPriorityRules(response.data.rules)
      setUnworkedDates(response.data.unworked_dates ?? [])
      setWorkedProcesses(response.data.worked_processes ?? [])
      setReadyReferences(response.data.ready_references ?? [])
      const trademarks = Object.values(collection.tree ?? {}).reduce((acc, trademark) => {
        acc[trademark.id] = {
          id: trademark.id,
          name: trademark.name,
          sizes: trademark.sizes,
          categories: Object.values(trademark.categories).reduce((categoriesAcc, category) => {
            categoriesAcc[category.id] = {
              id: category.id,
              name: category.name,
              subcategories: Object.values(category.subcategories).reduce(
                (subcategoriesAcc, subcategory) => {
                  subcategoriesAcc[subcategory.id] = {
                    id: subcategory.id,
                    name: subcategory.name,
                    technical_sheets: [],
                  }
                  return subcategoriesAcc
                },
                {},
              ),
            }
            return categoriesAcc
          }, {}),
        }
        return acc
      }, {})

      setTrademarks(trademarks)
      if (!params?.search) setTrademarkTabs(trademarks)
    } catch (error) {
      if (request !== lastRequest.current) return
      throw error
    }
  }

  const findSheets = async (collection_id, params) => {
    const response = await ProductionManagementService.find(collection_id, params)
    return response.data.collection.technical_sheets
  }

  const fetchSupplyTypes = async (params) => {
    try {
      const response = await SupplyTypesService.all({ ...params, without_supplies: true })
      setSupplyTypes(response.data.supply_types)
    } catch (error) {
      throw error
    }
  }

  const fetchFabrics = async () => {
    try {
      const fabricType = supplyTypes.find((item) => item.settings?.paragraph === 'fabric')
      if (!fabricType) {
        setFabrics({})
        return
      }
      const response = await SuppliesService.all(fabricType.id, { with_trashed: 1 })
      setFabrics(
        Array.isArray(response.data.supplies)
          ? response.data.supplies.reduce((acc, supply) => {
              acc[supply.id] = {
                label: nameWithDescription(supply),
                value: supply.id,
                data: supply,
              }
              return acc
            }, {})
          : {},
      )
    } catch (error) {
      throw error
    }
  }

  const fetchSupplierTypes = async (params) => {
    try {
      const response = await SupplierTypesService.all(params)
      setSupplierTypes(response.data.supplier_types)
    } catch (error) {
      throw error
    }
  }

  const fetchSuppliers = async () => {
    try {
      const productionType = supplierTypes.find((item) => item.settings?.paragraph === 'production')
      if (!productionType) {
        setSuppliers({})
        return
      }
      const response = await SuppliersService.all(productionType.id)
      setSuppliers(
        Array.isArray(response.data.suppliers)
          ? response.data.suppliers.reduce((acc, supplier) => {
              acc[supplier.id] = {
                label: `${supplier.settings?.code} - ${supplier.name}`,
                value: supplier.id,
                data: supplier,
              }
              return acc
            }, {})
          : {},
      )
    } catch (error) {
      throw error
    }
  }

  const fetchProducts = async (params) => {
    try {
      const response = await ProductsService.all(params)
      setProducts(response.data.products)
    } catch (error) {
      throw error
    }
  }

  const fetchTrademarks = () => {
    if (!trademarksRequest.current) {
      trademarksRequest.current = TrademarksService.all()
        .then((response) => setTrademarksAux(response.data.trademarks))
        .catch((error) => {
          trademarksRequest.current = null
          throw error
        })
    }
    return trademarksRequest.current
  }

  const fetchCategories = () => {
    if (!categoriesRequest.current) {
      categoriesRequest.current = CategoriesService.all()
        .then((response) => setCategories(response.data.categories))
        .catch((error) => {
          categoriesRequest.current = null
          throw error
        })
    }
    return categoriesRequest.current
  }

  const fetchSubcategories = async (category_id) => {
    try {
      const response = await SubcategoriesService.all(category_id)
      return response.data.subcategories
    } catch (error) {
      throw error
    }
  }

  const createProduct = async (data) => {
    try {
      const response = await ProductsService.store(data)
      setErrorsCreate({})
      return response
    } catch (error) {
      setErrorsCreate(error.errors)
      throw error
    }
  }

  const save = async (data) => {
    const response = await ProductionManagementService.save(data)
    return response
  }

  const create_builder = async (data) => {
    try {
      const response = await BuildersService.store(data)
      setErrorsBuilder({})
      return response
    } catch (error) {
      setErrorsBuilder(error.errors)
      throw error
    }
  }

  const update_builder = async (data, uuid) => {
    try {
      const response = await BuildersService.update(data, uuid)
      fetchBuilders()
      setErrorsBuilder({})
      return response
    } catch (error) {
      setErrorsBuilder(error.errors)
      throw error
    }
  }

  const delete_builder = async (uuid) => {
    try {
      const response = await BuildersService.destroy(uuid)
      setErrorsBuilder({})
      return response
    } catch (error) {
      setErrorsBuilder(error.errors)
      throw error
    }
  }

  const fetchBuilders = async () => {
    try {
      const response = await BuildersService.all()
      setBuilders(response.data.builders)
    } catch (error) {
      throw error
    }
  }

  const fetchProcesses = async (params) => {
    try {
      const response = await ProcessesService.all(params)
      setProcesses(response.data.processes)
    } catch (error) {
      throw error
    }
  }

  useEffect(() => {
    const loadInitial = async () => {
      try {
        await fetchCollections()
      } catch (error) {
        console.error('Error en la carga inicial:', error)
        setLoadError(true)
      }
    }

    loadInitial()
  }, [])

  useEffect(() => {
    if (!supplyTypes) return

    const loadFabrics = async () => {
      try {
        await fetchFabrics()
      } catch (error) {
        console.error('Error obteniendo telas:', error)
        setLoadError(true)
      }
    }

    loadFabrics()
  }, [supplyTypes])

  useEffect(() => {
    if (!supplierTypes) return

    const loadSuppliers = async () => {
      try {
        await fetchSuppliers()
      } catch (error) {
        console.error('Error obteniendo proveedores:', error)
        setLoadError(true)
      }
    }

    loadSuppliers()
  }, [supplierTypes])

  if (loadError) {
    return <ErrorScreen code="500" />
  }

  return (
    <div>
      <ProductionManagement
        linked_view={linkedView}
        collections={collections}
        collection={collection}
        setCollection={setCollection}
        findCollection={findCollection}
        findSheets={findSheets}
        trademarks={trademarks}
        trademark_tabs={trademarkTabs}
        fabrics={fabrics}
        suppliers={suppliers}
        products={products}
        fetchProducts={fetchProducts}
        aux_trademarks={trademarksAux}
        fetchTrademarks={fetchTrademarks}
        fetchCategories={fetchCategories}
        errors_create={errorsCreate}
        createProduct={createProduct}
        save={save}
        opt_status={optStatus}
        categories={categories}
        fetchSubcategories={fetchSubcategories}
        create_builder={create_builder}
        update_builder={update_builder}
        delete_builder={delete_builder}
        errors_builder={errorsBuilder}
        builders={builders}
        fetchBuilders={fetchBuilders}
        processes={processes}
        priority_checks={priorityChecks}
        priority_levels={priorityLevels}
        priority_rules={priorityRules}
        unworked_dates={unworkedDates}
        worked_processes={workedProcesses}
        ready_references={readyReferences}
        refreshReadyReferences={refreshReadyReferences}
      />
    </div>
  )
}

export default ManagementProduction
