import { useEffect, useMemo, useState } from 'react'
import { useSelector } from 'react-redux'
import {
  CCard,
  CRow,
  CCol,
  CButton,
  CFormSwitch,
  CCollapse,
  CForm,
  CFormLabel,
  CFormInput,
} from '@coreui/react'
import { IoMdArrowDropright } from 'react-icons/io'
import {
  ShieldCheck,
  Key,
  ChevronDown,
  ChevronUp,
  CheckCircle2,
  CircleX,
  ArrowLeftCircle,
  TextInitial,
  Search,
} from 'lucide-react'
import { Toast } from '@/components/Toast'
import LoadingForm from '@/components/LoadingForm'
import { thStyle } from '@/components/StyleManagementCollection'
import DataLoader from '@/components/DataLoader'
import { hasPermission } from '@/utils/permissions'

const Show = ({ position, onChangeView, errors, roles = [], assign, remove }) => {
  const user_active = useSelector((state) => state.user)
  const [openRoles, setOpenRoles] = useState([])
  const [searchInput, setSearchInput] = useState('')
  const [query, setQuery] = useState('')

  const searchIndex = useMemo(() => {
    const normalize = (item) =>
      [item.name, item.title, item.description]
        .join(' ')
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .toLowerCase()
    return (Array.isArray(roles) ? roles : []).map((role) => ({
      id: role.id,
      text: normalize(role),
      permissions: (role.permissions ?? []).map(normalize),
    }))
  }, [roles])

  useEffect(() => {
    const handler = setTimeout(() => {
      const newQuery = searchInput
        .trim()
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .toLowerCase()
      setQuery(newQuery)
      setOpenRoles(
        newQuery
          ? searchIndex
              .filter((role) => role.permissions.some((text) => text.includes(newQuery)))
              .map((role) => role.id)
          : [],
      )
    }, 300)
    return () => clearTimeout(handler)
  }, [searchInput, searchIndex])

  const filteredRoles = useMemo(() => {
    if (!Array.isArray(roles) || !query) return roles
    const visibleIds = new Set(
      searchIndex
        .filter(
          (role) =>
            role.text.includes(query) || role.permissions.some((text) => text.includes(query)),
        )
        .map((role) => role.id),
    )
    return roles.filter((role) => visibleIds.has(role.id))
  }, [roles, query, searchIndex])

  const toggleRole = (roleId) => {
    setOpenRoles((prev) =>
      prev.includes(roleId)
        ? prev.filter((id) => id !== roleId)
        : query
          ? [...prev, roleId]
          : [roleId],
    )
  }

  useEffect(() => {
    if (Object.keys(errors).length !== 0) {
      Toast.fire({
        icon: 'error',
        title: errors.message,
      })
    }
  }, [errors])

  if (!position) {
    return (
      <LoadingForm
        title="Cargando formulario"
        subtitle="Un momento mientras se carga la información..."
        height="400px"
      />
    )
  }

  return (
    <div className="animate-fade-in">
      <CCard className="mb-4 p-3 shadow-sm border-0">
        <div className="d-flex flex-wrap align-items-center justify-content-between gap-2">
          <div className="d-flex align-items-center">
            <IoMdArrowDropright className="text-kanri-red" size={35} />
            <span className="fw-bold fs-5 font-montserrat">Permisos del cargo</span>
          </div>
          <CButton
            className="d-flex align-items-center gap-2 font-poppins btn-primary-revolve me-2"
            onClick={() => {
              onChangeView({ name: 'list', title: 'Listar Cargos', position: null })
            }}
          >
            <ArrowLeftCircle size={16} /> Volver
          </CButton>
        </div>
        <CRow>
          <CCol md={12}>
            <CForm className="row g-3 needs-validation px-0 py-3 p-md-4">
              <CCol md={4}>
                <CFormLabel
                  htmlFor="field-area"
                  className="d-flex gap-2 font-inter align-items-center"
                >
                  <TextInitial size={15} /> Área
                </CFormLabel>
                <CFormInput
                  id="field-area"
                  type="text"
                  name="area"
                  value={position.area?.[0]?.name || ''}
                  disabled
                  className="font-montserrat input-custom"
                />
              </CCol>
              <CCol md={4}>
                <CFormLabel
                  htmlFor="field-name"
                  className="d-flex gap-2 font-inter align-items-center"
                >
                  <TextInitial size={15} /> Nombre
                </CFormLabel>
                <CFormInput
                  id="field-name"
                  type="text"
                  name="name"
                  value={position.name || ''}
                  disabled
                  className="font-montserrat input-custom"
                />
              </CCol>
              <CCol md={4}>
                <CFormLabel
                  htmlFor="field-description"
                  className="d-flex gap-2 font-inter align-items-center"
                >
                  <TextInitial size={15} /> Descripción
                </CFormLabel>
                <CFormInput
                  id="field-description"
                  type="text"
                  name="description"
                  value={position?.description || ''}
                  disabled
                  className="font-montserrat input-custom"
                />
              </CCol>
            </CForm>
          </CCol>
          <CCol md={12}>
            <div className="mb-4 mt-3 px-0 px-md-4">
              <div className="d-flex flex-wrap align-items-center justify-content-between gap-2 mb-3">
                <h6 className="mb-0 fw-bold d-flex align-items-center gap-2 font-poppins">
                  <ShieldCheck className="text-kanri-red" size={18} /> Roles y Permisos Disponibles
                </h6>
                <div className="list-header-search">
                  <Search size={15} className="list-header-search-icon" />
                  <CFormInput
                    className="font-inter"
                    placeholder="Buscar rol o permiso..."
                    value={searchInput}
                    onChange={(e) => setSearchInput(e.target.value.toUpperCase())}
                  />
                </div>
              </div>
              {!Array.isArray(roles) ? (
                <div className="text-center">
                  <DataLoader />
                </div>
              ) : filteredRoles.length === 0 ? (
                <div className="text-center text-muted font-inter py-3">
                  {roles.length === 0 ? 'No hay roles' : 'No hay roles ni permisos que coincidan'}
                </div>
              ) : (
                filteredRoles.map((role) => {
                  const isAssigned = position?.roles?.some((r) => r.id === role.id)
                  const isOpen = openRoles.includes(role.id)

                  return (
                    <CCard
                      key={role.id}
                      className="role-block mb-2 border-0 shadow-sm overflow-hidden"
                    >
                      <div
                        className={`p-3 d-flex align-items-center justify-content-between cursor-pointer ${isOpen ? 'bg-kanri-gray-50' : 'bg-kanri-surface'}`}
                        onClick={() => toggleRole(role.id)}
                      >
                        <div className="d-flex align-items-center gap-3">
                          {isAssigned ? (
                            <CheckCircle2 size={22} className="text-success" />
                          ) : (
                            <CircleX size={22} className="text-danger" />
                          )}

                          <div>
                            <div className="d-flex flex-wrap align-items-center column-gap-2">
                              <span className="fw-bold text-dark font-montserrat">
                                {role.title}
                              </span>
                              <small className="text-muted font-inter">({role.name})</small>
                            </div>
                            <small className="text-muted d-block font-inter">
                              {role.description}
                            </small>
                          </div>
                        </div>
                        {isOpen ? <ChevronUp size={18} /> : <ChevronDown size={18} />}
                      </div>
                      <CCollapse visible={isOpen}>
                        {isOpen && (
                          <div className="p-3 p-md-4 border-top bg-white">
                            <div className="d-flex align-items-center gap-2 mb-3 text-secondary small fw-bold font-poppins">
                              <Key size={14} /> LISTADO DE PERMISOS PARA ESTE ROL
                            </div>

                            <div className="bg-white border rounded-3 overflow-hidden border-kanri">
                              <div className="table-responsive">
                                <table className="table table-hover align-middle mb-0 text-center font-inter grid-table-management">
                                  <thead>
                                    <tr className="font-poppins">
                                      <th
                                        className="text-center align-middle text-uppercase w-25"
                                        style={thStyle}
                                      >
                                        Nombre (Key)
                                      </th>
                                      <th
                                        className="text-center align-middle text-uppercase w-25"
                                        style={thStyle}
                                      >
                                        Título
                                      </th>
                                      <th
                                        className="text-center align-middle text-uppercase w-35"
                                        style={thStyle}
                                      >
                                        Descripción
                                      </th>
                                      <th className="text-center align-middle w-2" style={thStyle}>
                                        <CFormSwitch
                                          className="table-switch"
                                          size="lg"
                                          aria-label={`Activar todos los permisos de ${role.title}`}
                                          disabled={
                                            !hasPermission(
                                              user_active,
                                              'organizational_structure.areas.positions.authorization.assign',
                                            ) ||
                                            !hasPermission(
                                              user_active,
                                              'organizational_structure.areas.positions.authorization.remove',
                                            )
                                          }
                                          id={`check-all-${role.id}`}
                                          checked={role.permissions.every((p) =>
                                            position?.permissions?.some((up) => up.id === p.id),
                                          )}
                                          onChange={async () => {
                                            const areAllActive = role.permissions.every((p) =>
                                              position?.permissions?.some((up) => up.id === p.id),
                                            )
                                            if (areAllActive) {
                                              for (const permission of role.permissions) {
                                                await remove(position.id, permission.id)
                                              }
                                            } else {
                                              const missingPermissions = role.permissions.filter(
                                                (p) =>
                                                  !position?.permissions?.some(
                                                    (up) => up.id === p.id,
                                                  ),
                                              )
                                              for (const permission of missingPermissions) {
                                                await assign(position.id, permission.id)
                                              }
                                            }
                                          }}
                                        />
                                      </th>
                                    </tr>
                                  </thead>
                                  <tbody>
                                    {role.permissions?.map((perm, index) => (
                                      <tr
                                        key={perm.id}
                                        className="list-row-fade"
                                        style={{ animationDelay: `${Math.min(index, 15) * 25}ms` }}
                                      >
                                        <td className="table-cell text-center text-primary">
                                          {perm.name}
                                        </td>
                                        <td className="table-cell text-center fw-medium">
                                          {perm.title}
                                        </td>
                                        <td className="table-cell text-center text-muted">
                                          {perm.description}
                                        </td>
                                        <td className="table-cell text-center">
                                          <CFormSwitch
                                            className="table-switch"
                                            disabled={
                                              !hasPermission(
                                                user_active,
                                                'organizational_structure.areas.positions.authorization.assign',
                                              ) ||
                                              !hasPermission(
                                                user_active,
                                                'organizational_structure.areas.positions.authorization.remove',
                                              )
                                            }
                                            id={`perm-${perm.id}`}
                                            aria-label={`Activar ${perm.title}`}
                                            size="lg"
                                            checked={position?.permissions?.some(
                                              (p) => p.id === perm.id,
                                            )}
                                            onChange={async () => {
                                              position?.permissions?.some((p) => p.id === perm.id)
                                                ? remove(position.id, perm.id)
                                                : assign(position.id, perm.id)
                                            }}
                                          />
                                        </td>
                                      </tr>
                                    ))}
                                  </tbody>
                                </table>
                              </div>
                            </div>
                          </div>
                        )}
                      </CCollapse>
                    </CCard>
                  )
                })
              )}
            </div>
          </CCol>
        </CRow>
      </CCard>
    </div>
  )
}

export default Show
