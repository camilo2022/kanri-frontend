/**
 * DefaultLayout Component
 *
 * Main application layout wrapper that composes the primary UI structure
 * for authenticated/protected routes.
 *
 * Layout structure:
 * - AppSidebar: Collapsible navigation sidebar
 * - AppHeader: Top navigation bar with user menu and theme switcher
 * - AppContent: Main content area with route rendering
 * - AppFooter: Footer with links and copyright
 *
 * This layout is used for all routes defined in routes.js, providing
 * a consistent structure across the application.
 *
 * @component
 * @example
 * // Used in App.js for protected routes
 * <Route path="*" element={<DefaultLayout />} />
 */

import { useState, useEffect } from 'react'
import { AppContent, AppSidebar, AppFooter, AppHeader } from '../components/index'
import FloatingScrollbar from '../components/FloatingScrollbar'
import { CButton, CCard, CCardBody, CCardText, CCardTitle } from '@coreui/react'
import { useLocation } from 'react-router-dom'
import { useDispatch, useSelector } from 'react-redux'
import setupInterceptors from '../API/interceptors'
import { Toast } from '@/components/Toast'
import routes from '../routes'

/**
 * DefaultLayout functional component
 *
 * Renders the main application layout with:
 * - Fixed sidebar navigation
 * - Sticky header
 * - Flexible content area
 * - Footer at bottom
 *
 * Uses flexbox for proper content stretching and footer positioning.
 *
 * @returns {React.ReactElement} Complete application layout
 */
const DefaultLayout = () => {
  const user = useSelector((state) => state.user)
  const location = useLocation()
  const currentPath = location.pathname
  const navegation = useSelector((state) => state.navegation)
  const kiosk = useSelector((state) => state.kiosk)
  const [serverError, setServerError] = useState(false)
  const [error, setError] = useState(false)
  const saving = useSelector((state) => state.saving)
  const dispatch = useDispatch()

  const hasAccess = navegation?.some((n) =>
    n.submodules?.some((s) => currentPath.startsWith(s.url.startsWith('/') ? s.url : `/${s.url}`)),
  )

  useEffect(
    () =>
      setupInterceptors(
        setServerError,
        (value) => dispatch({ type: 'set', saving: value }),
        () =>
          Toast.fire({
            icon: 'error',
            title:
              'No se pudo guardar por un error del servidor. Intenta de nuevo y, si continúa, avisa a sistemas.',
          }),
      ),
    [dispatch],
  )

  useEffect(() => {
    if (serverError) {
      setError(true)
    }
  }, [serverError])

  const serverErrorCard = (
    <div className="bg-body-tertiary min-vh-100 d-flex align-items-center justify-content-center">
      <CCard style={{ width: '22rem' }} className="text-center p-4 gap-3">
        <CCardBody>
          <CCardTitle className="display-1 fw-bold font-poppins" style={{ color: '#24247F' }}>
            500
          </CCardTitle>
          <CCardText className="fs-5 fw-bold font-poppins">Error en el Sistema</CCardText>
          <div className="d-flex flex-column gap-2">
            <CButton
              style={{ background: '#24247F', color: 'white' }}
              className="font-poppins"
              onClick={() => window.location.reload()}
            >
              Recargar
            </CButton>
            <CButton color="secondary" variant="outline" href="/dashboard" className="font-poppins">
              Ir al inicio
            </CButton>
          </div>
        </CCardBody>
      </CCard>
    </div>
  )

  const showsContent =
    !!user &&
    (hasAccess || currentPath === '/dashboard' || currentPath === '/profile') &&
    !!routes.find((route) => route.path === currentPath)

  if (error && !showsContent) {
    return serverErrorCard
  }

  if (!user) {
    return (
      <div className="bg-body-tertiary min-vh-100 d-flex align-items-center justify-content-center">
        <CCard style={{ width: '22rem' }} className="text-center p-4 gap-3">
          <CCardBody>
            <CCardTitle className="display-1 fw-bold font-poppins" style={{ color: '#24247F' }}>
              401
            </CCardTitle>
            <CCardText className="fs-5 fw-bold font-poppins">No autenticado</CCardText>
            <CCardText style={{ color: '#C3C6C6', fontSize: '12px' }} className="font-inter">
              No estas autenticado para acceder a esta página
            </CCardText>
            <CButton
              style={{ background: '#24247F', color: 'white' }}
              href="/"
              className="font-poppins"
            >
              Iniciar Sesión
            </CButton>
          </CCardBody>
        </CCard>
      </div>
    )
  }

  if (!hasAccess && currentPath !== '/dashboard' && currentPath !== '/profile') {
    return (
      <div className="bg-body-tertiary min-vh-100 d-flex align-items-center justify-content-center">
        <CCard style={{ width: '22rem' }} className="text-center p-4 gap-3">
          <CCardBody>
            <CCardTitle className="display-1 fw-bold font-poppins" style={{ color: '#24247F' }}>
              403
            </CCardTitle>
            <CCardText className="fs-5 fw-bold font-poppins">No autorizado</CCardText>
            <CCardText style={{ color: '#C3C6C6', fontSize: '12px' }} className="font-inter">
              No cuentas con el permiso para acceder a esta página
            </CCardText>
            <CButton
              style={{ background: '#24247F', color: 'white' }}
              href="/dashboard"
              className="font-poppins"
            >
              Ir al inicio
            </CButton>
          </CCardBody>
        </CCard>
      </div>
    )
  }

  if (!routes.find((route) => route.path === currentPath)) {
    return (
      <div className="bg-body-tertiary min-vh-100 d-flex align-items-center justify-content-center">
        <CCard style={{ width: '22rem' }} className="text-center p-4 gap-3">
          <CCardBody>
            <CCardTitle className="display-1 fw-bold font-poppins" style={{ color: '#24247F' }}>
              404
            </CCardTitle>
            <CCardText className="fs-5 fw-bold font-poppins">Ruta no encontrada</CCardText>
            <CCardText style={{ color: '#C3C6C6', fontSize: '12px' }} className="font-inter">
              Esta ruta no esta registrada
            </CCardText>
            <CButton
              style={{ background: '#24247F', color: 'white' }}
              href="/dashboard"
              className="font-poppins"
            >
              Volver al Inicio
            </CButton>
          </CCardBody>
        </CCard>
      </div>
    )
  }

  return (
    <>
      {error && serverErrorCard}
      <div className={error ? 'd-none' : undefined}>
        {!kiosk && <AppSidebar />}
        <div className="wrapper d-flex flex-column min-vh-100">
          {!kiosk && <AppHeader />}
          <div className={`body flex-grow-1${kiosk ? ' pt-3' : ''}`}>
            <AppContent />
          </div>
          {!kiosk && <AppFooter />}
        </div>
        <FloatingScrollbar />
      </div>
      {saving && <div className="saving-overlay" />}
    </>
  )
}

export default DefaultLayout
