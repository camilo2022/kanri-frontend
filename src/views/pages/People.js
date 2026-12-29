import { useState, useEffect, useRef } from 'react'
import { useDispatch } from 'react-redux'
import PeopleService from '../../services/people.service'
import GenderService from '../../services/gender.service'
import BloodTypeService from '../../services/blood_types.service'
import PersonTypeService from '../../services/person_types.service'
import DocumentTypeService from '../../services/document_types.service'
import LocationsService from '../../services/locations.service'
import List from './people/List'
import Create from './people/Create'
import Edit from './people/Edit'
import AuditService from '../../services/audits.service'
import AuditTimeline from '@/components/AuditTimeline'
import { colombiaFirst } from '@/utils/colombiaFirst'

const People = () => {
  const dispatch = useDispatch()
  const [filterOptions, setFilterOptions] = useState({})
  const [view, setView] = useState({ name: 'list', title: 'Listar Personas', user: null })
  const [data, setData] = useState({})
  const [genders, setGenders] = useState({})
  const [bloodTypes, setBloodTypes] = useState({})
  const [personTypes, setPersonTypes] = useState({})
  const [documentTypes, setDocumentTypes] = useState()
  const [countries, setCountries] = useState()
  const [departments, setDepartments] = useState()
  const [cities, setCities] = useState()
  const [loading, setLoading] = useState(false)
  const [errors, setErrors] = useState({})
  const [timeline, setTimeline] = useState({ audits: [], pagination: null })
  const [person, setPerson] = useState()

  useEffect(() => {
    if (view.name === 'create' || view.name === 'edit') {
      setDocumentTypes(null)
      setCountries(null)
      setDepartments(null)
      setCities(null)
    }
    if (view.name === 'edit' && view.person?.id) {
      findPerson(view.person.id).then((response) => {
        const found = response.data.person
        const person_type_id = found.document_type?.person_type?.[0]?.id
        if (person_type_id) fecthDocumentTypes(person_type_id)
        const country_id =
          found.location?.department?.country?.id ??
          found.location?.country?.id ??
          (found.location_type === 'country' ? found.location?.id : null)
        const department_id =
          found.location?.department?.id ??
          (found.location_type === 'department' ? found.location?.id : null)
        if (country_id) fetchDepartments(country_id)
        if (department_id) fetchCities(department_id)
      })
      allGender()
      allBloodType()
      allPersonType()
      fetchCountries()
    }
    if (view.name === 'create') {
      allGender()
      allBloodType()
      allPersonType()
      fetchCountries()
    }
    setPerson('')
    setLoading(true)
    if (view.name === 'list') {
      dispatch({ type: 'set', action: 'Listar Personas' })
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
    const sources = {
      gender: { service: GenderService, list: 'genders' },
      blood_type: { service: BloodTypeService, list: 'blood_types' },
    }
    try {
      const response = await sources[key].service.all()
      setFilterOptions((prev) => ({
        ...prev,
        [key]: response.data[sources[key].list].map((item) => ({
          label: item.name,
          value: item.id,
        })),
      }))
    } catch (error) {
      setFilterOptions((prev) => ({ ...prev, [key]: [] }))
    }
  }

  const fetchPeopleRequest = useRef(0)

  const fetchPeople = async (params) => {
    const request = ++fetchPeopleRequest.current
    try {
      const response = await PeopleService.all(params)
      if (request !== fetchPeopleRequest.current) return
      setData(response.data)
    } catch (error) {
      if (request !== fetchPeopleRequest.current) return
      setErrors(error.error)
      throw error
    } finally {
      if (request === fetchPeopleRequest.current) setLoading(false)
    }
  }

  const createPerson = async (data) => {
    try {
      const response = await PeopleService.store(data)
      setErrors({})
      return response
    } catch (error) {
      setErrors(error.errors)
      throw error
    }
  }

  const allGender = async (params) => {
    try {
      const response = await GenderService.all(params)
      setGenders(response.data.genders)
    } catch (error) {
      setErrors(error.error)
    } finally {
      setLoading(false)
    }
  }

  const allBloodType = async (params) => {
    try {
      const response = await BloodTypeService.all(params)
      setBloodTypes(response.data.blood_types)
    } catch (error) {
      setErrors(error.error)
    } finally {
      setLoading(false)
    }
  }

  const allPersonType = async (params) => {
    try {
      const response = await PersonTypeService.all(params)
      setPersonTypes(response.data.person_types)
    } catch (error) {
      setErrors(error.error)
    } finally {
      setLoading(false)
    }
  }

  const fecthDocumentTypes = async (person_type_id, params) => {
    try {
      const response = await DocumentTypeService.all(person_type_id, params)
      setDocumentTypes(response.data.document_types)
    } catch (error) {
      setErrors(error.error)
    } finally {
      setLoading(false)
    }
  }

  const activeValidations = (settings) =>
    (settings?.validations ?? []).filter((validation) => !validation.deleted_at && validation.regex)

  const fetchCountries = async () => {
    try {
      const response = await LocationsService.countries({ per_page: 1000 })
      setCountries(
        colombiaFirst(
          response.data.countries.map((country) => ({
            value: country.id,
            label: country.name,
            phoneLabel: `+${country.phone_code} ${country.name}`,
            phoneCode: country.phone_code,
            validations: activeValidations(country.settings),
          })),
        ),
      )
    } catch (error) {
      setCountries([])
      setErrors(error.error)
    }
  }

  const fetchDepartments = async (country_id) => {
    setDepartments(null)
    setCities(null)
    if (!country_id) {
      setDepartments([])
      return []
    }
    try {
      const response = await LocationsService.departments(country_id, { per_page: 1000 })
      const options = response.data.departments.map((department) => ({
        value: department.id,
        label: department.name,
        hasCities: department.cities_count > 0,
      }))
      setDepartments(options)
      return options
    } catch (error) {
      setDepartments([])
      setErrors(error.error)
      return []
    }
  }

  const fetchCities = async (department_id) => {
    setCities(null)
    if (!department_id) {
      setCities([])
      return []
    }
    try {
      const response = await LocationsService.cities(department_id, { per_page: 1000 })
      const options = response.data.cities.map((city) => ({ value: city.id, label: city.name }))
      setCities(options)
      return options
    } catch (error) {
      setCities([])
      setErrors(error.error)
      return []
    }
  }

  const editPerson = async (id, data) => {
    try {
      const response = await PeopleService.update(id, data)
      setErrors({})
      return response
    } catch (error) {
      setErrors(error.errors)
      throw error
    }
  }

  const findPerson = async (id) => {
    try {
      const response = await PeopleService.find(id)
      setPerson(response.data.person)
      return response
    } catch (error) {
      throw error
    } finally {
      setLoading(false)
    }
  }

  const deletePerson = async (id) => {
    try {
      const response = await PeopleService.destroy(id)
      return response
    } catch (error) {
      throw error
    }
  }

  const restore = async (id) => {
    try {
      const response = await PeopleService.restore(id)
      return response
    } catch (error) {
      throw error
    }
  }

  const fetchTimeline = async (page) => {
    try {
      setLoading(true)
      setErrors({})
      const response = await AuditService.timeline('/people', view.person.id, {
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
            onBack={() => changeView({ name: 'list', title: 'Listar Personas' })}
          />
        )
      case 'create':
        return (
          <Create
            onChangeView={changeView}
            onSubmit={createPerson}
            errors={errors}
            genders={genders}
            bloodTypes={bloodTypes}
            personTypes={personTypes}
            fecthDocumentTypes={fecthDocumentTypes}
            documentTypes={documentTypes}
            countries={countries}
            departments={departments}
            cities={cities}
            fetchDepartments={fetchDepartments}
            fetchCities={fetchCities}
          />
        )

      case 'edit':
        return (
          <Edit
            person={person}
            onChangeView={changeView}
            onSubmit={editPerson}
            errors={errors}
            genders={genders}
            bloodTypes={bloodTypes}
            personTypes={personTypes}
            documentTypes={documentTypes}
            fecthDocumentTypes={fecthDocumentTypes}
            countries={countries}
            departments={departments}
            cities={cities}
            fetchDepartments={fetchDepartments}
            fetchCities={fetchCities}
          />
        )

      default:
        return (
          <List
            data={data}
            loading={loading}
            fetchPeople={fetchPeople}
            filterOptions={filterOptions}
            fetchFilterOptions={fetchFilterOptions}
            onChangeView={changeView}
            deletePerson={deletePerson}
            restore={restore}
            errors={errors}
          />
        )
    }
  }

  return <div>{renderView()}</div>
}

export default People
