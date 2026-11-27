import { CRow, CCol, CCard, CButton, CBadge, CSpinner } from '@coreui/react'
import {
  KeyRound,
  Copy,
  Trash2,
  Eye,
  EyeOff,
  RefreshCw,
  Pencil,
  User,
  IdCard,
  Mail,
  AtSign,
  Briefcase,
  Droplets,
  Building,
  Hospital,
  HeartPulse,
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
} from 'lucide-react'
import { useSelector } from 'react-redux'
import dayjs from 'dayjs'
import { useEffect, useRef, useState } from 'react'
import RoleService from '../../services/roles.service'
import AssistantService from '../../services/assistant.service'
import { Toast } from '@/components/Toast'
import { confirmAction } from '@/components/ConfirmDialog'
import CellError from '@/components/CellError'
import logoB from '../../assets/brand/logo-b.png'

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

const InfoCard = ({ children }) => (
  <CCard className="p-3 pt-4 shadow-sm border-0 bg-white w-100 d-flex flex-column">
    {children}
  </CCard>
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
        <div className="text-muted mb-1 fs-xs font-monospace text-break">{name}</div>
        <div className="text-secondary fs-2xs fst-italic">
          {description || 'Sin descripción disponible'}
        </div>
      </div>
    </div>
  </div>
)

