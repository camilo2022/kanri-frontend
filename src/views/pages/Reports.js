import { useState, useEffect } from 'react'
import ReportsService from '../../services/reports.service'
import Show from './reports/Show'

const Reports = () => {
  const [view, setView] = useState({ name: 'Cronograma de Produccion' })
  const [reports, setReports] = useState()
  const [report, setReport] = useState()
  const [models, setModels] = useState()
  const [errors, setErrors] = useState(null)
  const [loading, setLoading] = useState(false)
  const [loadingExport, setLoadingExport] = useState(false)
  const [statusses, setStatusses] = useState()
  const [statussesProcess, setStatussesProcess] = useState()
  const [destinations, setDestinations] = useState()
  const [data, setData] = useState([])
  const [dataFields, setDataFields] = useState()
  const [dataLevels, setDataLevels] = useState()
  const [pagination, setPagination] = useState(null)

  useEffect(() => {
    if (reports) return
    fetchReports()
  }, [reports])

  const fetchReports = async (params) => {
    try {
      setLoading(true)
      setErrors(null)
      const response = await ReportsService.all(params)
      setReports(response.data.reports)
    } catch (error) {
      setErrors(error?.errors || error)
    } finally {
      setLoading(false)
    }
  }

  const findReport = async (report_id) => {
    try {
      setLoading(true)
      setErrors(null)
      const response = await ReportsService.find(report_id)
      setReport(response.data.report)
      setModels(response.data.model_type)

      const statuses =
        response.data.statusses?.[response.data.report.settings.model] ??
        response.data.statusses?.['App\\Models\\TechnicalSheet'] ??
        []

      setStatusses(
        Array.isArray(statuses)
          ? statuses.map((item) => ({
              label: item.toUpperCase(),
              value: item,
            }))
          : [],
      )

      setStatussesProcess(
        Array.isArray(response.data.processes_status['App\\Models\\Process'])
          ? response.data.processes_status['App\\Models\\Process'].map((item) => ({
              label: item.toUpperCase(),
              value: item,
            }))
          : [],
      )

      setDestinations(
        Array.isArray(response.data.destinations)
          ? response.data.destinations.map((item) => ({
              label: item.toUpperCase(),
              value: item,
            }))
          : [],
      )
    } catch (error) {
      setErrors(error?.errors || error)
    } finally {
      setLoading(false)
    }
  }

  const generateReport = async (report_id, params) => {
    try {
      setLoading(true)
      setErrors(null)
      const response = await ReportsService.generate(report_id, params)
      setData(response.data.data)
      setDataFields(response.data.fields)
      setDataLevels(response.data.levels)
      setPagination(response.data.pagination ?? null)
    } catch (error) {
      setErrors(error?.errors || error)
      throw error
    } finally {
      setLoading(false)
    }
  }

  const exportReport = async (report_id, params, name) => {
    try {
      setLoadingExport(true)
      setErrors(null)
      const response = await ReportsService.export_report(report_id, params, name)
      setData(response.data)
    } catch (error) {
      setErrors(error?.errors || error)
      throw error
    } finally {
      setLoadingExport(false)
    }
  }

  const renderView = () => {
    switch (view.name) {
      default:
        return (
          <Show
            reports={reports}
            loading={loading}
            loading_export={loadingExport}
            errors={errors}
            findReport={findReport}
            report={report}
            setReport={setReport}
            statusses={statusses}
            statusses_process={statussesProcess}
            destinations={destinations}
            models={models}
            generateReport={generateReport}
            exportReport={exportReport}
            data={data}
            setData={setData}
            data_fields={dataFields}
            setDataFields={setDataFields}
            data_levels={dataLevels}
            pagination={pagination}
          />
        )
    }
  }

  return <div>{renderView()}</div>
}

export default Reports
