import { CRow, CCol, CCard, CCardBody, CButton, CBadge } from '@coreui/react'
import {
  User,
  IdCard,
  Mail,
  AtSign,
  Briefcase,
  Droplets,
  Building,
  ArrowRightCircle,
  Hospital,
  BanknoteArrowDown,
  CalendarRange,
  MapPinHouse,
  MapPinned,
  CalendarFold,
  VenusAndMars,
  Phone,
  ShieldCheck,
  Lock,
  Fingerprint,
  Settings,
  Factory,
} from 'lucide-react'
import { useSelector } from 'react-redux'
import dayjs from 'dayjs'
import { useEffect, useState } from 'react'
import RoleService from '../../services/roles.service'

const InfoBox = ({ icon: Icon, title, className = '', fill = false, children }) => (
  <div
    className={`position-relative p-3 border rounded-3 border-kanri ${fill ? 'flex-grow-1 d-flex flex-column' : ''} ${className}`}
  >
    <div className="position-absolute bg-white px-2 d-flex align-items-center gap-2 fw-bold font-montserrat section-legend-pos fs-xs tracking-wide text-kanri-accent">
      <Icon size={15} strokeWidth={2.5} />
      {title}
    </div>
    <div
      className={`d-flex flex-column gap-2 font-inter small pt-2 ${fill ? 'flex-grow-1 justify-content-around' : ''}`}
    >
      {children}
    </div>
  </div>
)

const InfoRow = ({ icon: Icon, label, labelWidth = 150, children }) => (
  <div className="info-row">
    <div className="info-row-label" style={{ '--info-label-width': `${labelWidth}px` }}>
      <span className="icon-slot d-flex align-items-center justify-content-center">
        <Icon size={15} strokeWidth={1.5} className="text-secondary" />
      </span>
      <span className="fw-medium text-kanri-muted">{label}:</span>
    </div>
    <div className="info-row-value text-dark">{children}</div>
  </div>
)

