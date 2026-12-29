import { useState, useEffect, useRef } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import { useSearchParams } from 'react-router-dom'
import MovementsService from '../../services/movements.service'
import TrademarksService from '../../services/trademarks.service'
import CategoriesService from '../../services/categories.service'
import CollectionsService from '../../services/collections.service'
import GarmentTypesService from '../../services/garment_types.service'
import ColorsService from '../../services/colors.service'
import ProductivityDetailsService from '../../services/productivity_details.service'
import List from './movements/List'
import Show from './movements/Show'
import AuditService from '../../services/audits.service'
import AuditTimeline from '@/components/AuditTimeline'

const PRODUCTIVITY_DETAIL = 'App\\Models\\ProductivityDetail'

const withProductivityOrigins = (movement) => ({
  ...movement,
  movement_details_input: (movement?.movement_details_input ?? []).map((detail) => {
    if (detail.model_type !== PRODUCTIVITY_DETAIL || !detail.model) return detail
    const shift = detail.model.productivity
    return {
      ...detail,
      model: {
        ...detail.model,
        model_type: PRODUCTIVITY_DETAIL,
        model_id: detail.model.id,
        production_order_detail_id: movement.production_order_detail_id,
        production_order_detail: movement.production_order_detail,
        model: { ...shift?.model, name: 'PRODUCTIVIDAD' },
      },
    }
  }),
})

