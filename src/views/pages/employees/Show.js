import { Fragment, useState } from 'react'
import { CRow, CCol, CCard, CButton, CBadge } from '@coreui/react'
import {
  User,
  IdCard,
  Mail,
  Briefcase,
  Building,
  MapPinHouse,
  MapPinned,
  MapPin,
  CalendarFold,
  VenusAndMars,
  Phone,
  ShieldCheck,
  Lock,
  Fingerprint,
  ArrowLeftCircle,
  Hospital,
  HeartPulse,
  BanknoteArrowDown,
  CalendarRange,
  Info,
  Droplet,
  Contact,
  Factory,
  Hourglass,
} from 'lucide-react'
import dayjs from 'dayjs'
import { IoMdArrowDropright } from 'react-icons/io'
import LoadingImage from '@/components/LoadingImage'
import PageSkeleton from '@/components/PageSkeleton'
import DataLoader from '@/components/DataLoader'
import logoB from '../../../assets/brand/logo-b.png'

const InfoBox = ({ icon: Icon, title, children }) => (
  <CCard className="p-3 pt-4 shadow-sm border-0 bg-white w-100 d-flex flex-column">
    <div className="position-relative p-3 border rounded-3 border-kanri flex-grow-1 d-flex flex-column">
      <div className="position-absolute bg-white px-2 d-flex align-items-center gap-2 fw-bold font-montserrat section-legend-pos fs-xs tracking-wide text-kanri-accent">
        <Icon size={15} strokeWidth={2.5} />
        {title}
      </div>
      <div className="d-flex flex-column gap-2 font-inter small pt-2 flex-grow-1 justify-content-around">
        {children}
      </div>
    </div>
  </CCard>
)

const InfoRow = ({ icon: Icon, label, labelWidth = 130, children }) => (
  <div className="info-row">
    <div className="info-row-label" style={{ '--info-label-width': `${labelWidth}px` }}>
      <span className="icon-slot d-flex align-items-center justify-content-center">
        <Icon size={15} strokeWidth={1.5} className="text-secondary" />
      </span>
      <span className="fw-medium text-kanri-muted">{label}:</span>
    </div>
    <div className="info-row-value text-dark">{children || 'NO APLICA'}</div>
  </div>
)

const BreakableCode = ({ code }) =>
  String(code ?? '')
    .split(/([._])/)
    .map((part, index) =>
      part === '.' || part === '_' ? (
        <Fragment key={index}>
          {part}
          <wbr />
        </Fragment>
      ) : (
        part
      ),
    )

const PermissionCard = ({ title, name, description, active = false, onClick }) => (
  <div
    onClick={onClick}
    className={`h-100 p-2 border rounded-3 bg-white shadow-sm permission-card ${onClick ? 'cursor-pointer' : ''} ${active ? 'active' : ''}`}
  >
    <div className="d-flex align-items-start gap-2">
      <div className="p-1 bg-light rounded text-primary">
        <ShieldCheck size={14} />
      </div>
      <div className="lh-sm">
        <div className="fw-bold text-dark mb-1 fs-xs">{title}</div>
        <div className="text-muted mb-1 fs-xs font-monospace text-break">
          <BreakableCode code={name} />
        </div>
        <div className="text-secondary fs-2xs fst-italic">
          {description || 'Sin descripción disponible'}
        </div>
      </div>
    </div>
  </div>
)

