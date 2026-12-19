import { useState, useEffect } from 'react'
import { useDispatch } from 'react-redux'
import SuppliersService from '../../services/suppliers.service'
import SupplierTypesService from '../../services/supplier_types.service'
import GenderService from '../../services/gender.service'
import BloodTypeService from '../../services/blood_types.service'
import PersonTypeService from '../../services/person_types.service'
import DocumentTypeService from '../../services/document_types.service'
import BanksService from '../../services/banks.service'
import AccountTypesService from '../../services/account_types.service'
import LocationsService from '../../services/locations.service'
import List from './supplierTypes/suppliers/List'
import Create from './supplierTypes/suppliers/Create'
import Edit from './supplierTypes/suppliers/Edit'
import SupplierTypes from './SupplierTypes'
import AuditService from '../../services/audits.service'
import AuditTimeline from '@/components/AuditTimeline'
import { colombiaFirst } from '@/utils/colombiaFirst'

const Suppliers = ({ supplier_type_id }) => {
  const dispatch = useDispatch()
  const [view, setView] = useState({ name: 'list', title: 'Listar Proveedores' })
  const [data, setData] = useState({})
  const [supplier, setSupplier] = useState({})
  const [supplierType, setSupplierType] = useState(null)
  const [genders, setGenders] = useState({})
  const [bloodTypes, setBloodTypes] = useState({})
  const [personTypes, setPersonTypes] = useState({})
  const [documentTypes, setDocumentTypes] = useState()
  const [countries, setCountries] = useState()
  const [departments, setDepartments] = useState()
  const [cities, setCities] = useState()
  const [banks, setBanks] = useState({})
  const [accountTypes, setAccountTypes] = useState({})
  const [loading, setLoading] = useState(false)
  const [errors, setErrors] = useState({})
  const [timeline, setTimeline] = useState({ audits: [], pagination: null })

  useEffect(() => {
    const loadData = async () => {
      if (!supplier_type_id) return

      setLoading(true)
      setSupplier('')
      setDocumentTypes(null)

      const supplierTypeAux = await findSupplierType(supplier_type_id)

      setCountries(null)
      setDepartments(null)
      setCities(null)

      if (view.name === 'edit' && view.supplier?.id) {
        const response = await findSupplier(view.supplier.id)
        const person = response.data.supplier.person?.[0]
        const person_type_id = person?.document_type?.person_type?.[0]?.id
        if (person_type_id) fecthDocumentTypes(person_type_id)
        const country_id =
          person?.location_type === 'city'
            ? person.location?.department?.country?.id
            : person?.location_type === 'department'
              ? person.location?.country?.id
              : person?.location_type === 'country'
                ? person.location?.id
                : null
        const department_id =
          person?.location_type === 'city'
            ? person.location?.department?.id
            : person?.location_type === 'department'
              ? person.location?.id
              : null
        if (country_id) fetchDepartments(country_id)
        if (department_id) fetchCities(department_id)
      }

      if (supplierTypeAux.data.supplier_type.settings?.has_person) {
        allGender()
        allBloodType()
        allPersonType()
        fetchCountries()
      }

      if (supplierTypeAux.data.supplier_type.settings?.has_account_bank) {
        allBanks()
        allAccountTypes()
      }

      if (view.name === 'list') {
        dispatch({ type: 'set', action: 'Listar Proveedores' })
      }
    }

    loadData()
  }, [view, supplier_type_id])

  const changeView = (newView) => {
    setTimeline({ audits: [], pagination: null })
    setErrors({})
    dispatch({ type: 'set', action: newView.title })
    setLoading(true)
    setView(newView)
  }

  const findSupplierType = async (id) => {
    try {
      const response = await SupplierTypesService.find(id)
      setSupplierType(response.data.supplier_type)
      return response
    } catch (error) {
      throw error
    }
  }

  const fetchSuppliers = async (supplier_type, params) => {
    try {
      const response = await SuppliersService.all(supplier_type, params)
      setData(response.data)
    } catch (error) {
      setErrors(error.error)
      throw error
    } finally {
      setLoading(false)
    }
  }

  const createSupplier = async (data) => {
    try {
      const response = await SuppliersService.store(data)
      setErrors({})
      return response
    } catch (error) {
      setErrors(error.errors)
      throw error
    }
  }

  const editSupplier = async (id, data) => {
    try {
      const response = await SuppliersService.update(id, data)
      setErrors({})
      return response
    } catch (error) {
      setErrors(error.errors)
      throw error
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

  const findSupplier = async (id) => {
    try {
      const response = await SuppliersService.find(id)
      setSupplier(response.data.supplier)
      return response
    } catch (error) {
      throw error
    } finally {
      setLoading(false)
    }
  }

  const deleteSupplier = async (id) => {
    try {
      const response = await SuppliersService.destroy(id)
      return response
    } catch (error) {
      setErrors(error.error)
      throw error
    }
  }

  const restore = async (id) => {
    try {
      const response = await SuppliersService.restore(id)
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

  const allBanks = async (params) => {
    try {
      const response = await BanksService.all(params)
      setBanks(response.data.banks)
    } catch (error) {
      setErrors(error.error)
    } finally {
      setLoading(false)
    }
  }

  const allAccountTypes = async (params) => {
    try {
      const response = await AccountTypesService.all(params)
      setAccountTypes(response.data.account_types)
    } catch (error) {
      setErrors(error.error)
    } finally {
      setLoading(false)
    }
  }

  const fetchTimeline = async (page) => {
    try {
      setLoading(true)
      setErrors({})
      const response = await AuditService.timeline(
        '/typification/supplier_types/suppliers',
        view.supplier.id,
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
            onBack={() => changeView({ name: 'list', title: 'Listar Proveedores' })}
          />
        )
      case 'create':
        return (
          <Create
            supplier_type={supplierType}
            onChangeView={changeView}
            onSubmit={createSupplier}
            errors={errors}
            genders={genders}
            blood_types={bloodTypes}
            person_types={personTypes}
            banks={banks}
            account_types={accountTypes}
            fecthDocumentTypes={fecthDocumentTypes}
            document_types={documentTypes}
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
            supplier_type={supplierType}
            supplier={supplier}
            onChangeView={changeView}
            onSubmit={editSupplier}
            errors={errors}
            genders={genders}
            blood_types={bloodTypes}
            person_types={personTypes}
            banks={banks}
            account_types={accountTypes}
            document_types={documentTypes}
            fecthDocumentTypes={fecthDocumentTypes}
            countries={countries}
            departments={departments}
            cities={cities}
            fetchDepartments={fetchDepartments}
            fetchCities={fetchCities}
          />
        )
      case 'back':
        return <SupplierTypes />

      default:
        return (
          <List
            data={data}
            loading={loading}
            fetchSuppliers={fetchSuppliers}
            onChangeView={changeView}
            deleteSupplier={deleteSupplier}
            restore={restore}
            errors={errors}
            supplier_type={supplierType}
          />
        )
    }
  }

  return <div>{renderView()}</div>
}

export default Suppliers