const Movements = () => {
  const dispatch = useDispatch()
  const user = useSelector((state) => state.user)
  const [filterOptions, setFilterOptions] = useState({})
  const [view, setView] = useState({ name: 'list', title: 'Listar Movimientos' })
  const [data, setData] = useState({})
  const [movement, setMovement] = useState({})
  const [loading, setLoading] = useState(false)
  const [errors, setErrors] = useState({})
  const [timeline, setTimeline] = useState({ audits: [], pagination: null })
  const [statusesDetails, setStatusesDetails] = useState()
  const [holdingProcesses, setHoldingProcesses] = useState([])
  const [freeProcesses, setFreeProcesses] = useState([])
  const [reassignmentOptions, setReassignmentOptions] = useState()

  const [sizes, setSizes] = useState()
  const [curveOriginal, setCurveOriginal] = useState()

  useEffect(() => {
    if (view.name === 'show' && view.movement?.id) {
      findMovement(view.movement.id)
    }
    setLoading(true)
    setMovement('')
    if (view.name === 'list') {
      dispatch({ type: 'set', action: 'Listar Movimientos' })
    }
  }, [view])

  const changeView = (newView) => {
    setTimeline({ audits: [], pagination: null })
    setErrors({})
    dispatch({ type: 'set', action: newView.title })
    setLoading(true)
    setView(newView)
  }

  const [searchParams, setSearchParams] = useSearchParams()
  const movementParam = searchParams.get('movement')

  useEffect(() => {
    if (!movementParam) return
    changeView({ name: 'show', title: 'Visualizar Movimiento', movement: { id: movementParam } })
    setSearchParams({}, { replace: true })
  }, [movementParam])

  const fetchFilterOptions = async (key) => {
    const fixed = {
      process: (user?.processes ?? []).map((process) => ({
        label: process.name,
        value: process.id,
      })),
      destination: ['NACIONAL', 'MEDELLIN', 'STARA'].map((destination) => ({
        label: destination,
        value: destination,
      })),
      status: ['Ingreso', 'Salida', 'Movimiento'].map((status) => ({
        label: status,
        value: status,
      })),
    }
    if (fixed[key]) {
      setFilterOptions((prev) => ({ ...prev, [key]: fixed[key] }))
      return
    }
    const sources = {
      trademark: { service: TrademarksService, list: 'trademarks' },
      category: { service: CategoriesService, list: 'categories' },
      collection: { service: CollectionsService, list: 'collections' },
      garment_type: { service: GarmentTypesService, list: 'garment_types' },
      color: { service: ColorsService, list: 'colors' },
    }
    try {
      const response = await sources[key].service.all()
      setFilterOptions((prev) => ({
        ...prev,
        [key]: response.data[sources[key].list].map((item) => ({
          label:
            key === 'collection'
              ? [item.name, item.description].filter(Boolean).join(' - ')
              : [item.settings?.code, item.name].filter(Boolean).join(' - '),
          value: item.id,
        })),
      }))
    } catch (error) {
      setFilterOptions((prev) => ({ ...prev, [key]: [] }))
    }
  }

  const fetchMovementsRequest = useRef(0)

  const fetchMovements = async (params) => {
    const request = ++fetchMovementsRequest.current
    try {
      const response = await MovementsService.all(params)
      if (request !== fetchMovementsRequest.current) return
      setData(response.data)
    } catch (error) {
      if (request !== fetchMovementsRequest.current) return
      setErrors(error.error)
      throw error
    } finally {
      if (request === fetchMovementsRequest.current) setLoading(false)
    }
  }

  const findMovement = async (movement_id) => {
    try {
      const response = await MovementsService.find(movement_id)
      setMovement(withProductivityOrigins(response.data.movement))
      setSizes(
        response.data.sizes ||
          response.data.movement.production_order_detail.model.trademark.sizes ||
          [],
      )
      setCurveOriginal(
        response.data.movement.production_order_detail.production_order_detail_quantities.reduce(
          (acc, item) => {
            acc[item.size_id] = item.quantity
            return acc
          },
          {},
        ),
      )
      setStatusesDetails(response.data.statuses)
      setHoldingProcesses(response.data.holding_processes)
      setFreeProcesses(response.data.free_processes)
      return response
    } catch (error) {
      setErrors(error.error)
      throw error
    } finally {
      setLoading(false)
    }
  }

  const save = async (data) => {
    try {
      const response = await MovementsService.save(data)

      setErrors({})

      if (data.movement_origin_id) {
        await findMovement(data.movement_origin_id)
      }

      return response
    } catch (error) {
      setErrors(error.errors)
      throw error
    }
  }

  const approve = async (data) => {
    try {
      const response = await MovementsService.approve(data)

      setErrors({})

      if (data.movement_origin_id) {
        await findMovement(data.movement_origin_id)
      }

      return response
    } catch (error) {
      setErrors(error.errors)
      await findMovement(data.movement_origin_id)
      throw error
    }
  }

  const decline = async (data) => {
    try {
      const response = await MovementsService.decline(data)

      setErrors({})

      if (data.movement_origin_id) {
        await findMovement(data.movement_origin_id)
      }

      return response
    } catch (error) {
      setErrors(error.errors)
      await findMovement(data.movement_origin_id)
      throw error
    }
  }

  const cancel = async (data) => {
    try {
      const response = await MovementsService.cancel(data)
      setErrors({})
      if (data.movement_origin_id) {
        await findMovement(data.movement_origin_id)
      }

      return response
    } catch (error) {
      setErrors(error.errors)
      await findMovement(data.movement_origin_id)
      throw error
    }
  }

  const fetchReassignmentOptions = async (param) => {
    try {
      const response = await MovementsService.reassignmentOptions(param)
      setReassignmentOptions([
        ...response.data.production_order_details.map((item) => ({
          label: `${item.model.code}-${item.production_order.cut} | ${item.destination}`,
          value: item.id,
          sizes: item.model?.trademark?.sizes?.map((size) => size.id) ?? [],
        })),
      ])
    } catch (error) {
      setErrors(error)
      throw error
    }
  }

  const fetchTimeline = async (page) => {
    try {
      setLoading(true)
      setErrors({})
      const response = await AuditService.timeline('/movements', view.movement.id, {
        page,
        per_page: 20,
      })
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
            onBack={() => changeView({ name: 'list', title: 'Listar Movimientos' })}
          />
        )
      case 'show':
        return (
          <Show
            movement={movement}
            sizes={sizes}
            curve_original={curveOriginal}
            errors={errors}
            save={save}
            approve={approve}
            decline={decline}
            cancel={cancel}
            onChangeView={changeView}
            status_details={statusesDetails}
            holding_processes={holdingProcesses}
            free_processes={freeProcesses}
            fetchReassignmentOptions={fetchReassignmentOptions}
            reassignment_options={reassignmentOptions}
            productivity={ProductivityDetailsService.movement}
          />
        )

      default:
        return (
          <List
            data={data}
            loading={loading}
            fetchMovements={fetchMovements}
            filterOptions={filterOptions}
            fetchFilterOptions={fetchFilterOptions}
            onChangeView={changeView}
            errors={errors}
          />
        )
    }
  }

  return <div>{renderView()}</div>
}

export default Movements
