import { NavLink, useLocation, useNavigate } from 'react-router-dom'
import { useDispatch, useSelector } from 'react-redux'
import PropTypes from 'prop-types'

import SimpleBar from 'simplebar-react'
import 'simplebar-react/dist/simplebar.min.css'
import { CNavGroup, CNavItem } from '@coreui/react'
import { CNavLink, CSidebarNav } from '@coreui/react'
import * as FaIcons from 'react-icons/fa'
import Swal from 'sweetalert2'
import { Toast } from '@/components/Toast'

export const AppSidebarNav = ({ items }) => {
  const dispatch = useDispatch()
  const navigate = useNavigate()
  const location = useLocation()
  const technicalSheetsModified = useSelector((state) => state.technicalSheetsModified)

  const leave = async (event, url) => {
    if (Object.keys(technicalSheetsModified).length === 0 || location.pathname === url) return

    event.preventDefault()

    const result = await Swal.fire({
      title: 'Salir de Gestión de colecciones',
      html: `<div style="font-size:16px;">
              <strong>Atención:</strong> si sales, toda la información no guardada se perderá.
              <br /><br />
              <strong>¿Deseas continuar?</strong>
            </div>`,
      icon: 'warning',
      showCancelButton: true,
      confirmButtonColor: '#3085d6',
      cancelButtonColor: '#d33',
      confirmButtonText: 'Sí, salir',
      cancelButtonText: 'Cancelar',
    })

    if (!result.isConfirmed) {
      Toast.fire({
        icon: 'info',
        title: 'Acción cancelada',
      })
      return
    }

    dispatch({
      type: 'DELETE_TECHNICAL_SHEETS',
    })
    navigate(url)
  }

  const navLink = (name, icon, indent = false) => {
    const IconComponent = (icon && FaIcons[icon]) || FaIcons.FaRegCircle
    return (
      <>
        <span className="nav-icon" style={{ paddingLeft: indent ? '10px' : '0' }}>
          {IconComponent ? (
            <IconComponent />
          ) : indent ? (
            <span className="nav-icon-bullet"></span>
          ) : null}
        </span>

        {name}
      </>
    )
  }

  const navItem = (item, index, indent = false) => {
    const { name, icon, url } = item
    const Component = CNavItem
    return (
      <Component as="div" key={index}>
        <CNavLink as={NavLink} to={url} onClick={(event) => leave(event, url)}>
          {navLink(name, icon, indent)}
        </CNavLink>
      </Component>
    )
  }

  const navGroup = (item, index) => {
    const { name, icon, submodules } = item
    const Component = CNavGroup
    return (
      <Component compact as="div" key={index} toggler={navLink(name, icon)}>
        {submodules?.map((item, index) => navItem(item, index, true))}
      </Component>
    )
  }

  const dashboardItem = {
    name: 'Dashboard',
    icon: 'FaTachometerAlt',
    url: '/dashboard',
  }

  const finalItems = [dashboardItem, ...(items || [])]

  return (
    <CSidebarNav as={SimpleBar}>
      {finalItems.map((item, index) =>
        item.submodules ? navGroup(item, index) : navItem(item, index),
      )}
    </CSidebarNav>
  )
}

AppSidebarNav.propTypes = {
  items: PropTypes.arrayOf(PropTypes.any).isRequired,
}
