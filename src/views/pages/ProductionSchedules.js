import { useState, useEffect } from 'react'
import ProductionOrdersService from '../../services/production_orders.service'
import ProcessesService from '../../services/processes.service'
import Show from './productionSchedule/Show'

const ProductionSchedules = () => {
  const [view, setView] = useState({ name: 'Cronograma de Produccion' })
  const [data, setData] = useState()
  const [errors, setErrors] = useState(null)
  const [processes, setProcesses] = useState()
  const [processesError, setProcessesError] = useState(null)
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    if (processes) return
    fetchProcesses()
  }, [processes])

  const fetchProductionOrders = async (technical_sheet_id = null, params) => {
    try {
      setLoading(true)
      setErrors(null)
      const response = await ProductionOrdersService.all(technical_sheet_id, params)
      setData(response.data.production_orders)
      return true
    } catch (error) {
      setData(undefined)
      setErrors(error?.errors || error)
      return false
    } finally {
      setLoading(false)
    }
  }

  const fetchProcesses = async (params = { in_production_order: true, with_typologies: 1 }) => {
    try {
      setProcessesError(null)
      const response = await ProcessesService.all(params)
      const rows = Array.isArray(response.data.processes) ? response.data.processes : []
      const typologies = [
        ...new Map(
          rows.flatMap((type) => type.typologies).map((typology) => [typology.id, typology]),
        ).values(),
      ]
        .sort(
          (a, b) =>
            String(a.settings?.code ?? '').localeCompare(
              String(b.settings?.code ?? ''),
              undefined,
              { numeric: true },
            ) || a.id - b.id,
        )
        .map((typology, position) => ({ ...typology, position }))

      setProcesses(
        rows.map((type) => {
          const own = typologies.filter((typology) =>
            type.typologies.some((item) => item.id === typology.id),
          )

          return {
            label: type.name,
            value: type.id,
            id: type.id,
            name: type.name,
            typologies: own,
            typologyOptions: {
              label: type.name,
              options: own.map((typology) => ({
                ...typology,
                label: typology.name,
                value: `${type.id}_${typology.id}`,
                process_id: type.id,
                process_name: type.name,
              })),
            },
          }
        }),
      )
    } catch (error) {
      setProcessesError(error?.errors || error?.error || error || {})
    }
  }

  const renderView = () => {
    switch (view.name) {
      default:
        return (
          <Show
            data={data}
            loading={loading}
            fetchProductionOrders={fetchProductionOrders}
            processes={processes}
            fetchProcesses={fetchProcesses}
            processesError={processesError}
            errors={errors}
          />
        )
    }
  }

  return <div>{renderView()}</div>
}

export default ProductionSchedules
