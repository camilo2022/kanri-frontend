import { useState, useEffect, useRef } from 'react'
import { useSelector } from 'react-redux'
import { useSearchParams } from 'react-router-dom'
import ProductivityPage from './productivity/Productivity'
import ProductivityDetailRegister from './productivity/productivityDetails/Create'
import MyWorkstations from './productivity/productivityDetails/MyWorkstations'
import ScheduleProductivity from './productivity/productivityDetails/ScheduleProductivity'
import RecordsProductivity from './productivity/productivityDetails/RecordsProductivity'
import ScheduledProductivity from './productivity/productivityDetails/ScheduledProductivity'
import DashboardProductivity from './productivity/productivityDetails/DashboardProductivity'
import PageSkeleton from '@/components/PageSkeleton'
import AuditTimeline from '@/components/AuditTimeline'
import { Toast } from '@/components/Toast'
import AuditService from '../../services/audits.service'
import ProductivityDetailsService from '../../services/productivity_details.service'
import ProductivityService from '../../services/productivity.service'
import ProcessesService from '../../services/processes.service'
import ProductionOrdersService from '../../services/production_orders.service'
import StopsService from '../../services/stops.service'
import { referenceLabel } from '@/utils/shiftDashboard'
import { workstationsOf } from '@/utils/processWorkstations'
import { hasPermission } from '@/utils/permissions'

