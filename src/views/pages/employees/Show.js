import { CRow, CCol, CCard, CCardBody, CButton, CBadge } from '@coreui/react'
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
  BanknoteArrowDown,
  CalendarRange,
  Info,
  Droplet,
  Contact,
  Factory,
  Hourglass,
  AtSign,
  Landmark,
  Check,
} from 'lucide-react'
import dayjs from 'dayjs'
import { IoMdArrowDropright } from 'react-icons/io'
import LoadingImage from '@/components/LoadingImage'
import PageSkeleton from '@/components/PageSkeleton'
import DataLoader from '@/components/DataLoader'
import AppTooltip from '@/components/AppTooltip'

const Section = ({ icon: Icon, title, children }) => (
  <div className="position-relative p-3 pt-4 border rounded-3 mb-4 mt-3 border-kanri bg-white">
    <div className="position-absolute bg-white px-2 d-flex align-items-center gap-2 fw-bold font-montserrat section-legend-pos fs-xs tracking-wide text-kanri-accent">
      <Icon size={15} strokeWidth={2.5} />
      {title}
    </div>
    <CRow className="gx-4 font-inter small">{children}</CRow>
  </div>
)

const DetailItem = ({ icon: Icon, label, children, full = false }) => (
  <CCol xs={12} xl={full ? 12 : 6}>
    <div className="d-flex flex-column flex-sm-row align-items-sm-center gap-1 gap-sm-2 py-2 employee-detail-row h-100">
      <div className="d-flex align-items-center gap-2 text-muted employee-detail-label flex-shrink-0">
        <div className="d-flex align-items-center justify-content-center icon-slot">
          <Icon size={15} strokeWidth={1.5} className="text-secondary" />
        </div>
        <span className="fw-medium text-kanri-muted">{label}</span>
      </div>
      <div className="text-dark text-break">{children || 'NO APLICA'}</div>
    </div>
  </CCol>
)

const SummaryItem = ({ icon: Icon, label, children }) => (
  <div className="d-flex align-items-center justify-content-between gap-3 py-2 employee-detail-row">
    <span className="d-flex align-items-center gap-2 text-kanri-muted fw-medium small">
      <Icon size={15} strokeWidth={1.5} className="text-secondary" />
      {label}
    </span>
    <span className="text-dark fw-semibold small text-end text-break">
      {children || 'NO APLICA'}
    </span>
  </div>
)

