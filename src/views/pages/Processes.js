import { useState, useEffect } from 'react'
import { useDispatch } from 'react-redux'
import ProcessesService from '../../services/processes.service'
import WashTonesService from '../../services/wash_tones.service'
import CatalogsService from '../../services/catalogs.service'
import MovementsService from '../../services/movements.service'
import List from './processes/List'
import Create from './processes/Create'
import Edit from './processes/Edit'
import Settings from './processes/Settings'
import Subprocesses from './Subprocesses'
import Graph from './processes/Graph'
import Holding from './processes/Holding'
import AuditService from '../../services/audits.service'
import AuditTimeline from '@/components/AuditTimeline'

const Processes = () => {
  const dispatch = useDispatch()
  const [view, setView] = useState({ name: 'list', title: 'Listar Procesos' })
  const [data, setData] = useState({})
  const [models, setModels] = useState({})
  const [process, setProcess] = useState({})
  const [processes, setProcesses] = useState({})
  const [tones, setTones] = useState([])
  const [holding, setHolding] = useState({})
  const [loading, setLoading] = useState(false)
  const [errors, setErrors] = useState({})
  const [timeline, setTimeline] = useState({ audits: [], pagination: null })

  useEffect(() => {
    setLoading(true)
    setProcess('')
    if (view.name === 'list') {
      dispatch({ type: 'set', action: 'Listar Procesos' })
    }
    if (view.name === 'create' || view.name === 'edit') {
      setProcesses(null)
    }
    if (view.name === 'create') {
      fetchProcesses()
    }
    if (view.name === 'edit' && view.process?.id) {
      findProcess(view.process?.id)
      fetchProcesses({ process_id: view.process?.id })
    }
    if (view.name === 'show' && view.process?.id) {
      findProcess(view.process?.id)
    }
    if (view.name === 'settings' && view.process?.id) {
      findProcess(view.process?.id)
    }
    if (view.name === 'graph') {
      fetchLines()
    }
  }, [view])

  const changeView = (newView) => {
    setTimeline({ audits: [], pagination: null })
    setErrors({})
    dispatch({ type: 'set', action: newView.title })
    setView(newView)
  }

  const fetchProcesses = async (params) => {
    try {
      const response = await ProcessesService.all(params)
      setData(response.data)
      setProcesses(response.data.processes)
    } catch (error) {
      setErrors(error.error)
      throw error
    } finally {
      setLoading(false)
    }
  }

  const fetchLines = async () => {
    try {
      const response = await WashTonesService.all({ with_trashed: false })
      setTones(response.data.wash_tones ?? [])
    } catch {
      setTones([])
    }
    try {
      await fetchProcesses({ with_trashed: false })
    } catch {
      setProcesses([])
    }
  }

  const createProcess = async (data) => {
    try {
      const response = await ProcessesService.store(data)
      setErrors({})
      return response
    } catch (error) {
      setErrors(error.errors)
      throw error
    }
  }

  const editProcess = async (id, data) => {
    try {
      const response = await ProcessesService.update(id, data)
      setErrors({})
      return response
    } catch (error) {
      setErrors(error.errors)
      throw error
    }
  }

  const findProcess = async (id) => {
    try {
      const response = await ProcessesService.find(id)
      setProcess(response.data.process)
      setModels(response.data.model_types)
      return response
    } catch (error) {
      throw error
    }
  }

  const deleteProcess = async (id) => {
    try {
      const response = await ProcessesService.destroy(id)
      return response
    } catch (error) {
      setErrors(error.error)
      throw error
    }
  }

  const restore = async (id) => {
    try {
      const response = await ProcessesService.restore(id)
      return response
    } catch (error) {
      setErrors(error.error)
      throw error
    }
  }

  const qr = async (id) => {
    try {
      const response = await ProcessesService.qr(id)
      return response
    } catch (error) {
      setErrors(error.error)
      throw error
    }
  }

  const setting = async (id, data) => {
    try {
      const response = await ProcessesService.setting(id, data)
      setErrors({})
      setProcess(response.data.process)
      return response
    } catch (error) {
      console.log(error)
      setErrors(error)
      throw error
    }
  }

  const fetchHolding = async (params) => {
    try {
      const response = await MovementsService.all({
        ...params,
        process_id: view.process.id,
        with_stock: true,
      })
      setHolding(response.data)
    } catch (error) {
      setErrors(error.error)
      throw error
    } finally {
      setLoading(false)
    }
  }

  const fetchLotMovements = (production_order_detail_id) =>
    MovementsService.all({ production_order_detail_id })

  const saveMovement = (data) => MovementsService.save(data)

  const fetchCatalog = (url, params) => CatalogsService.fetchByUrl(url, params)

  const fetchTimeline = async (page) => {
    try {
      setLoading(true)
      setErrors({})
      const response = await AuditService.timeline('/workflow/processes', view.process.id, {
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
            onBack={() => changeView({ name: 'list', title: 'Listar Procesos' })}
          />
        )
      case 'create':
        return (
          <Create
            onChangeView={changeView}
            onSubmit={createProcess}
            errors={errors}
            processes={processes}
          />
        )

      case 'edit':
        return (
          <Edit
            process={process}
            onChangeView={changeView}
            onSubmit={editProcess}
            errors={errors}
            processes={processes}
          />
        )

      case 'show':
        return <Subprocesses process={process} />

      case 'graph':
        return (
          <Graph
            process={view.process}
            processes={processes}
            tones={tones}
            loading={loading}
            onChangeView={changeView}
          />
        )

      case 'holding':
        return (
          <Holding
            process={view.process}
            data={holding}
            loading={loading}
            fetchHolding={fetchHolding}
            fetchLotMovements={fetchLotMovements}
            save={saveMovement}
            onChangeView={changeView}
            errors={errors}
          />
        )

      case 'settings':
        return (
          <Settings
            fetchCatalog={fetchCatalog}
            process={process}
            onChangeView={changeView}
            errors={errors}
            setting={setting}
            models={models}
          />
        )

      default:
        return (
          <List
            data={data}
            loading={loading}
            fetchProcesses={fetchProcesses}
            onChangeView={changeView}
            deleteProcess={deleteProcess}
            restore={restore}
            qr={qr}
            errors={errors}
          />
        )
    }
  }

  return <div>{renderView()}</div>
}

export default Processes
