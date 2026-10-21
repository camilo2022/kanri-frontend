import { useState, useEffect } from 'react'
import { useDispatch } from 'react-redux'
import EfficiencyPage from './efficiency/Efficiency'
import ProcessesService from '../../services/processes.service'

const Efficiency = () => {
  const dispatch = useDispatch()
  const [loading, setLoading] = useState(false)
  const [errors, setErrors] = useState({})
  const [processes, setProcesses] = useState(null)
  const [process, setProcess] = useState(null)

  useEffect(() => {
    fetchProcesses({ in_productivity: true })
  }, [])

  const fetchProcesses = async (params) => {
    try {
      const response = await ProcessesService.all(params)
      setProcesses(
        Array.isArray(response.data.processes)
          ? response.data.processes.map((type) => ({
              label: type.name,
              value: type.id,
            }))
          : [],
      )
    } catch (error) {
      setErrors(error.error)
      throw error
    }
  }

  const findProcess = async (process_id) => {
    try {
      const response = await ProcessesService.find(process_id)
      setProcess(response.data.process)
    } catch (error) {
      setErrors(error.error)
      throw error
    }
  }

  return (
    <div>
      <EfficiencyPage
        processes={processes}
        process={process}
        fetchProcesses={fetchProcesses}
        findProcess={findProcess}
        errors={errors}
      />
    </div>
  )
}

export default Efficiency
