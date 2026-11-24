import ErrorScreen from './components/ErrorScreen'
import { getToken } from './utils/token'

const PrivateRoute = ({ children }) => (getToken() ? children : <ErrorScreen code="401" />)

export default PrivateRoute
