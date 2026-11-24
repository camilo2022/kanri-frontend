import { CCard } from '@coreui/react'
import { Cog } from 'lucide-react'
import BlessMark from '@/components/BlessMark'

const LoadingForm = ({ title, subtitle, height = '500px' }) => {
  return (
    <CCard
      className="mb-4 p-4 shadow-sm border-0 d-flex justify-content-center align-items-center animate-fade-in"
      style={{ minHeight: height }}
    >
      <div className="text-center">
        <div className="form-loader mb-3">
          <Cog size={42} strokeWidth={1.8} className="form-loader-cog form-loader-cog-left" />
          <Cog size={30} strokeWidth={1.8} className="form-loader-cog form-loader-cog-right" />
          <div className="form-loader-sheet">
            <BlessMark size={44} className="bless-pulse" />
            <span className="form-loader-line" />
            <span className="form-loader-line" />
            <span className="form-loader-line form-loader-line-short" />
          </div>
        </div>

        <h5 className="fw-bold font-montserrat text-secondary">{title}</h5>

        <p className="text-muted font-inter small">{subtitle}</p>
      </div>
    </CCard>
  )
}

export default LoadingForm