const Profile = () => {
  const user = useSelector((state) => state.user)
  const [role, setRole] = useState()
  const [permissions, setPermissions] = useState([])
  const [loadingPermissions, setLoadingPermissions] = useState(false)

  useEffect(() => {
    if (user?.roles?.length > 0 && !role) {
      setRole(user.roles[0])
    }
  }, [user])

  useEffect(() => {
    if (!role) return
    const getPermissions = async () => {
      setLoadingPermissions(true)
      try {
        const infoRole = await RoleService.find(role.id)
        setPermissions(infoRole.data.role.permissions)
      } catch (err) {
        console.log(err)
      } finally {
        setLoadingPermissions(false)
      }
    }
    getPermissions()
  }, [role])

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

  const person = user.employee.person
  const employee = user.employee

  return (
    <div className="fade-in font-inter p-2 p-md-3 bg-kanri-gray-50">
      <CRow>
        <CCol xs={12} className="mb-4">
          <CCard className="p-3 p-md-4 shadow-sm border-0 bg-white">
            <div className="d-flex flex-column flex-md-row align-items-center gap-3 gap-md-4 text-center text-md-start">
              <div
                className="rounded-circle d-flex align-items-center justify-content-center flex-shrink-0"
                style={{
                  width: '110px',
                  height: '110px',
                  background: 'linear-gradient(135deg, #e0f2fe 0%, #38bdf8 100%)',
                  border: '4px solid white',
                  boxShadow: '0 4px 12px rgba(0,0,0,0.1)',
                }}
              >
                <span
                  className="fw-bold text-white font-montserrat"
                  style={{ fontSize: '2.75rem' }}
                >
                  {getInitials(person.names)}
                </span>
              </div>
              <div className="d-flex flex-column align-items-center align-items-md-start gap-2">
                <h5 className="fw-bold font-montserrat text-dark mb-0">
                  {person.names} {person.last_names}
                </h5>
                <div className="text-primary font-inter small fw-medium">
                  <Briefcase size={14} className="me-1" /> {employee.position?.name || 'No aplica'}
                </div>
                <CBadge color="light" className="text-muted font-inter fw-medium" shape="pill">
                  <MapPinHouse size={14} className="me-1" />
                  {employee.position?.area?.[0]?.name || 'No aplica'}
                </CBadge>
              </div>
              <CButton className="d-flex align-items-center gap-2 font-poppins btn-primary-add px-4 ms-md-auto">
                Actualizar Perfil <ArrowRightCircle size={18} />
              </CButton>
            </div>
          </CCard>
        </CCol>

        <CCol xs={12} lg={6} className="mb-4 d-flex">
          <CCard className="p-3 p-md-4 shadow-sm border-0 bg-white w-100">
            <CCardBody className="px-0 px-sm-2 d-flex flex-column">
              <InfoBox icon={User} title="DATOS PERSONALES" className="mt-2" fill>
                <InfoRow icon={IdCard} label="Documento" labelWidth={120}>
                  {person.document}
                </InfoRow>
                <InfoRow icon={Phone} label="Teléfono" labelWidth={120}>
                  {person.phone
                    ? `${person.phone_country ? `+${person.phone_country.phone_code} ` : ''}${person.phone}`
                    : '-'}
                </InfoRow>
                <InfoRow icon={AtSign} label="Usuario" labelWidth={120}>
                  @{user.username}
                </InfoRow>
                <InfoRow icon={Mail} label="Correo" labelWidth={120}>
                  {person.email}
                </InfoRow>
                <InfoRow icon={MapPinned} label="Dirección" labelWidth={120}>
                  {person.address}
                </InfoRow>
                <InfoRow icon={VenusAndMars} label="Género" labelWidth={120}>
                  {person.gender?.name === 'F'
                    ? 'Femenino'
                    : person.gender?.name === 'M'
                      ? 'Masculino'
                      : person.gender?.name || 'No aplica'}
                </InfoRow>
                <InfoRow icon={CalendarFold} label="Nacimiento" labelWidth={120}>
                  {person.birth_date}
                </InfoRow>
                <InfoRow icon={Droplets} label="T. Sangre" labelWidth={120}>
                  <CBadge color="danger" shape="pill">
                    {person.blood_type?.name || 'No aplica'}
                  </CBadge>
                </InfoRow>
              </InfoBox>
            </CCardBody>
          </CCard>
        </CCol>

        <CCol xs={12} lg={6} className="mb-4 d-flex">
          <CCard className="p-3 p-md-4 shadow-sm border-0 bg-white w-100">
            <CCardBody className="px-0 px-sm-2 d-flex flex-column gap-4">
              <InfoBox icon={Hospital} title="SALUD" className="mt-2">
                <InfoRow icon={Hospital} label="Administradora de Riesgos" labelWidth={215}>
                  {employee.risk_manager?.name || 'No aplica'}
                </InfoRow>
                <InfoRow icon={Hospital} label="Entidad de Salud" labelWidth={215}>
                  {employee.health_entity?.name || 'No aplica'}
                </InfoRow>
                <InfoRow icon={BanknoteArrowDown} label="Fondo de Pensión" labelWidth={215}>
                  {employee.pension_fund?.name || 'No aplica'}
                </InfoRow>
                <InfoRow icon={BanknoteArrowDown} label="Caja de Compensación" labelWidth={215}>
                  {employee.compensation_fund?.name || 'No aplica'}
                </InfoRow>
              </InfoBox>

              <InfoBox icon={Building} title="DATOS DE CONTRATACIÓN" className="mt-2" fill>
                <InfoRow icon={Briefcase} label="Cargo Actual" labelWidth={215}>
                  {employee.position?.name || 'No aplica'}
                </InfoRow>
                <InfoRow icon={MapPinHouse} label="Área" labelWidth={215}>
                  {employee.position?.area?.[0]?.name || 'No aplica'}
                </InfoRow>
                <InfoRow icon={Factory} label="Centro de Operación" labelWidth={215}>
                  {employee.operation_center || 'No aplica'}
                </InfoRow>
                <InfoRow icon={CalendarRange} label="Fecha Inicio" labelWidth={215}>
                  {employee.start_date ? dayjs(employee.start_date).format('DD/MM/YYYY') : '-'}
                </InfoRow>
                <InfoRow icon={CalendarRange} label="Fecha Fin" labelWidth={215}>
                  {employee.end_date ? dayjs(employee.end_date).format('DD/MM/YYYY') : 'No aplica'}
                </InfoRow>
              </InfoBox>
            </CCardBody>
          </CCard>
        </CCol>

        <CCol xs={12} className="mb-2">
          <CCard className="shadow-sm border-0 bg-white p-3 p-md-4">
            <div className="d-flex align-items-center gap-2 mb-4 fw-bold font-montserrat text-kanri-accent">
              <ShieldCheck size={20} />
              <span>Seguridad y Accesos</span>
            </div>
            <CRow>
              <CCol xs={12} md={6} className="border-md-end mb-4 mb-md-0">
                <div className="small text-muted mb-3 fw-medium d-flex align-items-center gap-1">
                  <Fingerprint size={14} /> Roles Asignados
                </div>
                <div className="d-flex flex-column gap-2">
                  <CRow className="g-3">
                    {user.roles.map((r, index) => (
                      <CCol
                        key={r.id}
                        xs={12}
                        sm={6}
                        xxl={4}
                        className="permission-card-wrapper"
                        style={{ animationDelay: `${index * 50}ms` }}
                      >
                        <div
                          key={r.id}
                          onClick={() => setRole(r)}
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

              <CCol xs={12} md={6} className="ps-md-4">
                <div className="small text-muted mb-3 fw-medium d-flex align-items-center gap-1">
                  <Lock size={14} /> Detalle de Permisos para {role?.title}
                </div>

                <div className="permissions-container">
                  {!loadingPermissions ? (
                    <CRow className="g-3">
                      {permissions.map((p, index) =>
                        user?.permissions?.some((up) => up.id === p.id) ? (
                          <CCol
                            key={p.id}
                            xs={12}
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
          </CCard>
        </CCol>
      </CRow>
    </div>
  )
}

export default Profile