const Show = ({ employee, role, findRole, permissions, onChangeView }) => {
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
          <CRow>
            <CCol lg={4} className="mb-4 d-flex">
              <CCard className="p-3 shadow-sm border-0 bg-white w-100">
                <CCardBody>
                  <div className="d-flex flex-column align-items-center text-center mb-4">
                    <div className="rounded-circle d-flex align-items-center justify-content-center shadow-sm avatar-xl overflow-hidden mb-3">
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
                    <h4 className="fw-extrabold font-montserrat text-dark mb-2">
                      {employee.person?.names} <br />
                      {employee.person?.last_names}
                    </h4>
                    <CBadge
                      color={employee.deleted_at ? 'danger' : 'success'}
                      shape="pill"
                      className="font-inter px-3 py-2"
                    >
                      {employee.deleted_at ? 'Desactivado' : 'Activo'}
                    </CBadge>
                  </div>
                  <SummaryItem icon={MapPinHouse} label="Área">
                    {employee.position?.area?.[0]?.name}
                  </SummaryItem>
                  <SummaryItem icon={Briefcase} label="Cargo">
                    {employee.position?.name}
                  </SummaryItem>
                  <SummaryItem icon={Factory} label="Puesto de trabajo">
                    {employee.workstation?.name}
                  </SummaryItem>
                  <SummaryItem icon={AtSign} label="Usuario">
                    {employee.user?.username}
                  </SummaryItem>
                  <SummaryItem icon={Hourglass} label="Antigüedad">
                    {seniority()}
                  </SummaryItem>
                </CCardBody>
              </CCard>
            </CCol>

            <CCol lg={8} className="mb-2">
              <Section icon={User} title="DATOS PERSONALES">
                <DetailItem icon={IdCard} label="Documento:">
                  {employee.person?.document &&
                    `${employee.person?.document_type?.name ? `${employee.person.document_type.name} ` : ''}${employee.person.document}`}
                </DetailItem>
                <DetailItem icon={CalendarFold} label="Nacimiento:">
                  {employee.person?.birth_date &&
                    `${formatDate(employee.person.birth_date)} (${dayjs().diff(dayjs(employee.person.birth_date), 'year')} años)`}
                </DetailItem>
                <DetailItem icon={VenusAndMars} label="Género:">
                  {employee.person?.gender?.description}
                </DetailItem>
                <DetailItem icon={Droplet} label="Tipo de sangre:">
                  {employee.person?.blood_type?.name && (
                    <CBadge color="danger" shape="pill">
                      {employee.person.blood_type.name}
                    </CBadge>
                  )}
                </DetailItem>
              </Section>

              <Section icon={Contact} title="CONTACTO Y UBICACIÓN">
                <DetailItem icon={Mail} label="Correo:">
                  {employee.person?.email}
                </DetailItem>
                <DetailItem icon={Phone} label="Teléfono:">
                  {employee.person?.phone &&
                    `${employee.person?.phone_country?.phone_code ? `+${employee.person.phone_country.phone_code} ` : ''}${employee.person.phone}`}
                </DetailItem>
                <DetailItem icon={MapPin} label="Ubicación:" full>
                  {locationPath}
                </DetailItem>
                <DetailItem icon={MapPinHouse} label="Barrio:">
                  {employee.person?.neighborhood}
                </DetailItem>
                <DetailItem icon={MapPinned} label="Dirección:">
                  {employee.person?.address}
                </DetailItem>
              </Section>

              <Section icon={Building} title="DATOS DE CONTRATACIÓN">
                <DetailItem icon={CalendarRange} label="Fecha inicio:">
                  {formatDate(employee.start_date)}
                </DetailItem>
                <DetailItem icon={CalendarRange} label="Fecha fin:">
                  {formatDate(employee.end_date)}
                </DetailItem>
                <DetailItem icon={Landmark} label="Centro de operación:" full>
                  {employee.operation_center}
                </DetailItem>
                <DetailItem icon={Hospital} label="ARL:">
                  {employee.risk_manager?.name}
                </DetailItem>
                <DetailItem icon={Hospital} label="EPS:">
                  {employee.health_entity?.name}
                </DetailItem>
                <DetailItem icon={BanknoteArrowDown} label="Fondo de pensión:">
                  {employee.pension_fund?.name}
                </DetailItem>
                <DetailItem icon={BanknoteArrowDown} label="Caja de compensación:">
                  {employee.compensation_fund?.name}
                </DetailItem>
              </Section>
            </CCol>

            <CCol xs={12} className="mb-2">
              <CCard className="shadow-sm border-0 bg-white p-3 p-md-4">
                <div className="d-flex align-items-center gap-2 mb-3 fw-bold font-montserrat text-kanri-accent">
                  <ShieldCheck size={20} />
                  <span>Seguridad y Accesos</span>
                </div>
                {employee.user?.roles?.length > 0 ? (
                  <>
                    <div className="small text-muted mb-2 fw-medium d-flex align-items-center gap-1">
                      <Fingerprint size={14} /> Roles asignados
                    </div>
                    <div className="d-flex flex-wrap gap-2 mb-4">
                      {employee.user.roles.map((userRole) => (
                        <AppTooltip
                          key={userRole.id}
                          content={userRole.description || 'Sin descripción disponible'}
                          placement="top"
                        >
                          <CButton
                            size="sm"
                            className={`font-poppins rounded-pill px-3 ${role?.id === userRole.id ? 'btn-primary-dark' : 'btn-light border'}`}
                            onClick={() => findRole(userRole.id)}
                          >
                            {userRole.title}
                          </CButton>
                        </AppTooltip>
                      ))}
                    </div>
                    <div className="small text-muted mb-3 fw-medium d-flex align-items-center gap-1">
                      <Lock size={14} /> Permisos de {role?.title ?? '…'}
                      {Array.isArray(permissions) && (
                        <CBadge color="light" className="text-dark border ms-1" shape="pill">
                          {userPermissions.length}
                        </CBadge>
                      )}
                    </div>
                    {!Array.isArray(permissions) ? (
                      <div className="py-4">
                        <DataLoader text="Cargando permisos" />
                      </div>
                    ) : userPermissions.length > 0 ? (
                      <CRow className="g-2">
                        {userPermissions.map((permission) => (
                          <CCol key={permission.id} xs={12} md={6} xl={4}>
                            <AppTooltip
                              content={`${permission.name} · ${permission.description || 'Sin descripción disponible'}`}
                              placement="top"
                            >
                              <div className="d-flex align-items-center gap-2 px-3 py-2 border rounded-3 bg-white h-100 small">
                                <Check size={14} className="text-success flex-shrink-0" />
                                <span className="text-dark">
                                  {permission.title || permission.name}
                                </span>
                              </div>
                            </AppTooltip>
                          </CCol>
                        ))}
                      </CRow>
                    ) : (
                      <p className="text-muted small m-0">
                        El usuario no tiene permisos de este rol.
                      </p>
                    )}
                  </>
                ) : (
                  <div className="p-3 rounded-3 shadow-sm font-inter alert-note fs-xs">
                    <div className="d-flex align-items-center gap-2 mb-1 fw-bold text-kanri-warning-dark">
                      <Info size={16} />
                      <span>Sin roles registrados</span>
                    </div>
                    <p className="m-0 text-kanri-warning-dark opacity-75">
                      No hay roles ni permisos asociados al usuario.
                    </p>
                  </div>
                )}
              </CCard>
            </CCol>
          </CRow>
        </div>
      </CCard>
    </div>
  )
}

export default Show