const Productivity = () => {
  const userActive = useSelector((state) => state.user)
  const can = (permission) => hasPermission(userActive, permission)
  const [view, setView] = useState({ name: 'list' })
  const [productivity, setProductivity] = useState(null)
  const [selected, setSelected] = useState(null)
  const [params, setParams] = useState({
    page: 1,
    per_page: 10,
    column: 'date',
    dir: 'desc',
    date_from: '',
    date_to: '',
  })
  const [loading, setLoading] = useState(false)
  const [errors, setErrors] = useState({})
  const [processes, setProcesses] = useState(null)
  const [process, setProcess] = useState(null)
  const [data, setData] = useState(null)
  const [filterErrors, setFilterErrors] = useState({})
  const [references, setReferences] = useState({})
  const [workstationOptions, setWorkstationOptions] = useState({})
  const [productivityDetails, setProductivityDetails] = useState(null)
  const [productivityDetailOptions, setProductivityDetailOptions] = useState(null)
  const [timeline, setTimeline] = useState({ audits: [], pagination: null })

  // QR del puesto de trabajo: ?qr=<uuid>. Se queda en la dirección para que al recargar la tablet siga en su puesto
  const [searchParams, setSearchParams] = useSearchParams()
  const workstationToken = searchParams.get('qr')
  const myStation = searchParams.get('station') === 'mine'
  const [myWorkstations, setMyWorkstations] = useState(null)
  const [myWork, setMyWork] = useState({ own: [], running: [] })
  const canWork = can('productivity.workstation')

  useEffect(() => {
    if (['productivity.all', 'productivity.store', 'productivity.update'].some(can)) {
      fetchProcesses({ in_production_order: true, assigned: true }).catch(() => setProcesses([]))
    } else {
      setProcesses([])
    }
    fetchMyWorkstations()
  }, [])

  useEffect(() => {
    if (workstationToken || !myWorkstations || !processes) return
    if (myStation && myWorkstations.length === 1) {
      setSearchParams({ qr: myWorkstations[0].token }, { replace: true })
    }
  }, [workstationToken, myStation, myWorkstations, processes])

  useEffect(() => {
    if (view.productivity?.id) {
      findProductivity(view.productivity.id)
    }
  }, [view])

  const fetchMyWorkstations = async () => {
    if (!canWork) {
      setMyWorkstations([])
      return
    }
    try {
      const response = await ProductivityDetailsService.myWorkstations()
      setMyWorkstations(response.data?.workstations ?? [])
      setMyWork({
        own: response.data?.own ?? [],
        running: (response.data?.running ?? []).map((work) => ({
          ...work,
          reference: referenceLabel(work.production_order),
        })),
      })
    } catch {
      setMyWorkstations([])
      setMyWork({ own: [], running: [] })
    }
  }

  const changeWorkstation = () => {
    setMyWorkstations(null)
    setSearchParams({ station: 'mine' })
    fetchMyWorkstations()
  }

  const backToProcesses = () => {
    setSearchParams({})
    fetchMyWorkstations()
  }

  const goToNextWorkstation = async () => {
    if (processes?.length) return
    try {
      const response = await ProductivityDetailsService.myWorkstations()
      const list = response.data?.workstations ?? []
      if (list.length > 1) {
        setTimeout(changeWorkstation, 2520)
      } else if (list.length === 1 && list[0].token !== workstationToken) {
        setTimeout(() => {
          Toast.fire({
            icon: 'info',
            title: list[0].start
              ? `Tu siguiente trabajo es ${list[0].name} a las ${list[0].start}`
              : `Vuelves a tu puesto: ${list[0].name}`,
          })
          setSearchParams({ qr: list[0].token })
        }, 2520)
      }
    } catch {
      return
    }
  }

  const changeView = (newView) => {
    setErrors({})
    setProductivity(null)
    setProductivityDetails(null)
    setProductivityDetailOptions(null)
    setTimeline({ audits: [], pagination: null })
    setView(newView)
  }

  const findProductivity = async (id) => {
    try {
      const response = await ProductivityService.find(id)
      setProductivity(response.data.productivity)
    } catch (error) {
      Toast.fire({ icon: 'error', title: error?.message || 'No se pudo consultar el turno' })
      changeView({ name: 'list' })
    }
  }

  const allRequest = useRef(0)

  const all = async (params) => {
    const request = ++allRequest.current
    try {
      const response = await ProductivityService.all(params)
      if (request !== allRequest.current) return
      setData(response.data)
      setFilterErrors({})
    } catch (error) {
      if (request !== allRequest.current) return
      setFilterErrors(error.errors ?? {})
      if (error.errors) setData((prev) => prev && { ...prev, productivities: [] })
      else {
        setErrors(error.error)
        setData((prev) => prev ?? { productivities: [] })
      }
      throw error
    } finally {
      if (request === allRequest.current) setLoading(false)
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
      setData(null)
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

  const detailsRequest = useRef(0)
  const fetchProductivityDetails = async (productivityId, params) => {
    const request = ++detailsRequest.current
    try {
      const response = await ProductivityDetailsService.all(productivityId, params)
      if (request === detailsRequest.current) setProductivityDetails(response.data)
      return response
    } catch (error) {
      if (request === detailsRequest.current)
        setProductivityDetails((current) => current ?? { productivity_details: [] })
      throw error
    }
  }

  const fetchProductivityDetailOptions = async (productivity_id) => {
    try {
      const response = await ProductivityDetailsService.options(productivity_id)
      setProductivityDetailOptions(response.data)
      return response
    } catch (error) {
      setProductivityDetailOptions((current) => current ?? { workstations: [], estimates: [] })
      throw error
    }
  }

  const storeProductivityDetail = async (data) => ProductivityDetailsService.store(data)

  const scheduleProductivityDetails = async (productivity_id, data) =>
    ProductivityDetailsService.schedule(productivity_id, data)

  const updateProductivityDetail = async (id, data) => ProductivityDetailsService.update(id, data)

  const removeProductivityDetail = async (id) => ProductivityDetailsService.remove(id)

  const fetchProductivityDetailReprocesses = async (id) =>
    ProductivityDetailsService.reprocesses(id)

  const storeProductivityDetailReprocess = async (id, data) =>
    ProductivityDetailsService.reprocess(id, data)

  const removeProductivityDetailReprocess = async (id, index) =>
    ProductivityDetailsService.removeReprocess(id, index)

  const fetchProductivityDetailStops = async () =>
    StopsService.all(null, { with_trashed: false, column: 'name', dir: 'asc' })

  const startProductivityDetail = async (...args) => ProductivityDetailsService.start(...args)

  const startProductivityDetailStop = async (...args) =>
    ProductivityDetailsService.startStop(...args)

  const endProductivityDetailStop = async (...args) => ProductivityDetailsService.endStop(...args)

  const finishProductivityDetail = async (...args) => ProductivityDetailsService.finish(...args)

  const plusProductivityDetail = async (...args) => ProductivityDetailsService.plus(...args)

  const minusProductivityDetail = async (...args) => ProductivityDetailsService.minus(...args)

  const fetchWorkstationOptions = async (process_id) => {
    try {
      const response = await ProcessesService.find(process_id)
      const groups = workstationsOf(response.data.process).reduce((list, item) => {
        const option = { value: item.model_id, label: item.name }
        const last = list[list.length - 1]
        return last && last.label === (item.group ?? null)
          ? [...list.slice(0, -1), { ...last, options: [...last.options, option] }]
          : [...list, { label: item.group ?? null, options: [option] }]
      }, [])
      setWorkstationOptions((prev) => ({ ...prev, [process_id]: groups }))
    } catch (error) {
      setWorkstationOptions((prev) => ({ ...prev, [process_id]: [] }))
      Toast.fire({
        icon: 'error',
        title: error?.message || 'No se pudieron consultar los puestos de trabajo',
      })
    }
  }

  const waitingLabel = (waiting) =>
    waiting.status === 'pending_transfer'
      ? 'Tienes un traslado por aceptar'
      : waiting.processes.length
        ? `Aún no llega: está en ${waiting.processes.join(', ')}`
        : 'Aún no llega: no ha empezado a trabajarse'

  const fetchReferences = async (
    process_id,
    model_type,
    model_id,
    productivity_id = null,
    chain = false,
  ) => {
    try {
      const response = await ProductionOrdersService.all(null, {
        process_id: process_id,
        model_type: model_type,
        model_id: model_id,
        with_trashed: false,
        pending_previous: 1,
        ...(productivity_id ? { productivity_id } : {}),
        ...(chain ? { chain: 1 } : {}),
      })
      setReferences((prev) => ({
        ...prev,
        [model_id]: [
          ...(response.data.production_orders ?? []).map((productionOrder) => ({
            value: productionOrder.id,
            label: referenceLabel(productionOrder),
            estimate: productionOrder.estimate,
            planned_date: productionOrder.planned_date,
            previous_missing: productionOrder.previous_missing ?? [],
            previous: productionOrder.previous ?? [],
          })),
          ...(response.data.waiting ?? []).map((productionOrder) => ({
            value: productionOrder.id,
            label: referenceLabel(productionOrder),
            planned_date: productionOrder.planned_date,
            previous_missing: [],
            previous: [],
            isDisabled: true,
            waiting: waitingLabel(productionOrder.waiting),
          })),
        ],
      }))
      return null
    } catch (error) {
      setReferences((prev) => ({ ...prev, [model_id]: [] }))
      setErrors(error.errors ?? {})
      return (
        Object.values(error?.errors ?? {})
          .flat()
          .find((message) => typeof message === 'string') ??
        error?.message ??
        'No se pudieron consultar las referencias.'
      )
    }
  }

  const deleteProductivity = async (id) => ProductivityService.deleteProductivity(id)

  const restore = async (id) => ProductivityService.restore(id)

  const workstation = async (...args) => {
    try {
      const response = await ProductivityDetailsService.workstation(...args)
      return {
        ...response,
        data: {
          ...response.data,
          reference_options: [
            {
              label: 'Programadas en este turno',
              options: (response.data?.references ?? [])
                .filter((reference) => reference.start)
                .map((reference) => ({
                  value: reference.uuid,
                  label: `${referenceLabel(reference)} · ${reference.start}`,
                })),
            },
            {
              label: 'Otras referencias',
              options: (response.data?.references ?? [])
                .filter((reference) => !reference.start)
                .map((reference) => ({ value: reference.uuid, label: referenceLabel(reference) })),
            },
          ].filter((group) => group.options.length > 0),
        },
      }
    } catch (error) {
      setErrors(error.errors ?? {})
      throw error
    }
  }

  const reference = async (token, uuid, group = null) => {
    try {
      return await ProductivityDetailsService.reference(token, uuid, group)
    } catch (error) {
      throw error
    }
  }

  const backToList = () => changeView({ name: 'list' })

  const fetchTimeline = async (page) => {
    try {
      setLoading(true)
      setErrors({})
      const response = await AuditService.timeline('/productivity', view.shift.id, {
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

  const loadingShift = <PageSkeleton />

  const renderView = () => {
    switch (workstationToken ? 'workstation' : myStation ? 'myWorkstations' : view.name) {
      case 'myWorkstations':
        return myWorkstations ? (
          <MyWorkstations
            workstations={myWorkstations}
            onChoose={(token) => setSearchParams({ qr: token })}
            onBack={backToProcesses}
          />
        ) : (
          <PageSkeleton />
        )

      case 'workstation':
        return (
          <ProductivityDetailRegister
            token={workstationToken}
            onBack={backToProcesses}
            onChangeWorkstation={(myWorkstations?.length ?? 0) > 1 ? changeWorkstation : null}
            onFinished={goToNextWorkstation}
            workstation={workstation}
            stops={fetchProductivityDetailStops}
            reference={reference}
            start={startProductivityDetail}
            startStop={startProductivityDetailStop}
            endStop={endProductivityDetailStop}
            finish={finishProductivityDetail}
            plus={plusProductivityDetail}
            minus={minusProductivityDetail}
          />
        )

      case 'timeline':
        return (
          <AuditTimeline
            timeline={timeline}
            loading={loading}
            errors={errors}
            fetchTimeline={fetchTimeline}
            onBack={backToList}
          />
        )

      case 'schedule':
        return productivity ? (
          <ScheduleProductivity
            shift={productivity}
            productivityDetails={productivityDetails}
            productivityDetailOptions={productivityDetailOptions}
            fetchProductivityDetails={fetchProductivityDetails}
            fetchProductivityDetailOptions={fetchProductivityDetailOptions}
            storeProductivityDetail={storeProductivityDetail}
            updateProductivityDetail={updateProductivityDetail}
            removeProductivityDetail={removeProductivityDetail}
            scheduleProductivityDetails={scheduleProductivityDetails}
            references={references}
            fetchReferences={fetchReferences}
            workstationOptions={workstationOptions}
            fetchWorkstationOptions={fetchWorkstationOptions}
            can={can}
            onBack={backToList}
          />
        ) : (
          loadingShift
        )

      case 'scheduled':
        return productivity ? (
          <ScheduledProductivity
            shift={productivity}
            process={process}
            productivityDetails={productivityDetails}
            productivityDetailOptions={productivityDetailOptions}
            fetchProductivityDetails={fetchProductivityDetails}
            fetchProductivityDetailOptions={fetchProductivityDetailOptions}
            storeProductivityDetail={storeProductivityDetail}
            updateProductivityDetail={updateProductivityDetail}
            removeProductivityDetail={removeProductivityDetail}
            can={can}
            onBack={backToList}
          />
        ) : (
          loadingShift
        )

      case 'board':
        return productivity ? (
          <DashboardProductivity
            shift={productivity}
            process={process}
            find={find}
            onBack={backToList}
          />
        ) : (
          loadingShift
        )

      case 'records':
        return productivity ? (
          <RecordsProductivity
            shift={productivity}
            process={process}
            productivityDetails={productivityDetails}
            productivityDetailOptions={productivityDetailOptions}
            fetchProductivityDetails={fetchProductivityDetails}
            fetchProductivityDetailOptions={fetchProductivityDetailOptions}
            storeProductivityDetail={storeProductivityDetail}
            updateProductivityDetail={updateProductivityDetail}
            removeProductivityDetail={removeProductivityDetail}
            fetchProductivityDetailReprocesses={fetchProductivityDetailReprocesses}
            storeProductivityDetailReprocess={storeProductivityDetailReprocess}
            removeProductivityDetailReprocess={removeProductivityDetailReprocess}
            can={can}
            onBack={backToList}
          />
        ) : (
          <PageSkeleton search={false} columns={11} />
        )

      default:
        return (
          <ProductivityPage
            selected={selected}
            setSelected={setSelected}
            params={params}
            setParams={setParams}
            onChangeView={changeView}
            processes={processes}
            process={process}
            findProcess={findProcess}
            canWork={canWork}
            workstations={myWork.own}
            running={myWork.running}
            onWork={(token) => setSearchParams(token ? { qr: token } : { station: 'mine' })}
            errors={errors}
            filterErrors={filterErrors}
            setErrors={setErrors}
            all={all}
            loading={loading}
            setLoading={setLoading}
            data={data}
            store={store}
            find={find}
            update={update}
            deleteProductivity={deleteProductivity}
            restore={restore}
          />
        )
    }
  }

  return <div>{renderView()}</div>
}

export default Productivity
