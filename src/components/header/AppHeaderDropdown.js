import {
  CAvatar,
  CDropdown,
  CDropdownDivider,
  CDropdownHeader,
  CDropdownItem,
  CDropdownMenu,
  CDropdownToggle,
} from '@coreui/react'
import { cilLockLocked, cilSettings, cilUser, cilVideo } from '@coreui/icons'
import CIcon from '@coreui/icons-react'
import { FaRegUser } from 'react-icons/fa'
import { Link } from 'react-router-dom'
import { useSelector } from 'react-redux'
import AuthService from '../../services/auth.service'
import { Toast } from '@/components/Toast'
import { useDispatch } from 'react-redux'

const AppHeaderDropdown = () => {
  const user = useSelector((state) => state.user)
  const dispatch = useDispatch()

  const handleLogout = async () => {
    await AuthService.logout().catch(() => null)
    window.location.assign('/')
  }

  const handleReload = async () => {
    try {
      const userReload = await AuthService.user()
      dispatch({
        type: 'set',
        user: userReload.data.user,
        navegation: userReload.data.navegation,
      })
      Toast.fire({
        icon: 'success',
        title: 'Permisos Actualizados',
      })
    } catch (error) {
      throw error
    }
  }

  return (
    <CDropdown variant="nav-item" className="font-poppins">
      <CDropdownToggle
        placement="bottom-end"
        className="py-0 pe-0"
        caret={false}
        aria-label="Menú de la cuenta"
        title="Menú de la cuenta"
      >
        <div className="d-flex align-items-center">
          <div className="d-none d-md-flex flex-column text-end me-2 lh-1">
            <span className="fw-semibold font-poppins">
              {user?.employee?.person.names} {user?.employee?.person.last_names}
            </span>
            <small className="text-medium-emphasis font-inter">@{user?.username}</small>
          </div>
          <CAvatar className="bg-kanri-navy" size="md">
            <FaRegUser className="text-white" />
          </CAvatar>
        </div>
      </CDropdownToggle>
      <CDropdownMenu className="pt-0 cursor-pointer" placement="bottom-end">
        <CDropdownHeader className="bg-body-secondary fw-semibold mb-2">Cuenta</CDropdownHeader>
        <div className="d-md-none px-3 pb-2 mb-2 border-bottom lh-sm header-user-info">
          <div className="fw-semibold text-truncate">
            {user?.employee?.person.names} {user?.employee?.person.last_names}
          </div>
          <small className="text-medium-emphasis font-inter text-truncate d-block">
            @{user?.username}
          </small>
        </div>
        <CDropdownItem as={Link} to="/profile">
          <CIcon icon={cilUser} className="me-2" />
          Perfil
        </CDropdownItem>
        <CDropdownItem as={Link} to="/guides">
          <CIcon icon={cilVideo} className="me-2" />
          Guías
        </CDropdownItem>
        <CDropdownHeader className="bg-body-secondary fw-semibold my-2">Ajustes</CDropdownHeader>
        <CDropdownItem onClick={() => handleReload()}>
          <CIcon icon={cilSettings} className="me-2" />
          Actualizar Permisos
        </CDropdownItem>
        <CDropdownDivider />
        <CDropdownItem onClick={() => handleLogout()}>
          <CIcon icon={cilLockLocked} className="me-2" />
          Cerrar Sesión
        </CDropdownItem>
      </CDropdownMenu>
    </CDropdown>
  )
}

export default AppHeaderDropdown
