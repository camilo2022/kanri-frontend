import { useState, useEffect, useRef } from 'react'
import { useDispatch } from 'react-redux'
import BanksService from '../../services/banks.service'
import AccountTypesService from '../../services/account_types.service'
import List from './banks/List'
import Create from './banks/Create'
import Edit from './banks/Edit'
import AuditService from '../../services/audits.service'
import AuditTimeline from '@/components/AuditTimeline'

const Banks = () => {
  const dispatch = useDispatch()
  const [view, setView] = useState({ name: 'list', title: 'Listar Bancos' })
  const [data, setData] = useState({})
  const [bank, setBank] = useState({})
  const [loading, setLoading] = useState(false)
  const [errors, setErrors] = useState({})
  const [timeline, setTimeline] = useState({ audits: [], pagination: null })
  const [accountTypes, setAccountTypes] = useState(null)

  useEffect(() => {
    if (view.name === 'edit' && view.bank?.id) {
      findBank(view.bank.id)
    }
    setLoading(true)
    setBank('')
    if (view.name === 'list') {
      dispatch({ type: 'set', action: 'Listar Bancos' })
    }
  }, [view])

  const changeView = (newView) => {
    setTimeline({ audits: [], pagination: null })
    setErrors({})
    dispatch({ type: 'set', action: newView.title })
    setLoading(true)
    setView(newView)
  }

  const fetchBanksRequest = useRef(0)

  const fetchBanks = async (params) => {
    const request = ++fetchBanksRequest.current
    try {
      const response = await BanksService.all(params)
      if (request !== fetchBanksRequest.current) return
      setData(response.data)
    } catch (error) {
      if (request !== fetchBanksRequest.current) return
      setErrors(error.error)
      throw error
    } finally {
      if (request === fetchBanksRequest.current) setLoading(false)
    }
  }

  const createBank = async (data) => {
    try {
      const response = await BanksService.store(data)
      setErrors({})
      return response
    } catch (error) {
      setErrors(error.errors)
      throw error
    }
  }

  const editBank = async (id, data) => {
    try {
      const response = await BanksService.update(id, data)
      setErrors({})
      return response
    } catch (error) {
      setErrors(error.errors)
      throw error
    }
  }

  const findBank = async (id) => {
    try {
      const response = await BanksService.find(id)
      setBank(response.data.bank)
      return response
    } catch (error) {
      throw error
    }
  }

  const fetchAccountTypes = async () => {
    try {
      const response = await AccountTypesService.all({ with_trashed: true })
      setAccountTypes(
        response.data.account_types.map((accountType) => ({
          value: accountType.id,
          label: accountType.name,
          deleted: !!accountType.deleted_at,
        })),
      )
    } catch (error) {
      setErrors(error.error)
    }
  }

  const settingBank = async (id, data) => {
    try {
      const response = await BanksService.setting(id, data)
      setErrors({})
      return response
    } catch (error) {
      setErrors(error.errors)
      throw error
    }
  }

  const deleteBank = async (id) => {
    try {
      const response = await BanksService.destroy(id)
      return response
    } catch (error) {
      setErrors(error.error)
      throw error
    }
  }

  const restore = async (id) => {
    try {
      const response = await BanksService.restore(id)
      return response
    } catch (error) {
      setErrors(error.error)
      throw error
    }
  }

  const fetchTimeline = async (page) => {
    try {
      setLoading(true)
      setErrors({})
      const response = await AuditService.timeline('/banks', view.bank.id, {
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
            onBack={() => changeView({ name: 'list', title: 'Listar Bancos' })}
          />
        )
      case 'create':
        return <Create onChangeView={changeView} onSubmit={createBank} errors={errors} />

      case 'edit':
        return <Edit bank={bank} onChangeView={changeView} onSubmit={editBank} errors={errors} />

      default:
        return (
          <List
            data={data}
            loading={loading}
            fetchBanks={fetchBanks}
            onChangeView={changeView}
            deleteBank={deleteBank}
            restore={restore}
            accountTypes={accountTypes}
            fetchAccountTypes={fetchAccountTypes}
            settingBank={settingBank}
            errors={errors}
          />
        )
    }
  }

  return <div>{renderView()}</div>
}

export default Banks
