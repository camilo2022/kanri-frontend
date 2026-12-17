import { useState, useEffect, useRef } from 'react'
import { useDispatch } from 'react-redux'
import CompensationFundsService from '../../services/compensation_funds.service'
import List from './compensationFunds/List'
import Create from './compensationFunds/Create'
import Edit from './compensationFunds/Edit'
import AuditService from '../../services/audits.service'
import AuditTimeline from '@/components/AuditTimeline'

const CompensationFunds = () => {
  const dispatch = useDispatch()
  const [view, setView] = useState({ name: 'list', title: 'Listar Cajas de Compensación' })
  const [data, setData] = useState({})
  const [compensationFund, setCompensationFund] = useState({})
  const [loading, setLoading] = useState(false)
  const [errors, setErrors] = useState({})
  const [timeline, setTimeline] = useState({ audits: [], pagination: null })

  useEffect(() => {
    if (view.name === 'edit' && view.compensationFund?.id) {
      findCompensationFund(view.compensationFund.id)
    }
    setLoading(true)
    setCompensationFund('')
    if (view.name === 'list') {
      dispatch({ type: 'set', action: 'Listar Cajas de Compensación' })
    }
  }, [view])

  const changeView = (newView) => {
    setTimeline({ audits: [], pagination: null })
    setErrors({})
    dispatch({ type: 'set', action: newView.title })
    setLoading(true)
    setView(newView)
  }

  const fetchCompensationFundsRequest = useRef(0)

  const fetchCompensationFunds = async (params) => {
    const request = ++fetchCompensationFundsRequest.current
    try {
      const response = await CompensationFundsService.all(params)
      if (request !== fetchCompensationFundsRequest.current) return
      setData(response.data)
    } catch (error) {
      if (request !== fetchCompensationFundsRequest.current) return
      setErrors(error.error)
      throw error
    } finally {
      if (request === fetchCompensationFundsRequest.current) setLoading(false)
    }
  }

  const createCompensationFund = async (data) => {
    try {
      const response = await CompensationFundsService.store(data)
      setErrors({})
      return response
    } catch (error) {
      setErrors(error.errors)
      throw error
    }
  }

  const editCompensationFund = async (id, data) => {
    try {
      const response = await CompensationFundsService.update(id, data)
      setErrors({})
      return response
    } catch (error) {
      setErrors(error.errors)
      throw error
    }
  }

  const findCompensationFund = async (id) => {
    try {
      const response = await CompensationFundsService.find(id)
      setCompensationFund(response.data.compensation_fund)
      return response
    } catch (error) {
      throw error
    }
  }

  const deleteCompensationFund = async (id) => {
    try {
      const response = await CompensationFundsService.destroy(id)
      return response
    } catch (error) {
      setErrors(error.error)
      throw error
    }
  }

  const restore = async (id) => {
    try {
      const response = await CompensationFundsService.restore(id)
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
      const response = await AuditService.timeline(
        '/compensation_funds',
        view.compensationFund.id,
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
            onBack={() => changeView({ name: 'list', title: 'Listar Cajas de Compensación' })}
          />
        )
      case 'create':
        return (
          <Create onChangeView={changeView} onSubmit={createCompensationFund} errors={errors} />
        )

      case 'edit':
        return (
          <Edit
            compensationFund={compensationFund}
            onChangeView={changeView}
            onSubmit={editCompensationFund}
            errors={errors}
          />
        )

      default:
        return (
          <List
            data={data}
            loading={loading}
            fetchCompensationFunds={fetchCompensationFunds}
            onChangeView={changeView}
            deleteCompensationFund={deleteCompensationFund}
            restore={restore}
            errors={errors}
          />
        )
    }
  }

  return <div>{renderView()}</div>
}

export default CompensationFunds
