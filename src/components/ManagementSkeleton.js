import { CCard } from '@coreui/react'

const ManagementSkeleton = () => {
  return (
    <CCard className="mb-4 p-3 p-md-4 shadow-sm border-0">
      <div className="d-flex align-items-center justify-content-between gap-3 mb-4">
        <div className="d-flex flex-column gap-2">
          <span className="skeleton" style={{ width: 230, height: 24 }} />
          <span className="skeleton" style={{ width: 200, height: 12 }} />
        </div>
        <span className="skeleton" style={{ width: 190, height: 32 }} />
      </div>
      <div className="px-0 px-md-4">
        <span className="skeleton mb-4" style={{ width: '100%', height: 40 }} />
        <div className="d-flex flex-column align-items-center gap-3 p-4">
          <span className="skeleton" style={{ width: 60, height: 60 }} />
          <span className="skeleton" style={{ width: 240, maxWidth: '100%', height: 18 }} />
          <span className="skeleton" style={{ width: 300, maxWidth: '100%', height: 12 }} />
        </div>
      </div>
    </CCard>
  )
}

export default ManagementSkeleton
