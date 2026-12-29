import { useState, useEffect, useRef } from 'react'
import { useDispatch } from 'react-redux'
import EmployeesService from '../../services/employees.service'
import PeopleService from '../../services/people.service'
import PositionsService from '../../services/positions.service'
import RiskManagersService from '../../services/risk_managers.service'
import HealthEntitiesService from '../../services/health_entities.service'
import PensionFundsService from '../../services/pension_funds.service'
import CompensationFundsService from '../../services/compensation_funds.service'
import AreasService from '../../services/areas.service'
import RolesService from '../../services/roles.service'
import ProcessesService from '../../services/processes.service'
import List from './employees/List'
import Create from './employees/Create'
import Edit from './employees/Edit'
import Show from './employees/Show'
import AuditService from '../../services/audits.service'
import AuditTimeline from '@/components/AuditTimeline'

const Employees = () => {
  const dispatch = useDispatch()
  const [filterOptions, setFilterOptions] = useState({})
  const [view, setView] = useState({ name: 'list', title: 'Listar Empleados' })
  const [data, setData] = useState({})
  const [people, setPeople] = useState({})
  const [positions, setPositions] = useState({})
  const [riskManagers, setRiskManagers] = useState({})
  const [healtEntities, setHealthEntities] = useState({})
  const [pensiondFunds, setPensionFunds] = useState({})
  const [compensationFunds, setCompensationFunds] = useState({})
  const [areas, setAreas] = useState({})
  const [loading, setLoading] = useState(false)
  const [errors, setErrors] = useState({})
  const [timeline, setTimeline] = useState({ audits: [], pagination: null })
  const [employee, setEmployee] = useState()
  const [role, setRole] = useState()
  const [permissions, setPermissions] = useState()
  const [processes, setProcesses] = useState()

  useEffect(() => {
    if (view.name === 'show' && view.employee?.id) {
      findEmployee(view.employee.id)
      if (view.employee.user?.roles.length > 0) findRole(view.employee.user?.roles[0].id)
    }
    if (view.name === 'create' || view.name === 'edit') {
      setPositions(null)
    }
    if (view.name === 'edit' && view.employee?.id) {
      findEmployee(view.employee.id).then((response) => {
        const area_id = response.data.employee.position?.area?.[0]?.id
        if (area_id) allPositions(area_id)
      })
      allPeople()
      allRiskManagers()
      allHealthEntities()
      allPensiondFunds()
      allCompensationFunds()
      allAreas()
      allProcesses()
    }
    if (view.name === 'create') {
      allPeople({ with_employee: false, for_employee: true })
      allRiskManagers()
      allHealthEntities()
      allPensiondFunds()
      allCompensationFunds()
      allAreas()
      allProcesses()
    }
    setEmployee('')
    setLoading(true)
    if (view.name === 'list') {
      dispatch({ type: 'set', action: 'Listar Empleados' })
    }
  }, [view])

  const changeView = (newView) => {
    setTimeline({ audits: [], pagination: null })
    setErrors({})
    setLoading(true)
    setView(newView)
    dispatch({ type: 'set', action: newView.title })
  }

  const fetchFilterOptions = async (key) => {
    const named = (items) => items.map((item) => ({ label: item.name, value: item.id }))
    try {
      let list = []
      if (key === 'area') list = named((await AreasService.all()).data.areas)
      if (key === 'position')
        list = (await AreasService.all()).data.areas.flatMap((area) =>
          (area.positions ?? []).map((position) => ({
            label: `${area.name} · ${position.name}`,
            value: position.id,
          })),
        )
      if (key === 'workstation')
        list = (await ProcessesService.all()).data.processes.flatMap((process) =>
          !process.subprocesses?.length
            ? [{ label: process.name, value: process.id }]
            : process.subprocesses.flatMap((subprocess) =>
                !subprocess.operations?.length
                  ? [{ label: `${process.name} · ${subprocess.name}`, value: subprocess.id }]
                  : subprocess.operations.map((operation) => ({
                      label: `${process.name} · ${subprocess.name} · ${operation.name}`,
                      value: operation.id,
                    })),
              ),
        )
      if (key === 'risk_manager') list = named((await RiskManagersService.all()).data.risk_managers)
      if (key === 'health_entity')
        list = named((await HealthEntitiesService.all()).data.health_entities)
      if (key === 'pension_fund') list = named((await PensionFundsService.all()).data.pension_funds)
      if (key === 'compensation_fund')
        list = named((await CompensationFundsService.all()).data.compensation_funds)
      setFilterOptions((prev) => ({ ...prev, [key]: list }))
    } catch (error) {
      setFilterOptions((prev) => ({ ...prev, [key]: [] }))
    }
  }

  const fetchEmployeesRequest = useRef(0)

  const fetchEmployees = async (params) => {
    const request = ++fetchEmployeesRequest.current
    try {
      const response = await EmployeesService.all(params)
      if (request !== fetchEmployeesRequest.current) return
      setData(response.data)
    } catch (error) {
      if (request !== fetchEmployeesRequest.current) return
      setErrors(error.error)
      throw error
    } finally {
      if (request === fetchEmployeesRequest.current) setLoading(false)
    }
  }

  const createEmployee = async (data) => {
    try {
      const response = await EmployeesService.store(data)
      setErrors({})
      return response
    } catch (error) {
      setErrors(error.errors)
      throw error
    }
  }

  const allPeople = async (params) => {
    try {
      const response = await PeopleService.all(params)
      setPeople(response.data.people)
    } catch (error) {
      setErrors(error.error)
    } finally {
      setLoading(false)
    }
  }

  const allPositions = async (area_id, params) => {
    try {
      const response = await PositionsService.all(area_id, params)
      setPositions(response.data.positions)
    } catch (error) {
      setErrors(error.error)
    } finally {
      setLoading(false)
    }
  }

  const allRiskManagers = async (params) => {
    try {
      const response = await RiskManagersService.all(params)
      setRiskManagers(response.data.risk_managers)
    } catch (error) {
      setErrors(error.error)
    } finally {
      setLoading(false)
    }
  }

  const allHealthEntities = async (params) => {
    try {
      const response = await HealthEntitiesService.all(params)
      setHealthEntities(response.data.health_entities)
    } catch (error) {
      setErrors(error.error)
    } finally {
      setLoading(false)
    }
  }

  const allPensiondFunds = async (params) => {
    try {
      const response = await PensionFundsService.all(params)
      setPensionFunds(response.data.pension_funds)
    } catch (error) {
      setErrors(error.error)
    } finally {
      setLoading(false)
    }
  }

  const allCompensationFunds = async (params) => {
    try {
      const response = await CompensationFundsService.all(params)
      setCompensationFunds(response.data.compensation_funds)
    } catch (error) {
      setErrors(error.error)
    } finally {
      setLoading(false)
    }
  }

  const allAreas = async (params) => {
    try {
      const response = await AreasService.all(params)
      setAreas(response.data.areas)
    } catch (error) {
      setErrors(error.error)
    } finally {
      setLoading(false)
    }
  }

  const editEmployee = async (id, data) => {
    try {
      const response = await EmployeesService.update(id, data)
      setErrors({})
      return response
    } catch (error) {
      setErrors(error.errors)
      throw error
    }
  }

  const findEmployee = async (id) => {
    try {
      const response = await EmployeesService.find(id)
      setEmployee(response.data.employee)
      return response
    } catch (error) {
      throw error
    } finally {
      setLoading(false)
    }
  }

  const allProcesses = async () => {
    try {
      const response = await ProcessesService.all()
      setProcesses(response.data.processes)
    } catch (error) {
      setErrors(error.error)
    }
  }

  const deleteEmployee = async (id) => {
    try {
      const response = await EmployeesService.destroy(id)
      return response
    } catch (error) {
      throw error
    }
  }

  const restore = async (id) => {
    try {
      const response = await EmployeesService.restore(id)
      return response
    } catch (error) {
      throw error
    }
  }

  const findRole = async (id) => {
    try {
      setPermissions(null)
      const response = await RolesService.find(id)
      setRole(response.data.role)
      setPermissions(response.data.role.permissions)
      return response
    } catch (error) {
      throw error
    } finally {
      setLoading(false)
    }
  }

  const fetchTimeline = async (page) => {
    try {
      setLoading(true)
      setErrors({})
      const response = await AuditService.timeline('/employees', view.employee.id, {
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
            onBack={() => changeView({ name: 'list', title: 'Listar Empleados' })}
          />
        )
      case 'create':
        return (
          <Create
            onChangeView={changeView}
            onSubmit={createEmployee}
            allPositions={allPositions}
            errors={errors}
            people={people}
            positions={positions}
            risk_managers={riskManagers}
            health_entities={healtEntities}
            pension_funds={pensiondFunds}
            compensation_funds={compensationFunds}
            areas={areas}
            processes={processes}
          />
        )

      case 'edit':
        return (
          <Edit
            employee={employee}
            onChangeView={changeView}
            onSubmit={editEmployee}
            allPositions={allPositions}
            errors={errors}
            people={people}
            positions={positions}
            risk_managers={riskManagers}
            health_entities={healtEntities}
            pension_funds={pensiondFunds}
            compensation_funds={compensationFunds}
            areas={areas}
            processes={processes}
          />
        )

      case 'show':
        return (
          <Show
            employee={employee}
            role={role}
            findRole={findRole}
            permissions={permissions}
            onChangeView={changeView}
          />
        )

      default:
        return (
          <List
            data={data}
            loading={loading}
            fetchEmployees={fetchEmployees}
            filterOptions={filterOptions}
            fetchFilterOptions={fetchFilterOptions}
            onChangeView={changeView}
            deleteEmployee={deleteEmployee}
            restore={restore}
            errors={errors}
          />
        )
    }
  }

  return <div>{renderView()}</div>
}

export default Employees
