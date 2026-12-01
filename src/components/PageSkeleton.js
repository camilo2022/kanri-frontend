import { CCard } from '@coreui/react'

const PageSkeleton = ({ rows = 6, columns = 5, search = true }) => {
  return (
    <CCard className="mb-4 p-3 p-md-4 shadow-sm border-0">
      <div className="list-header mb-3">
        <span className="skeleton" style={{ width: 180, height: 26 }} />
        <span className="skeleton" style={{ width: 170, height: 38 }} />
      </div>
      {search && (
        <div className="list-summary">
          <span className="skeleton" style={{ width: 260, maxWidth: '100%', height: 38 }} />
          <span className="skeleton" style={{ width: 150, height: 14 }} />
        </div>
      )}
      <div className="border rounded-3 overflow-hidden border-kanri mb-4">
        <div className="skeleton-row skeleton-row-head">
          {Array.from({ length: columns }, (_, index) => (
            <span key={index} className="skeleton" style={{ height: 14 }} />
          ))}
        </div>
        {Array.from({ length: rows }, (_, row) => (
          <div key={row} className="skeleton-row">
            {Array.from({ length: columns }, (_, index) => (
              <span
                key={index}
                className="skeleton"
                style={{ height: 12, width: `${55 + ((row + index) % 3) * 15}%` }}
              />
            ))}
          </div>
        ))}
      </div>
    </CCard>
  )
}

export default PageSkeleton
