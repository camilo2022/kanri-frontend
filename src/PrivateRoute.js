import { Navigate } from 'react-router-dom'
import { getToken } from './utils/token'

const PrivateRoute = ({ children }) => (getToken() ? children : <Navigate to="/" />)

export default PrivateRoute
