import { Component } from 'react'
import { useLocation } from 'react-router-dom'
import ErrorScreen from '@/components/ErrorScreen'

class Boundary extends Component {
  state = { failed: false }

  static getDerivedStateFromError() {
    return { failed: true }
  }

  componentDidCatch(error, info) {
    console.error('Error de pantalla:', error, info?.componentStack)
  }

  componentDidUpdate(previous) {
    if (this.state.failed && previous.resetKey !== this.props.resetKey) {
      this.setState({ failed: false })
    }
  }

  render() {
    return this.state.failed ? <ErrorScreen code="500" /> : this.props.children
  }
}

const ErrorBoundary = ({ children }) => (
  <Boundary resetKey={useLocation().pathname}>{children}</Boundary>
)

export default ErrorBoundary
