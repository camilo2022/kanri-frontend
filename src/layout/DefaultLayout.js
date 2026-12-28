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

import { Fragment, useState, useEffect, useLayoutEffect } from 'react'
import { AppContent, AppSidebar, AppFooter, AppHeader } from '../components/index'
import FloatingScrollbar from '../components/FloatingScrollbar'
import ErrorScreen from '../components/ErrorScreen'
import { useLocation } from 'react-router-dom'
import { useDispatch, useSelector } from 'react-redux'
import setupInterceptors from '../API/interceptors'
import { Toast } from '@/components/Toast'
import routes from '../routes'
import { hasPermission } from '@/utils/permissions'
import { AssistantProvider } from '@/components/assistant/AssistantContext'
import AssistantPanel from '@/components/assistant/AssistantPanel'

const FREE_ROUTES = ['/dashboard', '/profile', '/guides']
const ASSISTANT_ROUTE = '/assistant'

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

  const canChat = hasPermission(user, 'assistant.chat')
  const isFreeRoute =
    FREE_ROUTES.includes(currentPath) || (canChat && currentPath === ASSISTANT_ROUTE)

  const hasAccess = navegation?.some((n) =>
    [n, ...(n.submodules ?? [])].some(
      (page) =>
        page.url && currentPath.startsWith(page.url.startsWith('/') ? page.url : `/${page.url}`),
    ),
  )

  useLayoutEffect(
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
        () =>
          Toast.fire({
            icon: 'error',
            title: 'No se pudo guardar. Revisa tu conexión e inténtalo de nuevo.',
          }),
      ),
    [dispatch],
  )

  useEffect(() => {
    if (serverError) {
      setError(serverError)
    }
  }, [serverError])

  const serverErrorCard = <ErrorScreen code={error} />

  const showsContent =
    !!user && (hasAccess || isFreeRoute) && !!routes.find((route) => route.path === currentPath)

  if (error && !showsContent) {
    return serverErrorCard
  }

  if (!user) {
    return <ErrorScreen code="401" />
  }

  if (!hasAccess && !isFreeRoute) {
    return <ErrorScreen code="403" />
  }

  if (!routes.find((route) => route.path === currentPath)) {
    return <ErrorScreen code="404" />
  }

  const Assistant = canChat ? AssistantProvider : Fragment

  return (
    <Assistant>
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
        {canChat && <AssistantPanel />}
      </div>
      {saving && <div className="saving-overlay" />}
    </Assistant>
  )
}

export default DefaultLayout
