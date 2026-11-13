import { CRow, CCol, CCard, CCardBody, CButton, CTable, CBadge } from '@coreui/react'
import {
  User,
  IdCard,
  Mail,
  Briefcase,
  Building,
  MapPinHouse,
  MapPinned,
  CalendarFold,
  VenusAndMars,
  Phone,
  ShieldCheck,
  Lock,
  Fingerprint,
  Settings,
  ArrowLeftCircle,
  Hospital,
  BanknoteArrowDown,
  CalendarRange,
  Info,
} from 'lucide-react'
import dayjs from 'dayjs'
import { useState } from 'react'
import { IoMdArrowDropright } from 'react-icons/io'
import LoadingImage from '@/components/LoadingImage'

const Show = ({ employee, role, findRole, permissions, onChangeView }) => {
  const [loadingPermissions, setLoadingPermissions] = useState(false)

  const getInitials = (name) => {
    return name
      ? name
          .split(' ')
          .map((n) => n[0])
          .join('')
          .toUpperCase()
          .slice(0, 2)
      : '??'
  }

  return (
    <div className="animate-fade-in">
      {!employee ? (
        <CCard className="mb-4 p-3 p-md-4 shadow-sm border-0 d-flex justify-content-center align-items-center min-h-500">
          <div className="text-center">
            <div className="gears-loader mb-3">
              <div className="gears-container mb-3">
                <Settings size={40} className="gear gear-large text-primary" />
                <Settings size={24} className="gear gear-small text-secondary" />
              </div>
            </div>
            <h5 className="fw-bold font-montserrat text-secondary">
              Cargando información del usuario
            </h5>
            <p className="text-muted font-inter small">Estamos cargando la información...</p>
          </div>
        </CCard>
      ) : (
        <CCard className="mb-4 p-3 p-md-4 shadow-sm border-0">
          <div className="d-flex flex-wrap align-items-center justify-content-between gap-2 mb-4">
            <div className="d-flex align-items-center">
              <IoMdArrowDropright className="text-kanri-red" size={35} />
              <span className="fw-bold fs-5 font-montserrat">Información del Empleado</span>
            </div>
            <CButton
              className="d-flex align-items-center gap-2 font-poppins btn-primary-revolve me-2"
              onClick={() => {
                onChangeView({ name: 'list', title: 'Listar Usuarios', user: null })
              }}
            >
              <ArrowLeftCircle size={16} /> Volver
            </CButton>
          </div>
          <div className="fade-in font-inter p-2 p-md-3 bg-kanri-gray-50">
            <CRow>
              <CCol md={4} className="mb-4 d-flex">
                <CCard className="p-3 shadow-sm border-0 bg-white w-100">
                  <CCardBody className="text-center d-flex flex-column justify-content-center">
                    <div className="d-flex flex-column align-items-center mb-4">
                      <div className="rounded-circle d-flex align-items-center justify-content-center shadow-sm avatar-xl rounded-circle overflow-hidden">
                        {employee.person?.photo ? (
                          <LoadingImage
                            className="w-100 h-100 object-fit-cover"
                            src={employee.person.photo.path}
                            alt="profile"
                          />
                        ) : (
                          <span className="fw-bold text-white font-montserrat fs-avatar-xl">
                            {getInitials(employee.person?.names)}
                          </span>
                        )}
                      </div>
                    </div>
                    <h4 className="fw-extrabold font-montserrat text-dark mb-3">
                      {employee.person?.names} <br />
                      {employee.person?.last_names}
                    </h4>
                    <div className="mb-3">
                      <small className="text-uppercase text-muted fw-bold font-inter fs-2xs tracking-wider">
                        Área
                      </small>
                      <div className="mt-2">
                        <CBadge
                          color="light"
                          className="text-dark font-inter py-2 px-3 border fs-sm bg-kanri-gray-50"
                          shape="pill"
                        >
                          <MapPinHouse size={14} className="me-2 text-primary" />
                          {employee.position?.area[0]?.name || 'No aplica'}
                        </CBadge>
                      </div>
                    </div>
                    <div>
                      <small className="text-uppercase text-muted fw-bold font-inter fs-2xs tracking-wider">
                        Cargo Ocupado
                      </small>
                      <div className="text-primary font-montserrat fw-bold fs-5 mt-1">
                        <Briefcase size={18} className="me-2" />
                        {employee.position?.name || 'No aplica'}
                      </div>
                    </div>
                  </CCardBody>
                </CCard>
              </CCol>

              <CCol md={8} className="mb-4">
                <CCard className="p-3 p-md-4 shadow-sm border-0 bg-white">
                  <CCardBody>
                    <div className="position-relative p-3 border rounded-3 mb-5 mt-3 border-kanri">
                      <div className="position-absolute bg-white px-2 d-flex align-items-center gap-2 fw-bold font-montserrat section-legend-pos fs-xs tracking-wide text-kanri-accent">
                        <User size={15} strokeWidth={2.5} />
                        DATOS PERSONALES
                      </div>

                      <CRow className="gx-3">
                        <CCol xs={12} sm={12} md={12} lg={12} xl={3}>
                          <CTable
                            borderless
                            small
                            className="text-start font-inter small text-muted m-0"
                          >
                            <tbody>
                              <tr className="d-flex flex-column flex-md-row align-items-start align-items-md-center">
                                <td className="py-1 w-100 w-md-auto w-px-130">
                                  <div className="d-flex align-items-center gap-2">
                                    <div className="d-flex align-items-center justify-content-center icon-slot">
                                      <IdCard
                                        size={15}
                                        strokeWidth={1.5}
                                        className="text-secondary"
                                      />
                                    </div>
                                    <span className="fw-medium text-kanri-muted">Documento:</span>
                                  </div>
                                </td>
                                <td className="py-1 text-dark w-100">
                                  {employee.person?.document}
                                </td>
                              </tr>
                              <tr className="d-flex flex-column flex-md-row align-items-start align-items-md-center">
                                <td className="py-1 w-100 w-md-auto w-px-130">
                                  <div className="d-flex align-items-center gap-2">
                                    <div className="d-flex align-items-center justify-content-center icon-slot">
                                      <Phone
                                        size={15}
                                        strokeWidth={1.5}
                                        className="text-secondary"
                                      />
                                    </div>
                                    <span className="fw-medium text-kanri-muted">Telefono:</span>
                                  </div>
                                </td>
                                <td className="py-1 text-dark w-100">{employee.person?.phone}</td>
                              </tr>
                            </tbody>
                          </CTable>
                        </CCol>
                        <CCol xs={12} sm={12} md={12} lg={12} xl={3} className="ps-xl-4">
                          <CTable
                            borderless
                            small
                            className="text-start font-inter small text-muted m-0"
                          >
                            <tbody>
                              <tr className="d-flex flex-column flex-md-row align-items-start align-items-md-center">
                                <td className="py-1 w-md-auto w-px-105">
                                  <div className="d-flex align-items-center gap-2">
                                    <div className="d-flex align-items-center justify-content-center icon-slot">
                                      <Mail
                                        size={15}
                                        strokeWidth={1.5}
                                        className="text-secondary"
                                      />
                                    </div>
                                    <span className="fw-medium text-kanri-muted">T. Sangre:</span>
                                  </div>
                                </td>
                                <td className="py-1">
                                  <CBadge color="danger" shape="pill">
                                    {employee.person?.blood_type?.name || 'No aplica'}
                                  </CBadge>
                                </td>
                              </tr>
                              <tr className="d-flex flex-column flex-md-row align-items-start align-items-md-center">
                                <td className="py-1 w-md-auto w-px-105">
                                  <div className="d-flex align-items-center gap-2">
                                    <div className="d-flex align-items-center justify-content-center icon-slot">
                                      <VenusAndMars
                                        size={15}
                                        strokeWidth={1.5}
                                        className="text-secondary"
                                      />
                                    </div>
                                    <span className="fw-medium text-kanri-muted">Género:</span>
                                  </div>
                                </td>
                                <td className="py-1 text-dark">
                                  {employee.person?.gender?.description || 'No aplica'}
                                </td>
                              </tr>
                            </tbody>
                          </CTable>
                        </CCol>
                        <CCol xs={12} sm={12} md={12} lg={12} xl={6} className="ps-xl-5">
                          <CTable
                            borderless
                            small
                            className="text-start font-inter small text-muted m-0"
                          >
                            <tbody>
                              <tr className="d-flex flex-column flex-md-row align-items-start align-items-md-center">
                                <td className="py-1 w-md-auto w-px-135">
                                  <div className="d-flex align-items-center gap-2">
                                    <div className="d-flex align-items-center justify-content-center icon-slot">
                                      <CalendarFold
                                        size={15}
                                        strokeWidth={1.5}
                                        className="text-secondary"
                                      />
                                    </div>
                                    <span className="fw-medium text-kanri-muted">
                                      F. Nacimiento:
                                    </span>
                                  </div>
                                </td>
                                <td className="py-1 text-dark">{employee.person?.birth_date}</td>
                              </tr>
                              <tr className="d-flex flex-column flex-md-row align-items-start align-items-md-center">
                                <td className="py-1 w-md-auto w-px-105">
                                  <div className="d-flex align-items-center gap-2">
                                    <div className="d-flex align-items-center justify-content-center icon-slot">
                                      <MapPinned
                                        size={15}
                                        strokeWidth={1.5}
                                        className="text-secondary"
                                      />
                                    </div>
                                    <span className="fw-medium text-kanri-muted">Dirección:</span>
                                  </div>
                                </td>
                                <td className="py-1 text-dark">{employee.person?.address}</td>
                              </tr>
                            </tbody>
                          </CTable>
                        </CCol>
                      </CRow>
                    </div>
                    <div className="position-relative p-3 border rounded-3 mb-3 border-kanri">
                      <div className="position-absolute bg-white px-2 d-flex align-items-center gap-2 fw-bold font-montserrat section-legend-pos fs-xs tracking-wide text-kanri-accent">
                        <Building size={15} strokeWidth={2.5} />
                        DATOS DE CONTRATACIÓN
                      </div>

                      <div className="container-fluid p-0 font-inter small">
                        <div className="row py-1 border-bottom-dashed align-items-center">
                          <div className="col-12 col-sm-5 col-md-5 d-flex align-items-center gap-2 text-muted detail-label-col">
                            <Hospital size={15} strokeWidth={1.5} className="text-secondary" />
                            <span className="fw-medium text-kanri-muted">
                              Administradora de Riesgos:
                            </span>
                          </div>
                          <div className="col-12 col-sm-7 col-md-7 text-dark">
                            {employee.risk_manager?.name || 'No aplica'}
                          </div>
                        </div>
                        <div className="row py-1 border-bottom-dashed align-items-center">
                          <div className="col-12 col-sm-5 col-md-5 d-flex align-items-center gap-2 text-muted detail-label-col">
                            <Hospital size={15} strokeWidth={1.5} className="text-secondary" />
                            <span className="fw-medium text-kanri-muted">Entidad de Salud:</span>
                          </div>
                          <div className="col-12 col-sm-7 col-md-7 text-dark">
                            {employee.health_entity?.name || 'No aplica'}
                          </div>
                        </div>
                        <div className="row py-1 border-bottom-dashed align-items-center">
                          <div className="col-12 col-sm-5 col-md-5 d-flex align-items-center gap-2 text-muted detail-label-col">
                            <BanknoteArrowDown
                              size={15}
                              strokeWidth={1.5}
                              className="text-secondary"
                            />
                            <span className="fw-medium text-kanri-muted">Fondo Pensión:</span>
                          </div>
                          <div className="col-12 col-sm-7 col-md-7 text-dark">
                            {employee.pension_fund?.name || 'No aplica'}
                          </div>
                        </div>
                        <div className="row py-1 border-bottom-dashed align-items-center">
                          <div className="col-12 col-sm-5 col-md-5 d-flex align-items-center gap-2 text-muted detail-label-col">
                            <BanknoteArrowDown
                              size={15}
                              strokeWidth={1.5}
                              className="text-secondary"
                            />
                            <span className="fw-medium text-kanri-muted">Caja Compensación:</span>
                          </div>
                          <div className="col-12 col-sm-7 col-md-7 text-dark">
                            {employee.compensation_fund?.name || 'No aplica'}
                          </div>
                        </div>
                        <div className="row py-1 align-items-center">
                          <div className="col-12 col-sm-5 col-md-5 d-flex align-items-center gap-2 text-muted detail-label-col">
                            <CalendarRange size={15} strokeWidth={1.5} className="text-secondary" />
                            <span className="fw-medium text-kanri-muted">Fecha Inicio:</span>
                          </div>
                          <div className="col-12 col-sm-7 col-md-7 text-dark">
                            {dayjs(employee.start_date).format('DD/MM/YYYY')}
                          </div>
                        </div>
                        <div className="row py-1 align-items-center">
                          <div className="col-12 col-sm-5 col-md-5 d-flex align-items-center gap-2 text-muted detail-label-col">
                            <CalendarRange size={15} strokeWidth={1.5} className="text-secondary" />
                            <span className="fw-medium text-kanri-muted">Fecha Fin:</span>
                          </div>
                          <div className="col-12 col-sm-7 col-md-7 text-dark">
                            {employee.end_date
                              ? dayjs(employee.end_date).format('DD/MM/YYYY')
                              : 'No Aplica'}
                          </div>
                        </div>
                      </div>
                    </div>
                  </CCardBody>
                </CCard>
              </CCol>

              <CCol md={12} className="mb-2">
                <CCard className="shadow-sm border-0 bg-white p-3 p-md-4">
                  <div className="d-flex align-items-center gap-2 mb-4 fw-bold font-montserrat text-kanri-accent">
                    <ShieldCheck size={20} />
                    <span>Seguridad y Accesos</span>
                  </div>
                  {employee.user?.roles ? (
                    <CRow>
                      <CCol sm={12} md={6} className="border-md-end mb-4 mb-md-0">
                        <div className="small text-muted mb-3 fw-medium d-flex align-items-center gap-1">
                          <Fingerprint size={14} /> Roles Asignados
                        </div>
                        <div className="d-flex flex-column gap-2">
                          <CRow className="g-3">
                            {employee.user?.roles?.map((r, index) => (
                              <CCol
                                key={r.id}
                                sm={12}
                                lg={6}
                                xxl={4}
                                className="permission-card-wrapper"
                                style={{ animationDelay: `${index * 50}ms` }}
                              >
                                <div
                                  key={r.id}
                                  onClick={() => findRole(r.id)}
                                  className={`cursor-pointer h-100 p-2 border rounded-3 bg-white shadow-sm permission-card ${role?.id === r.id ? 'active' : ''}`}
                                >
                                  <div className="d-flex align-items-start gap-2">
                                    <div className="p-1 bg-light rounded text-primary">
                                      <ShieldCheck size={14} />
                                    </div>
                                    <div className="lh-sm">
                                      <div className="fw-bold text-dark mb-1 fs-xs">{r?.title}</div>
                                      <div className="text-muted mb-1 fs-xs font-monospace text-break">
                                        {r?.name}
                                      </div>
                                      <div className="text-secondary fs-2xs fst-italic">
                                        {r?.description || 'Sin descripción disponible'}
                                      </div>
                                    </div>
                                  </div>
                                </div>
                              </CCol>
                            ))}
                          </CRow>
                        </div>
                      </CCol>
                      <CCol sm={12} md={6} className="ps-md-4">
                        <div className="small text-muted mb-3 fw-medium d-flex align-items-center gap-1">
                          <Lock size={14} /> Detalle de Permisos para {role?.title}
                        </div>

                        <div className="permissions-container">
                          {!loadingPermissions ? (
                            <CRow className="g-3">
                              {permissions?.map((p, index) =>
                                employee?.user?.permissions?.some((up) => up.id === p.id) ? (
                                  <CCol
                                    key={p.id}
                                    sm={12}
                                    lg={6}
                                    className="permission-card-wrapper"
                                    style={{ animationDelay: `${index * 50}ms` }}
                                  >
                                    <div className="permission-card h-100 p-2 border rounded-3 bg-white shadow-sm">
                                      <div className="d-flex align-items-start gap-2">
                                        <div className="p-1 bg-light rounded text-primary">
                                          <ShieldCheck size={14} />
                                        </div>
                                        <div className="lh-sm">
                                          <div className="fw-bold text-dark mb-1 fs-xs">
                                            {p.title || p.name}
                                          </div>
                                          <div className="text-muted mb-1 fs-xs font-monospace text-break">
                                            {p.name}
                                          </div>
                                          <div className="text-secondary fs-2xs fst-italic">
                                            {p.description || 'Sin descripción disponible'}
                                          </div>
                                        </div>
                                      </div>
                                    </div>
                                  </CCol>
                                ) : null,
                              )}
                            </CRow>
                          ) : (
                            <div className="d-flex flex-column align-items-center justify-content-center py-5">
                              <div className="gears-container mb-3">
                                <Settings size={40} className="gear gear-large text-primary" />
                                <Settings size={24} className="gear gear-small text-secondary" />
                              </div>
                              <span className="text-muted font-montserrat fw-bold small ls-1">
                                SINCRONIZANDO PERMISOS...
                              </span>
                            </div>
                          )}
                        </div>
                      </CCol>
                    </CRow>
                  ) : (
                    <CCol md={12} className="mb-4 pt-md-4">
                      <div className="p-3 rounded-3 shadow-sm font-inter alert-note fs-xs mt-n30">
                        <div className="d-flex align-items-center gap-2 mb-1 fw-bold text-kanri-warning-dark">
                          <Info size={16} />
                          <span>Sin roles registrados</span>
                        </div>
                        <p className="m-0 text-kanri-warning-dark opacity-75">
                          No hay roles ni permisos asociados al usuario.
                        </p>
                      </div>
                    </CCol>
                  )}
                </CCard>
              </CCol>
            </CRow>
          </div>
        </CCard>
      )}
    </div>
  )
}

export default Show