const Show = ({ employee, role, findRole, permissions, onChangeView }) => {
  const [tab, setTab] = useState('info')

  const getInitials = (name) =>
    name
      ? name
          .split(' ')
          .map((n) => n[0])
          .join('')
          .toUpperCase()
          .slice(0, 2)
      : '??'

  const formatDate = (date) => (date ? dayjs(date).format('DD/MM/YYYY') : null)

  const seniority = () => {
    if (!employee?.start_date) return null
    const end = employee.end_date ? dayjs(employee.end_date) : dayjs()
    const months = end.diff(dayjs(employee.start_date), 'month')
    if (months < 0) return null
    const years = Math.floor(months / 12)
    const rest = months % 12
    if (years === 0) return `${rest} ${rest === 1 ? 'mes' : 'meses'}`
    return `${years} ${years === 1 ? 'año' : 'años'}${rest ? ` ${rest} ${rest === 1 ? 'mes' : 'meses'}` : ''}`
  }

  const locationPath = [
    employee?.person?.location?.name,
    employee?.person?.location?.department?.name,
    (employee?.person?.location?.department?.country ?? employee?.person?.location?.country)?.name,
  ]
    .filter(Boolean)
    .join(', ')

  const userPermissions = (permissions ?? []).filter((permission) =>
    employee?.user?.permissions?.some((userPermission) => userPermission.id === permission.id),
  )

  if (!employee) {
    return <PageSkeleton />
  }

  return (
    <div className="animate-fade-in">
      <CCard className="mb-4 p-3 p-md-4 shadow-sm border-0">
        <div className="d-flex flex-wrap align-items-center justify-content-between gap-2 mb-4">
          <div className="d-flex align-items-center">
            <IoMdArrowDropright className="text-kanri-red" size={35} />
            <span className="fw-bold fs-5 font-montserrat">Información del Empleado</span>
          </div>
          <CButton
            className="d-flex align-items-center gap-2 font-poppins btn-primary-revolve me-2"
            onClick={() => onChangeView({ name: 'list', title: 'Listar Empleados' })}
          >
            <ArrowLeftCircle size={16} /> Volver
          </CButton>
        </div>
        <div className="fade-in font-inter p-2 p-md-3 bg-kanri-gray-50 rounded-3">
          <CCard className="profile-header border-0 shadow-sm mb-4">
            <div className="profile-cover">
              <svg
                className="profile-cover-waves"
                viewBox="0 0 1280 170"
                preserveAspectRatio="none"
                aria-hidden="true"
              >
                <path d="M0 110 C260 80 520 150 820 115 C1000 95 1140 120 1280 105 L1280 170 L0 170 Z" />
                <path d="M0 135 C280 112 560 170 860 140 C1040 122 1170 145 1280 132 L1280 170 L0 170 Z" />
              </svg>
              <img src={logoB} alt="" aria-hidden="true" className="profile-cover-monogram" />
            </div>

            <div className="profile-header-body">
              <div className="profile-avatar font-montserrat overflow-hidden">
                {employee.person?.photo ? (
                  <LoadingImage
                    className="w-100 h-100 object-fit-cover"
                    src={employee.person.photo.path}
                    alt="profile"
                    fallback={getInitials(employee.person?.names)}
                  />
                ) : (
                  getInitials(employee.person?.names)
                )}
              </div>
              <div className="d-flex flex-column align-items-center align-items-md-start gap-2 text-center text-md-start">
                <div className="d-flex flex-wrap align-items-center justify-content-center justify-content-md-start gap-2">
                  <h5 className="fw-bold font-montserrat text-dark mb-0">
                    {employee.person?.names} {employee.person?.last_names}
                  </h5>
                  <CBadge color={employee.deleted_at ? 'danger' : 'success'} shape="rounded-pill">
                    {employee.deleted_at ? 'Desactivado' : 'Activo'}
                  </CBadge>
                </div>
                <div className="d-flex flex-wrap align-items-center justify-content-center justify-content-md-start gap-2">
                  <span className="d-flex align-items-center gap-1 text-primary small fw-semibold">
                    <Briefcase size={14} /> {employee.position?.name || 'NO APLICA'}
                  </span>
                  <CBadge color="light" className="text-muted fw-medium" shape="rounded-pill">
                    <MapPinHouse size={13} className="me-1" />
                    {employee.position?.area?.[0]?.name || 'NO APLICA'}
                  </CBadge>
                  {employee.user?.username && (
                    <span className="text-kanri-muted small">@{employee.user.username}</span>
                  )}
                </div>
              </div>
            </div>

            <div className="profile-tabs">
              <button
                type="button"
                className={`profile-tab font-poppins ${tab === 'info' ? 'active' : ''}`}
                onClick={() => setTab('info')}
              >
                <User size={16} /> Información general
              </button>
              <button
                type="button"
                className={`profile-tab font-poppins ${tab === 'security' ? 'active' : ''}`}
                onClick={() => setTab('security')}
              >
                <ShieldCheck size={16} /> Seguridad y accesos
              </button>
            </div>
          </CCard>

          {tab === 'info' && (
            <CRow key="info" className="g-4 animate-fade-in">
              <CCol xs={12} lg={6} className="d-flex">
                <InfoBox icon={User} title="DATOS PERSONALES">
                  <InfoRow icon={IdCard} label="Documento">
                    {employee.person?.document &&
                      `${employee.person?.document_type?.name ? `${employee.person.document_type.name} ` : ''}${employee.person.document}`}
                  </InfoRow>
                  <InfoRow icon={CalendarFold} label="Nacimiento">
                    {employee.person?.birth_date &&
                      `${formatDate(employee.person.birth_date)} (${dayjs().diff(dayjs(employee.person.birth_date), 'year')} años)`}
                  </InfoRow>
                  <InfoRow icon={VenusAndMars} label="Género">
                    {employee.person?.gender?.description}
                  </InfoRow>
                  <InfoRow icon={Droplet} label="T. Sangre">
                    {employee.person?.blood_type?.name && (
                      <CBadge color="danger" shape="pill">
                        {employee.person.blood_type.name}
                      </CBadge>
                    )}
                  </InfoRow>
                </InfoBox>
              </CCol>

              <CCol xs={12} lg={6} className="d-flex">
                <InfoBox icon={Contact} title="CONTACTO Y UBICACIÓN">
                  <InfoRow icon={Mail} label="Correo">
                    {employee.person?.email}
                  </InfoRow>
                  <InfoRow icon={Phone} label="Teléfono">
                    {employee.person?.phone &&
                      `${employee.person?.phone_country?.phone_code ? `+${employee.person.phone_country.phone_code} ` : ''}${employee.person.phone}`}
                  </InfoRow>
                  <InfoRow icon={MapPin} label="Ubicación">
                    {locationPath}
                  </InfoRow>
                  <InfoRow icon={MapPinHouse} label="Barrio">
                    {employee.person?.neighborhood}
                  </InfoRow>
                  <InfoRow icon={MapPinned} label="Dirección">
                    {employee.person?.address}
                  </InfoRow>
                </InfoBox>
              </CCol>

              <CCol xs={12} lg={6} className="d-flex">
                <InfoBox icon={HeartPulse} title="SEGURIDAD SOCIAL">
                  <InfoRow icon={Hospital} label="Riesgos (ARL)">
                    {employee.risk_manager?.name}
                  </InfoRow>
                  <InfoRow icon={Hospital} label="Salud (EPS)">
                    {employee.health_entity?.name}
                  </InfoRow>
                  <InfoRow icon={BanknoteArrowDown} label="Pensión">
                    {employee.pension_fund?.name}
                  </InfoRow>
                  <InfoRow icon={BanknoteArrowDown} label="Compensación">
                    {employee.compensation_fund?.name}
                  </InfoRow>
                </InfoBox>
              </CCol>

              <CCol xs={12} lg={6} className="d-flex">
                <InfoBox icon={Building} title="DATOS DE CONTRATACIÓN">
                  <InfoRow icon={Factory} label="Puesto" labelWidth={215}>
                    {employee.workstation?.name}
                  </InfoRow>
                  <InfoRow icon={CalendarRange} label="Fecha Inicio de Contrato" labelWidth={215}>
                    {formatDate(employee.start_date)}
                  </InfoRow>
                  <InfoRow icon={CalendarRange} label="Fecha Fin de Contrato" labelWidth={215}>
                    {formatDate(employee.end_date)}
                  </InfoRow>
                  <InfoRow icon={Hourglass} label="Antigüedad" labelWidth={215}>
                    {seniority()}
                  </InfoRow>
                </InfoBox>
              </CCol>
            </CRow>
          )}

          {tab === 'security' && (
            <CCard
              key="security"
              className="shadow-sm border-0 bg-white p-3 p-md-4 animate-fade-in"
            >
              {employee.user?.roles?.length > 0 ? (
                <CRow className="g-4">
                  <CCol xs={12} lg={5} className="border-lg-end">
                    <div className="small text-muted mb-3 fw-medium d-flex align-items-center gap-1">
                      <Fingerprint size={14} /> Roles asignados
                      <CBadge color="light" className="text-muted ms-1" shape="rounded-pill">
                        {employee.user.roles.length}
                      </CBadge>
                    </div>
                    <div className="profile-scroll">
                      <CRow className="g-2">
                        {employee.user.roles.map((userRole, index) => (
                          <CCol
                            key={userRole.id}
                            xs={12}
                            sm={6}
                            className="permission-card-wrapper"
                            style={{ animationDelay: `${Math.min(index, 10) * 40}ms` }}
                          >
                            <PermissionCard
                              title={userRole.title}
                              name={userRole.name}
                              description={userRole.description}
                              active={role?.id === userRole.id}
                              onClick={() => findRole(userRole.id)}
                            />
                          </CCol>
                        ))}
                      </CRow>
                    </div>
                  </CCol>

                  <CCol xs={12} lg={7}>
                    <div className="small text-muted mb-3 fw-medium d-flex align-items-center gap-1">
                      <Lock size={14} /> Permisos de {role?.title ?? '…'}
                      {Array.isArray(permissions) && (
                        <CBadge color="light" className="text-muted ms-1" shape="rounded-pill">
                          {userPermissions.length}
                        </CBadge>
                      )}
                    </div>
                    <div className="profile-scroll">
                      {!Array.isArray(permissions) ? (
                        <div className="py-4">
                          <DataLoader text="Cargando permisos" />
                        </div>
                      ) : userPermissions.length > 0 ? (
                        <CRow className="g-2">
                          {userPermissions.map((permission, index) => (
                            <CCol
                              key={permission.id}
                              xs={12}
                              md={6}
                              className="permission-card-wrapper"
                              style={{ animationDelay: `${Math.min(index, 10) * 40}ms` }}
                            >
                              <PermissionCard
                                title={permission.title || permission.name}
                                name={permission.name}
                                description={permission.description}
                              />
                            </CCol>
                          ))}
                        </CRow>
                      ) : (
                        <p className="text-muted small m-0">
                          El usuario no tiene permisos de este rol.
                        </p>
                      )}
                    </div>
                  </CCol>
                </CRow>
              ) : (
                <div className="p-3 rounded-3 shadow-sm font-inter alert-note fs-xs">
                  <div className="d-flex align-items-center gap-2 mb-1 fw-bold text-kanri-warning-dark">
                    <Info size={16} />
                    <span>{employee.user ? 'Sin roles registrados' : 'Sin usuario'}</span>
                  </div>
                  <p className="m-0 text-kanri-warning-dark opacity-75">
                    {employee.user
                      ? 'No hay roles ni permisos asociados al usuario.'
                      : 'Este empleado no tiene usuario en el sistema.'}
                  </p>
                </div>
              )}
            </CCard>
          )}
        </div>
      </CCard>
    </div>
  )
}

export default Show
