/**
 * App Component
 *
 * Root application component that sets up routing, theme management,
 * and lazy-loaded page components with suspense boundaries.
 *
 * Features:
 * - Client-side routing with HashRouter
 * - Theme detection from URL parameters and Redux state
 * - Lazy loading for all routes with loading spinner fallback
 * - Public routes (login, register, error pages)
 * - Protected routes wrapped in DefaultLayout
 *
 * @module App
 */

import React, { useEffect, useState } from 'react'
import { Route, Routes, Navigate, useParams } from 'react-router-dom'
import ErrorScreen from './components/ErrorScreen'
import { useSelector } from 'react-redux'
import PrivateRoute from './PrivateRoute'
import AuthService from './services/auth.service'
import { useDispatch } from 'react-redux'
import { CSpinner, useColorModes } from '@coreui/react'
import './scss/style.scss'
import { homePath } from './utils/homePath'
import { getToken } from './utils/token'

// Containers
const DefaultLayout = React.lazy(() => import('./layout/DefaultLayout'))

// Pages
const Login = React.lazy(() => import('./views/pages/Login'))

const ErrorPreview = () => <ErrorScreen code={useParams().code} />

/**
 * Main Application Component
 *
 * Manages application-wide concerns:
 * - Theme initialization and persistence
 * - Client-side routing configuration
 * - Lazy loading with suspense fallbacks
 * - Theme detection from URL query parameters
 *
 * Theme priority:
 * 1. URL parameter (?theme=dark)
 * 2. Redux stored theme
 * 3. Browser/system preference (auto)
 *
 * @component
 * @returns {React.ReactElement} Application root with routing
 *
 * @example
 * // Standard usage in index.js
 * import App from './App'
 * ReactDOM.render(<App />, document.getElementById('root'))
 */
const App = () => {
  const { isColorModeSet, setColorMode } = useColorModes('coreui-free-react-admin-template-theme')
  const storedTheme = useSelector((state) => state.theme)
  const token = getToken()
  const [valid, setValid] = useState(null)
  const dispatch = useDispatch()
  const user = useSelector((state) => state.user)

  useEffect(() => {
    const checkToken = async () => {
      try {
        const res = await AuthService.user()
        dispatch({
          type: 'set',
          user: res.data.user,
          navegation: res.data.navegation,
        })
        setValid(true)
      } catch (err) {
        setValid(false)
      }
    }
    checkToken()
    const urlParams = new URLSearchParams(window.location.href.split('?')[1])
    const theme = urlParams.get('theme') && urlParams.get('theme').match(/^[A-Za-z0-9\s]+/)[0]
    if (theme) {
      setColorMode(theme)
    }

    if (isColorModeSet()) {
      return
    }

    setColorMode(storedTheme)
  }, [])

  if (valid === null) {
    return (
      <div className="min-vh-100 d-flex justify-content-center align-items-center">
        <CSpinner />
      </div>
    )
  }

  return (
    <Routes>
      {import.meta.env.DEV && <Route path="/errores/:code" element={<ErrorPreview />} />}
      <Route path="/" element={token && valid ? <Navigate to={homePath(user)} /> : <Login />} />
      <Route
        path="/*"
        element={
          <PrivateRoute>
            <DefaultLayout />
          </PrivateRoute>
        }
      />
    </Routes>
  )
}

export default App
