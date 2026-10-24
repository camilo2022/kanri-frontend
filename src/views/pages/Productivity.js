import { useState, useEffect } from 'react'
import { useDispatch } from 'react-redux'
import { useSearchParams } from 'react-router-dom'
import ProductivityPage from './productivity/Productivity'
import WorkLogRegister from './productivity/workLogs/Register'
import ProductivityService from '../../services/productivity.service'
import ProcessesService from '../../services/processes.service'

const Productivity = () => {
  const dispatch = useDispatch()
  const [loading, setLoading] = useState(false)
  const [errors, setErrors] = useState({})
  const [processes, setProcesses] = useState(null)
  const [process, setProcess] = useState(null)
  const [data, setData] = useState(null)

  // QR del puesto de trabajo: ?qr=<uuid>. Se guarda y se quita de la dirección; la ruta sigue siendo /productivity
  const [searchParams, setSearchParams] = useSearchParams()
  const [workstationToken, setWorkstationToken] = useState(() => searchParams.get('qr'))

  useEffect(() => {
    if (searchParams.get('qr')) {
      setWorkstationToken(searchParams.get('qr'))
      setSearchParams({}, { replace: true })
    }
  }, [searchParams])

  useEffect(() => {
    fetchProcesses({ in_production_order: true })
  }, [])

  const all = async (params) => {
    try {
      setLoading(true)
      const response = await ProductivityService.all(params)
      setData(response.data)
    } catch (error) {
      setErrors(error.error)
      throw error
    } finally {
      setLoading(false)
    }
  }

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

  const store = async (data) => {
    try {
      const response = await ProductivityService.store(data)
      setErrors({})
      return response
    } catch (error) {
      console.log(error)
      setErrors(error.errors)
      throw error
    }
  }

  const find = async (id) => {
    try {
      return await ProductivityService.find(id)
    } catch (error) {
      setErrors(error.errors ?? {})
      throw error
    }
  }

  const update = async (id, data) => {
    try {
      const response = await ProductivityService.update(id, data)
      setErrors({})
      return response
    } catch (error) {
      setErrors(error.errors ?? {})
      throw error
    }
  }

  const workLogs = async (id) => ProductivityService.workLogs(id)

  const deleteProductivity = async (id) => ProductivityService.deleteProductivity(id)

  const restore = async (id) => ProductivityService.restore(id)

  const workstation = async (token) => {
    try {
      return await ProductivityService.workstation(token)
    } catch (error) {
      setErrors(error.errors ?? {})
      throw error
    }
  }

  const reference = async (token, uuid) => {
    try {
      return await ProductivityService.reference(token, uuid)
    } catch (error) {
      throw error
    }
  }

  if (workstationToken) {
    return (
      <div>
        <WorkLogRegister
          token={workstationToken}
          workstation={workstation}
          reference={reference}
          start={ProductivityService.start}
          startStop={ProductivityService.startStop}
          endStop={ProductivityService.endStop}
          finish={ProductivityService.finish}
          onExit={() => setWorkstationToken(null)}
        />
      </div>
    )
  }

  return (
    <div>
      <ProductivityPage
        processes={processes}
        process={process}
        fetchProcesses={fetchProcesses}
        findProcess={findProcess}
        errors={errors}
        setErrors={setErrors}
        all={all}
        loading={loading}
        setLoading={setLoading}
        data={data}
        store={store}
        find={find}
        workLogs={workLogs}
        update={update}
        deleteProductivity={deleteProductivity}
        restore={restore}
      />
    </div>
  )
}

export default Productivity