const AssistantKey = ({ assistantKey, errors, saving, onGenerate, onRevoke }) => {
  const [open, setOpen] = useState(false)
  const [visibleKey, setVisibleKey] = useState(null)
  const menuRef = useRef(null)
  const visible = !!assistantKey && visibleKey === assistantKey.key

  useEffect(() => {
    if (!open) return
    const handleClickOutside = (event) => {
      if (menuRef.current && !menuRef.current.contains(event.target)) setOpen(false)
    }
    document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [open])

  const copyKey = () =>
    navigator.clipboard
      ?.writeText(assistantKey.key)
      .then(() => Toast.fire({ icon: 'success', title: 'Llave de IA copiada' }))
      .catch(() => Toast.fire({ icon: 'error', title: 'No se pudo copiar la llave de IA' }))

  return (
    <div className="position-relative" ref={menuRef}>
      <CButton
        className="profile-key-button d-flex align-items-center justify-content-center gap-2 font-poppins px-3 w-100"
        onClick={() => setOpen((prev) => !prev)}
      >
        <KeyRound size={17} /> Llave de IA
      </CButton>

      {open && (
        <div className="profile-key-menu font-inter">
          <div className="d-flex align-items-center justify-content-between gap-2">
            <span className="profile-key-title font-montserrat">LLAVE DE IA</span>
            <CBadge color={assistantKey ? 'success' : 'light'} shape="rounded-pill">
              <span className={assistantKey ? '' : 'text-kanri-muted'}>
                {assistantKey ? 'Activa' : 'Sin generar'}
              </span>
            </CBadge>
          </div>

          {assistantKey ? (
            <>
              <div className={`profile-key-field ${errors.length ? 'border-danger' : ''}`}>
                <span
                  className={`flex-grow-1 font-monospace ${visible ? 'text-break' : 'profile-key-dots'}`}
                >
                  {visible ? assistantKey.key : '•'.repeat(18)}
                </span>
                <button
                  type="button"
                  className="profile-key-action border-0 bg-transparent"
                  aria-label={visible ? 'Ocultar llave de IA' : 'Mostrar llave de IA'}
                  title={visible ? 'Ocultar' : 'Mostrar'}
                  onClick={() => setVisibleKey(visible ? null : assistantKey.key)}
                >
                  {visible ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
              <div className="d-flex align-items-center gap-2">
                <button
                  type="button"
                  className="profile-key-action"
                  aria-label="Copiar llave de IA"
                  title="Copiar"
                  onClick={copyKey}
                >
                  <Copy size={16} />
                </button>
                <button
                  type="button"
                  className="profile-key-action"
                  aria-label="Generar otra llave de IA"
                  title="Generar otra"
                  onClick={onGenerate}
                  disabled={saving}
                >
                  {saving ? <CSpinner size="sm" /> : <RefreshCw size={16} />}
                </button>
                <button
                  type="button"
                  className="profile-key-action danger"
                  aria-label="Revocar llave de IA"
                  title="Revocar"
                  onClick={onRevoke}
                  disabled={saving}
                >
                  <Trash2 size={16} />
                </button>
                <CellError messages={errors} />
                <span className="ms-auto text-end text-kanri-muted fs-xs lh-sm">
                  Vence el {dayjs(assistantKey.expires_at).format('DD/MM/YYYY HH:mm')}
                  <br />o a los 30 min sin uso
                </span>
              </div>
            </>
          ) : (
            <>
              <div className="text-kanri-muted small">
                Genera una llave de IA y pégala en el chat del asistente de IA. Vence a los 30
                minutos sin uso o a las 4 horas como máximo, y deja de servir al cerrar sesión.
              </div>
              <div className="d-flex align-items-center justify-content-center gap-2">
                <CButton
                  className={`d-flex align-items-center gap-2 font-poppins btn-primary-add ${errors.length ? 'border-danger' : ''}`}
                  onClick={onGenerate}
                  disabled={saving}
                >
                  {saving ? <CSpinner size="sm" /> : <KeyRound size={16} />} Generar llave de IA
                </CButton>
                <CellError messages={errors} />
              </div>
            </>
          )}
        </div>
      )}
    </div>
  )
}

const Profile = () => {
  const user = useSelector((state) => state.user)
  const saving = useSelector((state) => state.saving)
  const [tab, setTab] = useState('info')
  const [assistantKey, setAssistantKey] = useState(null)
  const [assistantErrors, setAssistantErrors] = useState([])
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

  const generateAssistantKey = async () => {
    setAssistantErrors([])
    try {
      const response = await AssistantService.storeKey()
      setAssistantKey(response.data)
      Toast.fire({ icon: 'success', title: response.message })
    } catch (error) {
      setAssistantErrors([error.data?.error?.message ?? error.error?.message ?? error.message])
    }
  }

  const revokeAssistantKey = async () => {
    const confirmed = await confirmAction({
      variant: 'danger',
      title: 'Revocar llave de IA',
      html: 'Estás a punto de revocar tu <strong>llave de IA</strong>. El asistente dejará de poder consultar con ella.',
      confirmText: 'Sí, revocar',
    })
    if (!confirmed) return
    setAssistantErrors([])
    try {
      const response = await AssistantService.deleteKey()
      setAssistantKey(null)
      Toast.fire({ icon: 'success', title: response.message })
    } catch (error) {
      setAssistantErrors([error.data?.error?.message ?? error.error?.message ?? error.message])
    }
  }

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
  const rolePermissions = permissions.filter((p) => user?.permissions?.some((up) => up.id === p.id))

  return (
    <div className="fade-in font-inter p-2 p-md-3 bg-kanri-gray-50">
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
          <div className="profile-avatar font-montserrat">{getInitials(person.names)}</div>
          <div className="d-flex flex-column align-items-center align-items-md-start gap-2 text-center text-md-start">
            <div className="d-flex flex-wrap align-items-baseline justify-content-center justify-content-md-start gap-2">
              <h5 className="fw-bold font-montserrat text-dark mb-0">
                {person.names} {person.last_names}
              </h5>
              <span className="text-kanri-muted small">@{user.username}</span>
            </div>
            <div className="d-flex flex-wrap align-items-center justify-content-center justify-content-md-start gap-2">
              <span className="d-flex align-items-center gap-1 text-primary small fw-semibold">
                <Briefcase size={14} /> {employee.position?.name || 'NO APLICA'}
              </span>
              <CBadge color="light" className="text-muted fw-medium" shape="rounded-pill">
                <MapPinHouse size={13} className="me-1" />
                {employee.position?.area?.[0]?.name || 'NO APLICA'}
              </CBadge>
            </div>
          </div>
          <div className="profile-header-actions">
            {user?.permissions?.some((p) => p.name === 'assistant.connect') && (
              <AssistantKey
                assistantKey={assistantKey}
                errors={assistantErrors}
                saving={saving}
                onGenerate={generateAssistantKey}
                onRevoke={revokeAssistantKey}
              />
            )}
            <CButton className="d-flex align-items-center justify-content-center gap-2 font-poppins btn-primary-add px-4">
              <Pencil size={16} /> Actualizar perfil
            </CButton>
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
          <CCol xs={12} xl={6} className="d-flex">
            <InfoCard>
              <InfoBox icon={User} title="DATOS PERSONALES" fill>
                <CRow className="g-2">
                  <CCol xs={12} md={6} className="d-flex flex-column gap-2">
                    <InfoRow icon={IdCard} label="Documento" labelWidth={115}>
                      {person.document}
                    </InfoRow>
                    <InfoRow icon={Phone} label="Teléfono" labelWidth={115}>
                      {person.phone
                        ? `${person.phone_country ? `+${person.phone_country.phone_code} ` : ''}${person.phone}`
                        : '-'}
                    </InfoRow>
                    <InfoRow icon={AtSign} label="Usuario" labelWidth={115}>
                      @{user.username}
                    </InfoRow>
                    <InfoRow icon={Mail} label="Correo" labelWidth={115}>
                      {person.email}
                    </InfoRow>
                  </CCol>
                  <CCol xs={12} md={6} className="d-flex flex-column gap-2">
                    <InfoRow icon={MapPinned} label="Dirección" labelWidth={115}>
                      {person.address}
                    </InfoRow>
                    <InfoRow icon={VenusAndMars} label="Género" labelWidth={115}>
                      {person.gender?.name === 'F'
                        ? 'Femenino'
                        : person.gender?.name === 'M'
                          ? 'Masculino'
                          : person.gender?.name || 'NO APLICA'}
                    </InfoRow>
                    <InfoRow icon={CalendarFold} label="Nacimiento" labelWidth={115}>
                      {person.birth_date}
                    </InfoRow>
                    <InfoRow icon={Droplets} label="T. Sangre" labelWidth={115}>
                      <CBadge color="danger" shape="pill">
                        {person.blood_type?.name || 'NO APLICA'}
                      </CBadge>
                    </InfoRow>
                  </CCol>
                </CRow>
              </InfoBox>
            </InfoCard>
          </CCol>

          <CCol xs={12} md={6} xl={3} className="d-flex">
            <InfoCard>
              <InfoBox icon={HeartPulse} title="SALUD" fill>
                <InfoRow icon={Hospital} label="Riesgos (ARL)" labelWidth={130}>
                  {employee.risk_manager?.name || 'NO APLICA'}
                </InfoRow>
                <InfoRow icon={Hospital} label="Salud (EPS)" labelWidth={130}>
                  {employee.health_entity?.name || 'NO APLICA'}
                </InfoRow>
                <InfoRow icon={BanknoteArrowDown} label="Pensión" labelWidth={130}>
                  {employee.pension_fund?.name || 'NO APLICA'}
                </InfoRow>
                <InfoRow icon={BanknoteArrowDown} label="Compensación" labelWidth={130}>
                  {employee.compensation_fund?.name || 'NO APLICA'}
                </InfoRow>
              </InfoBox>
            </InfoCard>
          </CCol>

          <CCol xs={12} md={6} xl={3} className="d-flex">
            <InfoCard>
              <InfoBox icon={Building} title="DATOS DE CONTRATACIÓN" fill>
                <InfoRow icon={Briefcase} label="Cargo" labelWidth={125}>
                  {employee.position?.name || 'NO APLICA'}
                </InfoRow>
                <InfoRow icon={MapPinHouse} label="Área" labelWidth={125}>
                  {employee.position?.area?.[0]?.name || 'NO APLICA'}
                </InfoRow>
                <InfoRow icon={CalendarRange} label="Fecha inicio" labelWidth={125}>
                  {employee.start_date ? dayjs(employee.start_date).format('DD/MM/YYYY') : '-'}
                </InfoRow>
                <InfoRow icon={CalendarRange} label="Fecha fin" labelWidth={125}>
                  {employee.end_date ? dayjs(employee.end_date).format('DD/MM/YYYY') : 'NO APLICA'}
                </InfoRow>
              </InfoBox>
            </InfoCard>
          </CCol>
        </CRow>
      )}

      {tab === 'security' && (
        <CCard key="security" className="shadow-sm border-0 bg-white p-3 p-md-4 animate-fade-in">
          <CRow className="g-4">
            <CCol xs={12} lg={5} className="border-lg-end">
              <div className="small text-muted mb-3 fw-medium d-flex align-items-center gap-1">
                <Fingerprint size={14} /> Roles asignados
                <CBadge color="light" className="text-muted ms-1" shape="rounded-pill">
                  {user.roles.length}
                </CBadge>
              </div>
              <div className="profile-scroll">
                <CRow className="g-2">
                  {user.roles.map((r, index) => (
                    <CCol
                      key={r.id}
                      xs={12}
                      sm={6}
                      className="permission-card-wrapper"
                      style={{ animationDelay: `${Math.min(index, 10) * 40}ms` }}
                    >
                      <PermissionCard
                        title={r?.title}
                        name={r?.name}
                        description={r?.description}
                        active={role?.id === r.id}
                        onClick={() => setRole(r)}
                      />
                    </CCol>
                  ))}
                </CRow>
              </div>
            </CCol>

            <CCol xs={12} lg={7}>
              <div className="small text-muted mb-3 fw-medium d-flex align-items-center gap-1">
                <Lock size={14} /> Permisos de {role?.title}
                {!loadingPermissions && (
                  <CBadge color="light" className="text-muted ms-1" shape="rounded-pill">
                    {rolePermissions.length}
                  </CBadge>
                )}
              </div>
              <div className="profile-scroll">
                {!loadingPermissions ? (
                  <CRow className="g-2">
                    {rolePermissions.map((p, index) => (
                      <CCol
                        key={p.id}
                        xs={12}
                        md={6}
                        className="permission-card-wrapper"
                        style={{ animationDelay: `${Math.min(index, 10) * 40}ms` }}
                      >
                        <PermissionCard
                          title={p.title || p.name}
                          name={p.name}
                          description={p.description}
                        />
                      </CCol>
                    ))}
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
      )}
    </div>
  )
}

export default Profile
