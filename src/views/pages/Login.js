import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { CButton, CCol, CForm, CFormInput, CInputGroup, CInputGroupText, CRow } from '@coreui/react'
import AuthService from '../../services/auth.service'
import { useFormik } from 'formik'
import { Toast } from '@/components/Toast'
import { IoMdEye, IoMdEyeOff } from 'react-icons/io'
import { FaRegCircleUser } from 'react-icons/fa6'
import { GoLock } from 'react-icons/go'
import login from '../../assets/images/avatars/login.png'
import { useDispatch } from 'react-redux'
import { setToken } from '../../utils/token'
import { homePath } from '../../utils/homePath'

const Login = () => {
  const navigate = useNavigate()
  const dispatch = useDispatch()
  const [errors, setErrors] = useState([])
  const [showPassword, setShowPassword] = useState(false)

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
        setTimeout(() => {
          navigate(homePath(user.data.user))
        }, '2520')
      } catch (error) {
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
    <div className="min-vh-100 overflow-hidden">
      <CRow className="g-0 min-vh-100">
        <CCol
          lg={7}
          xl={8}
          className="d-none d-lg-flex align-items-center justify-content-center position-relative login-aside"
        >
          <div className="text-center p-5">
            <img src={login} alt="Login Background" className="img-fluid login-illustration" />
          </div>
        </CCol>

        <CCol xs={12} lg={5} xl={4} className="d-flex align-items-center bg-white">
          <div className="w-100 mx-auto px-3 py-4 p-sm-4 p-md-5 login-form-wrapper">
            <div className="d-lg-none text-center mb-4">
              <img
                src={login}
                alt="Login Background"
                className="img-fluid login-illustration-mobile"
              />
            </div>

            <div className="mb-4 mb-lg-5 text-center text-lg-start">
              <h2 className="fw-bold font-poppins">¡Bienvenido!</h2>
              <p className="text-muted font-inter mb-0">Ingresa tus credenciales para continuar</p>
            </div>

            <CForm onSubmit={formik.handleSubmit}>
              <div className="mb-3">
                <label className="form-label fw-semibold font-inter">Usuario</label>
                <CInputGroup className={errors?.username?.length > 0 ? 'input-group-error' : ''}>
                  <CInputGroupText
                    className={`bg-light border-end-0 ${errors?.username?.length > 0 ? 'border-danger' : ''}`}
                  >
                    <FaRegCircleUser />
                  </CInputGroupText>
                  <CFormInput
                    name="username"
                    placeholder="Ingresa tu usuario"
                    autoComplete="username"
                    onChange={formik.handleChange}
                    value={formik.values.username}
                    className={`custom-input bg-light border-start-1 py-2 font-inter ${errors?.username?.length > 0 ? 'border-danger' : ''}`}
                  />
                </CInputGroup>
                {errors?.username?.map((err, index) => (
                  <div key={index} className="text-danger small mt-1 fw-medium font-inter">
                    {err}
                  </div>
                ))}
              </div>

              <div className="mb-4">
                <div className="d-flex flex-wrap justify-content-between align-items-baseline column-gap-3">
                  <label className="form-label fw-semibold font-inter">Contraseña</label>
                  <Link to="/forgot" className="text-decoration-none small font-inter mb-2">
                    ¿Olvidaste tu contraseña?
                  </Link>
                </div>
                <CInputGroup className={errors?.password?.length > 0 ? 'input-group-error' : ''}>
                  <CInputGroupText
                    className={`bg-light border-end-0 ${errors?.password?.length > 0 ? 'border-danger' : ''}`}
                  >
                    <GoLock />
                  </CInputGroupText>
                  <CFormInput
                    type={showPassword ? 'text' : 'password'}
                    name="password"
                    placeholder="Ingresa la contraseña"
                    onChange={formik.handleChange}
                    value={formik.values.password}
                    className={`custom-input bg-light border-start-1 py-2 font-inter ${errors?.password?.length > 0 ? 'border-danger' : ''}`}
                  />
                  <CInputGroupText
                    className="custom-input bg-light border-start-0 cursor-pointer"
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

              <div className="d-grid gap-2">
                <CButton
                  color="primary"
                  size="lg"
                  type="submit"
                  className="py-2 fw-bold shadow-sm font-montserrat btn-login"
                >
                  Iniciar Sesión
                </CButton>
              </div>
            </CForm>
          </div>
        </CCol>
      </CRow>
    </div>
  )
}

export default Login
