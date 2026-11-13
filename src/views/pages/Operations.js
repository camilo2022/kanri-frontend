import { useState, useEffect } from 'react'
import { useDispatch } from 'react-redux'
import OperationsService from '../../services/operations.service'
import SubprocessesService from '../../services/subprocesses.service'
import CatalogsService from '../../services/catalogs.service'
import List from './processes/subprocesses/operations/List'
import Create from './processes/subprocesses/operations/Create'
import Edit from './processes/subprocesses/operations/Edit'
import Settings from './processes/subprocesses/operations/Settings'
import Subprocesses from './Subprocesses'
import AuditService from '../../services/audits.service'
import AuditTimeline from '@/components/AuditTimeline'

const Operations = ({ subprocess }) => {
  const dispatch = useDispatch()
  const [view, setView] = useState({ name: 'list', title: 'Listar Operaciones' })
  const [data, setData] = useState({})
  const [models, setModels] = useState({})
  const [operation, setOperation] = useState({})
  const [loading, setLoading] = useState(false)
  const [errors, setErrors] = useState({})
  const [timeline, setTimeline] = useState({ audits: [], pagination: null })
  const [siblings, setSiblings] = useState(null)
  const [processSubprocesses, setProcessSubprocesses] = useState(null)

  useEffect(() => {
    setLoading(true)
    setOperation('')
    if (view.name === 'list') {
      dispatch({ type: 'set', action: 'Listar Operaciones' })
    }
    if (view.name === 'edit' && view.operation?.id) {
      findOperation(view.operation?.id)
    }
    if (view.name === 'create' || view.name === 'edit') {
      fetchSiblings()
    }
    if (view.name === 'settings' && view.operation?.id) {
      findOperation(view.operation?.id)
    }
  }, [view])

  const changeView = (newView) => {
    setTimeline({ audits: [], pagination: null })
    setErrors({})
    dispatch({ type: 'set', action: newView.title })
    setView(newView)
  }

  const fetchOperations = async (subprocess_id, params) => {
    try {
      const response = await OperationsService.all(subprocess_id, params)
      setData(response.data)
    } catch (error) {
      setErrors(error.error)
      throw error
    } finally {
      setLoading(false)
    }
  }

  const fetchSiblings = async () => {
    setSiblings(null)
    setProcessSubprocesses(null)
    await Promise.all([
      OperationsService.all(subprocess.id)
        .then((response) => setSiblings(response.data.operations))
        .catch(() => setSiblings([])),
      SubprocessesService.all(subprocess.process?.[0]?.id, { with_trashed: false, per_page: 1000 })
        .then((response) => setProcessSubprocesses(response.data.subprocesses ?? []))
        .catch(() => setProcessSubprocesses([])),
    ])
  }

  const createOperation = async (data) => {
    try {
      const response = await OperationsService.store(data)
      setErrors({})
      return response
    } catch (error) {
      setErrors(error.errors)
      throw error
    }
  }

  const editOperation = async (id, data) => {
    try {
      const response = await OperationsService.update(id, data)
      setErrors({})
      return response
    } catch (error) {
      setErrors(error.errors)
      throw error
    }
  }

  const findOperation = async (id) => {
    try {
      const response = await OperationsService.find(id)
      setOperation(response.data.operation)
      setModels(response.data.model_types)
      return response
    } catch (error) {
      throw error
    }
  }

  const deleteOperation = async (id) => {
    try {
      const response = await OperationsService.destroy(id)
      return response
    } catch (error) {
      setErrors(error.error)
      throw error
    }
  }

  const restore = async (id) => {
    try {
      const response = await OperationsService.restore(id)
      return response
    } catch (error) {
      setErrors(error.error)
      throw error
    }
  }

  const qr = async (id) => {
    try {
      const response = await OperationsService.qr(id)
      return response
    } catch (error) {
      setErrors(error.error)
      throw error
    }
  }
  const setting = async (id, data) => {
    try {
      const response = await OperationsService.setting(id, data)
      setErrors({})
      setOperation(response.data.operation)
      return response
    } catch (error) {
      console.log(error)
      setErrors(error)
      throw error
    }
  }

  const fetchCatalog = (url, params) => CatalogsService.fetchByUrl(url, params)

  const fetchTimeline = async (page) => {
    try {
      setLoading(true)
      setErrors({})
      const response = await AuditService.timeline(
        '/workflow/processes/subprocesses/operations',
        view.operation.id,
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
            onBack={() => changeView({ name: 'list', title: 'Listar Operaciones' })}
          />
        )
      case 'create':
        return (
          <Create
            onChangeView={changeView}
            onSubmit={createOperation}
            errors={errors}
            subprocess={subprocess}
            siblings={siblings}
            processSubprocesses={processSubprocesses}
          />
        )

      case 'edit':
        return (
          <Edit
            subprocess={subprocess}
            operation={operation}
            onChangeView={changeView}
            onSubmit={editOperation}
            errors={errors}
            siblings={siblings}
            processSubprocesses={processSubprocesses}
          />
        )

      case 'back':
        return <Subprocesses process={subprocess.process[0]} />

      case 'settings':
        return (
          <Settings
            fetchCatalog={fetchCatalog}
            operation={operation}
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
            fetchOperations={fetchOperations}
            onChangeView={changeView}
            deleteOperation={deleteOperation}
            restore={restore}
            qr={qr}
            errors={errors}
            subprocess={subprocess}
          />
        )
    }
  }

  return <div>{renderView()}</div>
}

export default Operations
