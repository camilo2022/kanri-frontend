import { useState, useEffect } from 'react'
import { useDispatch } from 'react-redux'
import SuppliesService from '../../services/supplies.service'
import SupplyTypesService from '../../services/supply_types.service'
import CatalogsService from '../../services/catalogs.service'
import List from './supplyTypes/supplies/List'
import Create from './supplyTypes/supplies/Create'
import Edit from './supplyTypes/supplies/Edit'
import SupplyTypes from './SupplyTypes'
import AuditService from '../../services/audits.service'
import AuditTimeline from '@/components/AuditTimeline'

const Supplies = ({ supply_type_id }) => {
  const dispatch = useDispatch()
  const [view, setView] = useState({ name: 'list', title: 'Listar Insumos' })
  const [data, setData] = useState({})
  const [supply, setSupply] = useState({})
  const [supplyType, SetSupplyType] = useState(null)
  const [models, setModels] = useState({})
  const [filterOptions, setFilterOptions] = useState({})
  const [loading, setLoading] = useState(false)
  const [errors, setErrors] = useState({})
  const [timeline, setTimeline] = useState({ audits: [], pagination: null })

  useEffect(() => {
    if (!supply_type_id) return
    findSupplyType(supply_type_id)
    if (view.name === 'edit' && view.supply?.id) {
      findSupply(view.supply.id)
    }
    setLoading(true)
    setSupply('')
    if (view.name === 'list') {
      dispatch({ type: 'set', action: 'Listar Insumos' })
    }
  }, [view, supply_type_id])

  const changeView = (newView) => {
    setTimeline({ audits: [], pagination: null })
    setErrors({})
    dispatch({ type: 'set', action: newView.title })
    setLoading(true)
    setView(newView)
  }

  const findSupplyType = async (id) => {
    try {
      const response = await SupplyTypesService.find(id)
      SetSupplyType(response.data.supply_type)
      setModels(response.data.model_types)
      setFilterOptions({})
      return response
    } catch (error) {
      throw error
    }
  }

  const fetchSupplies = async (supply_type_id, params) => {
    try {
      const response = await SuppliesService.all(supply_type_id, params)
      setData(response.data)
    } catch (error) {
      setErrors(error.error)
      throw error
    } finally {
      setLoading(false)
    }
  }

  const createSupply = async (data) => {
    try {
      const response = await SuppliesService.store(data)
      setErrors({})
      return response
    } catch (error) {
      setErrors(error.errors)
      throw error
    }
  }

  const editSupply = async (id, data) => {
    try {
      const response = await SuppliesService.update(id, data)
      setErrors({})
      return response
    } catch (error) {
      setErrors(error.errors)
      throw error
    }
  }

  const findSupply = async (id) => {
    try {
      const response = await SuppliesService.find(id)
      setSupply(response.data.supply)
      return response
    } catch (error) {
      throw error
    }
  }

  const deleteSupply = async (id) => {
    try {
      const response = await SuppliesService.destroy(id)
      return response
    } catch (error) {
      setErrors(error.error)
      throw error
    }
  }

  const restore = async (id) => {
    try {
      const response = await SuppliesService.restore(id)
      return response
    } catch (error) {
      setErrors(error.error)
      throw error
    }
  }

  const fetchCatalog = (url, params) => CatalogsService.fetchByUrl(url, params)

  const fetchFilterOptions = async (key) => {
    try {
      const field = supplyType.settings.form.find((item) => item.field === key)
      const [list, source] = Object.entries(models).find(([, item]) => item.model === field.model)
      const param = field.param || source.param
      const parent = Object.values(models).find((item) => item.model === param)
      const response = await fetchCatalog(
        parent ? source.url.replace(`{${parent.field}}`, field[parent.field]) : source.url,
      )
      setFilterOptions((prev) => ({
        ...prev,
        [key]: response.data[list].map((item) => ({
          label: []
            .concat(source.option ?? 'name')
            .map((path) => path.split('.').reduce((value, part) => value?.[part], item))
            .filter(Boolean)
            .join(' - '),
          value: item.id,
        })),
      }))
    } catch (error) {
      setFilterOptions((prev) => ({ ...prev, [key]: [] }))
    }
  }

  const fetchTimeline = async (page) => {
    try {
      setLoading(true)
      setErrors({})
      const response = await AuditService.timeline(
        '/typification/supply_types/supplies',
        view.supply.id,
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

  const renderView = () => {
    switch (view.name) {
      case 'timeline':
        return (
          <AuditTimeline
            timeline={timeline}
            loading={loading}
            errors={errors}
            fetchTimeline={fetchTimeline}
            onBack={() => changeView({ name: 'list', title: 'Listar Insumos' })}
          />
        )
      case 'create':
        return (
          <Create
            fetchCatalog={fetchCatalog}
            supply_type={supplyType}
            models={models}
            onChangeView={changeView}
            onSubmit={createSupply}
            errors={errors}
          />
        )

      case 'edit':
        return (
          <Edit
            fetchCatalog={fetchCatalog}
            supply_type={supplyType}
            models={models}
            supply={supply}
            onChangeView={changeView}
            onSubmit={editSupply}
            errors={errors}
          />
        )

      case 'back':
        return <SupplyTypes />

      default:
        return (
          <List
            key={supplyType?.id}
            data={data}
            loading={loading}
            fetchSupplies={fetchSupplies}
            filterOptions={filterOptions}
            fetchFilterOptions={fetchFilterOptions}
            onChangeView={changeView}
            deleteSupply={deleteSupply}
            restore={restore}
            errors={errors}
            supply_type={supplyType}
          />
        )
    }
  }

  return <div>{renderView()}</div>
}

export default Supplies
