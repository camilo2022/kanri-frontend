const TableSkeleton = ({ rows = 6, columns = 12, columnWidth = 160, title = true }) => {
  const column_list = Array.from({ length: columns })

  return (
    <div className="bg-white border rounded-3 border-kanri overflow-hidden animate-fade-in">
      {title && (
        <div
          className="d-flex align-items-center justify-content-between gap-2 px-3 py-2"
          style={{
            borderBottom: '1px solid var(--kanri-gray-200)',
            backgroundColor: 'var(--kanri-gray-50)',
          }}
        >
          <span className="skeleton rounded-2" style={{ width: 180, height: 22 }} />
          <span className="skeleton rounded-2" style={{ width: 34, height: 30 }} />
        </div>
      )}
      <div className="overflow-hidden">
        <div style={{ width: 'max-content', minWidth: '100%' }}>
          <div
            className="d-flex"
            style={{
              borderBottom: '1px solid var(--kanri-gray-200)',
              backgroundColor: 'var(--kanri-gray-50)',
            }}
          >
            {column_list.map((_, column) => (
              <div
                key={column}
                className="d-flex justify-content-center px-3 py-3 flex-shrink-0"
                style={{ width: columnWidth }}
              >
                <span className="skeleton rounded-2" style={{ width: '70%', height: 18 }} />
              </div>
            ))}
          </div>
          {Array.from({ length: rows }).map((_, row) => (
            <div
              key={row}
              className="d-flex"
              style={{ borderBottom: '1px solid var(--kanri-gray-100)' }}
            >
              {column_list.map((_, column) => (
                <div
                  key={column}
                  className="d-flex justify-content-center px-3 py-3 flex-shrink-0"
                  style={{ width: columnWidth }}
                >
                  <span className="skeleton rounded-2" style={{ width: '85%', height: 24 }} />
                </div>
              ))}
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}

export default TableSkeleton
