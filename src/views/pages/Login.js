import { useEffect, useRef, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { CButton, CForm, CFormInput, CInputGroup, CInputGroupText, CSpinner } from '@coreui/react'
import AuthService from '../../services/auth.service'
import { useFormik } from 'formik'
import { Toast } from '@/components/Toast'
import { IoMdEye, IoMdEyeOff } from 'react-icons/io'
import { FaRegCircleUser } from 'react-icons/fa6'
import { GoLock } from 'react-icons/go'
import { FiArrowRight } from 'react-icons/fi'
import logoB from '../../assets/brand/logo-b.png'
import { useDispatch } from 'react-redux'
import { clearToken, setToken } from '../../utils/token'
import { homePath } from '../../utils/homePath'

const LoginWaves = () => (
  <svg className="login-waves" viewBox="0 0 1280 800" preserveAspectRatio="none" aria-hidden="true">
    <path d="M0 600 C260 540 520 690 820 610 C1000 560 1140 620 1280 590 L1280 800 L0 800 Z" />
    <path d="M0 660 C280 610 560 760 860 680 C1040 630 1170 690 1280 665 L1280 800 L0 800 Z" />
    <path d="M0 725 C300 685 600 800 900 740 C1070 705 1190 750 1280 735 L1280 800 L0 800 Z" />
  </svg>
)

const Login = () => {
  const navigate = useNavigate()
  const dispatch = useDispatch()
  const [errors, setErrors] = useState([])
  const [showPassword, setShowPassword] = useState(false)
  const [signingIn, setSigningIn] = useState(false)
  const redirect = useRef(null)

  useEffect(() => () => clearTimeout(redirect.current), [])

  useEffect(() => {
    if (!sessionStorage.getItem('logout')) return
    sessionStorage.removeItem('logout')
    Toast.fire({ icon: 'success', title: 'Cierre de sesión exitoso' })
  }, [])

  const formik = useFormik({
    initialValues: {
      username: '',
      password: '',
    },
    onSubmit: async (values) => {
      setSigningIn(true)
      try {
        setErrors([])
        const response = await AuthService.login(values)
        setToken(response.data.token)
        const user = await AuthService.user()
        dispatch({
          type: 'set',
          user: user.data.user,
          navegation: user.data.navegation,
        })
        Toast.fire({
          icon: 'success',
          title: response.message,
        })
        redirect.current = setTimeout(() => {
          navigate(homePath(user.data.user))
        }, 2520)
      } catch (error) {
        clearToken()
        setSigningIn(false)
        setErrors(error.errors)
        if (!error.errors) {
          Toast.fire({
            icon: 'error',
            title: error.message,
          })
        }
      }
    },
  })

  return (
    <div className="login-page">
      <LoginWaves />
      <img src={logoB} alt="" className="login-monogram" aria-hidden="true" />

      <div className="login-content">
        <div className="login-brand d-none d-lg-flex">
          <img src="/logo-kanri.png" alt="Kanri" className="login-brand-logo" />
          <h1 className="font-poppins">
            Toda la organización,
            <br />
            en un solo lugar.
          </h1>
          <p className="font-inter">
            Kanri reúne la gestión de Organización Bless en una sola plataforma, con la información
            siempre al día.
          </p>
          <span className="login-brand-line" />
        </div>

        <div className="login-card-wrapper">
          <div className="login-card">
            <img src={logoB} alt="Kanri" className="login-card-logo d-lg-none" />
            <div className="login-card-head mb-4">
              <h2 className="fw-bold font-poppins mb-1">¡Bienvenido!</h2>
              <p className="text-muted font-inter mb-0">
                Ingresa con el usuario de Kanri para continuar
              </p>
            </div>

            <CForm onSubmit={formik.handleSubmit}>
              <div className="login-field mb-3">
                <label className="form-label fw-semibold font-inter">Usuario</label>
                <CInputGroup
                  className={`login-input ${formik.values.username ? 'has-value' : ''} ${errors?.username?.length > 0 ? 'input-group-error' : ''}`}
                >
                  <CInputGroupText>
                    <FaRegCircleUser />
                  </CInputGroupText>
                  <CInputGroupText className="login-at font-inter">@</CInputGroupText>
                  <CFormInput
                    name="username"
                    placeholder="Ingresa tu usuario"
                    autoComplete="username"
                    onChange={formik.handleChange}
                    value={formik.values.username}
                    className="font-inter"
                  />
                </CInputGroup>
                {errors?.username?.map((err, index) => (
                  <div key={index} className="text-danger small mt-1 fw-medium font-inter">
                    {err}
                  </div>
                ))}
              </div>

              <div className="login-field mb-4">
                <div className="d-flex flex-wrap justify-content-between align-items-baseline column-gap-3">
                  <label className="form-label fw-semibold font-inter">Contraseña</label>
                  <Link to="/forgot" className="login-link small font-inter mb-2">
                    ¿Olvidaste tu contraseña?
                  </Link>
                </div>
                <CInputGroup
                  className={`login-input ${errors?.password?.length > 0 ? 'input-group-error' : ''}`}
                >
                  <CInputGroupText>
                    <GoLock />
                  </CInputGroupText>
                  <CFormInput
                    type={showPassword ? 'text' : 'password'}
                    name="password"
                    placeholder="Ingresa la contraseña"
                    autoComplete="current-password"
                    onChange={formik.handleChange}
                    value={formik.values.password}
                    className="font-inter"
                  />
                  <CInputGroupText
                    className="cursor-pointer"
                    onClick={() => setShowPassword(!showPassword)}
                  >
                    {showPassword ? <IoMdEyeOff /> : <IoMdEye />}
                  </CInputGroupText>
                </CInputGroup>
                {errors?.password?.map((err, index) => (
                  <div key={index} className="text-danger small mt-1 fw-medium font-inter">
                    {err}
                  </div>
                ))}
              </div>

              <div className="d-grid">
                <CButton type="submit" className="btn-login font-poppins" disabled={signingIn}>
                  {signingIn ? (
                    <>
                      <CSpinner size="sm" />
                      Iniciando sesión…
                    </>
                  ) : (
                    <>
                      Iniciar sesión <FiArrowRight />
                    </>
                  )}
                </CButton>
              </div>
            </CForm>
          </div>
        </div>
      </div>

      <p className="login-copy font-inter">© Organización Bless · Kanri</p>
    </div>
  )
}

export default Login
