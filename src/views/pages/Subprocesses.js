import { useState, useEffect } from 'react'
import { useDispatch } from 'react-redux'
import SubprocessesService from '../../services/subprocesses.service'
import WashTonesService from '../../services/wash_tones.service'
import CatalogsService from '../../services/catalogs.service'
import List from './processes/subprocesses/List'
import Create from './processes/subprocesses/Create'
import Edit from './processes/subprocesses/Edit'
import Processes from './Processes'
import Operations from './Operations'
import Settings from './processes/subprocesses/Settings'
import AuditService from '../../services/audits.service'
import AuditTimeline from '@/components/AuditTimeline'
import { Toast } from '@/components/Toast'

const Subprocesses = ({ process }) => {
  const dispatch = useDispatch()
  const [view, setView] = useState({ name: 'list', title: 'Listar Subprocesos' })
  const [data, setData] = useState({})
  const [models, setModels] = useState({})
  const [subprocess, setSubprocess] = useState({})
  const [loading, setLoading] = useState(false)
  const [errors, setErrors] = useState({})
  const [timeline, setTimeline] = useState({ audits: [], pagination: null })
  const [siblings, setSiblings] = useState(null)
  const [tones, setTones] = useState(null)

  useEffect(() => {
    setLoading(true)
    setSubprocess('')
    if (view.name === 'list') {
      dispatch({ type: 'set', action: 'Listar Subprocesos' })
    }
    if (view.name === 'edit' && view.subprocess?.id) {
      findSubprocess(view.subprocess?.id)
    }
    if (view.name === 'create' || view.name === 'edit') {
      fetchSiblings()
    }
    if (view.name === 'show' && view.subprocess?.id) {
      findSubprocess(view.subprocess?.id)
    }
    if (view.name === 'settings' && view.subprocess?.id) {
      findSubprocess(view.subprocess?.id)
    }
  }, [view])

  const changeView = (newView) => {
    setTimeline({ audits: [], pagination: null })
    setErrors({})
    dispatch({ type: 'set', action: newView.title })
    setLoading(true)
    setView(newView)
  }

  const fetchSubprocesses = async (process_id, params) => {
    try {
      const response = await SubprocessesService.all(process_id, params)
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
    setTones(null)
    await Promise.all([
      SubprocessesService.all(process.id)
        .then((response) => setSiblings(response.data.subprocesses))
        .catch(() => setSiblings([])),
      WashTonesService.all({ with_trashed: false, per_page: 1000 })
        .then((response) => setTones(response.data.wash_tones ?? []))
        .catch(() => setTones([])),
    ])
  }

  const createSubprocess = async (data) => {
    try {
      const response = await SubprocessesService.store(data)
      setErrors({})
      return response
    } catch (error) {
      setErrors(error.errors)
      throw error
    }
  }

  const editSubprocess = async (id, data) => {
    try {
      const response = await SubprocessesService.update(id, data)
      setErrors({})
      return response
    } catch (error) {
      setErrors(error.errors)
      throw error
    }
  }

  const findSubprocess = async (id) => {
    try {
      const response = await SubprocessesService.find(id)
      setSubprocess(response.data.subprocess)
      setModels(response.data.model_types)
      return response
    } catch (error) {
      Toast.fire({
        icon: 'error',
        title: error.message ?? 'No se pudo cargar el subproceso.',
      })
      changeView({ name: 'list', title: 'Listar Subprocesos' })
    }
  }

  const deleteSubprocess = async (id) => {
    try {
      const response = await SubprocessesService.destroy(id)
      return response
    } catch (error) {
      setErrors(error.error)
      throw error
    }
  }

  const restore = async (id) => {
    try {
      const response = await SubprocessesService.restore(id)
      return response
    } catch (error) {
      setErrors(error.error)
      throw error
    }
  }

  const qr = async (id) => {
    try {
      const response = await SubprocessesService.qr(id)
      return response
    } catch (error) {
      setErrors(error.error)
      throw error
    }
  }

  const setting = async (id, data) => {
    try {
      const response = await SubprocessesService.setting(id, data)
      setErrors({})
      setSubprocess(response.data.subprocess)
      return response
    } catch (error) {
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
        '/workflow/processes/subprocesses',
        view.subprocess.id,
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
            onBack={() => changeView({ name: 'list', title: 'Listar Subprocesos' })}
          />
        )
      case 'create':
        return (
          <Create
            onChangeView={changeView}
            onSubmit={createSubprocess}
            errors={errors}
            process={process}
            siblings={siblings}
            tones={tones}
          />
        )

      case 'edit':
        return (
          <Edit
            process={process}
            subprocess={subprocess}
            onChangeView={changeView}
            onSubmit={editSubprocess}
            errors={errors}
            siblings={siblings}
            tones={tones}
          />
        )

      case 'back':
        return <Processes />

      case 'show':
        return <Operations subprocess={subprocess} />

      case 'settings':
        return (
          <Settings
            fetchCatalog={fetchCatalog}
            subprocess={subprocess}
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
            fetchSubprocesses={fetchSubprocesses}
            onChangeView={changeView}
            deleteSubprocess={deleteSubprocess}
            restore={restore}
            qr={qr}
            errors={errors}
            process={process}
          />
        )
    }
  }

  return <div>{renderView()}</div>
}

export default Subprocesses
