import { useState, useEffect } from 'react'
import { useDispatch } from 'react-redux'
import MovementsService from '../../services/movements.service'
import ProductionOrderDetailsService from '../../services/production_order_details.service'
import List from './movements/List'
import Show from './movements/Show'

// Ingresos del primer proceso (Corte): su origen (model) no es el movimiento de otro proceso sino el turno de
// productividad donde se registró el trabajo. Se completan como un traslado más (mismo destino del movimiento y
// el proceso del turno) y se nombran "PRODUCTIVIDAD · TURNO dd/mm/aaaa", para que la tabla de ingresos, las
// confirmaciones y aprobar o rechazar funcionen igual que con un traslado.
const PRODUCTIVITY = 'App\\Models\\Productivity'

const withProductivityOrigins = (movement) => ({
  ...movement,
  movement_details_input: (movement?.movement_details_input ?? []).map((detail) => {
    if (detail.model_type !== PRODUCTIVITY || !detail.model) return detail
    const date = String(detail.model.date ?? '')
      .slice(0, 10)
      .split('-')
      .reverse()
      .join('/')
    return {
      ...detail,
      model: {
        ...detail.model,
        production_order_detail_id: movement.production_order_detail_id,
        production_order_detail: movement.production_order_detail,
        model: { ...detail.model.model, name: `PRODUCTIVIDAD · TURNO ${date}` },
      },
    }
  }),
})

const Movements = () => {
  const dispatch = useDispatch()
  const [view, setView] = useState({ name: 'list', title: 'Listar Movimientos' })
  const [data, setData] = useState({})
  const [movement, setMovement] = useState({})
  const [loading, setLoading] = useState(false)
  const [errors, setErrors] = useState({})
  const [statusesDetails, setStatusesDetails] = useState()
  const [optionDetails, setOptionDetails] = useState()

  const [sizes, setSizes] = useState()
  const [curveOriginal, setCurveOriginal] = useState()

  useEffect(() => {
    console.log(view)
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
    console.log(newView)
    setErrors({})
    dispatch({ type: 'set', action: newView.title })
    setView(newView)
  }

  const fetchMovements = async (params) => {
    try {
      const response = await MovementsService.all(params)
      setData(response.data)
    } catch (error) {
      setErrors(error.error)
      throw error
    } finally {
      setLoading(false)
    }
  }

  const findMovement = async (movement_id) => {
    try {
      const response = await MovementsService.find(movement_id)
      setMovement(withProductivityOrigins(response.data.movement))
      setSizes(response.data.movement.production_order_detail.model.trademark.sizes || [])
      console.log(response.data.movement.production_order_detail.production_order_detail_quantities)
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

  const fethProductionOrderDetails = async (param) => {
    try {
      const response = await ProductionOrderDetailsService.all(param)
      console.log(response)
      console.log(
        response.data.production_order_details.map((item) => ({
          label: `${item.model.code}-${item.production_order.cut} | ${item.destination}`,
          value: item.id,
        })),
      )
      setOptionDetails([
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

  const renderView = () => {
    switch (view.name) {
      case 'show':
        return (
          <Show
            movement={movement}
            errors={errors}
            sizes={sizes}
            curve_original={curveOriginal}
            save={save}
            approve={approve}
            decline={decline}
            cancel={cancel}
            onChangeView={changeView}
            status_details={statusesDetails}
            fethProductionOrderDetails={fethProductionOrderDetails}
            opt_details={optionDetails}
          />
        )

      default:
        return (
          <List
            data={data}
            loading={loading}
            fetchMovements={fetchMovements}
            onChangeView={changeView}
            errors={errors}
          />
        )
    }
  }

  return <div>{renderView()}</div>
}

export default Movements
