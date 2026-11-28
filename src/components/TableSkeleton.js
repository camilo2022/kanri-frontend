const TableSkeleton = ({ rows = 5, columns = 6 }) => {
  return (
    <div className="bg-white border rounded-3 border-kanri overflow-hidden animate-fade-in">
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
      <div className="p-3 d-flex flex-column gap-2">
        <div
          className="d-flex gap-3 pb-2"
          style={{ borderBottom: '1px solid var(--kanri-gray-200)' }}
        >
          {Array.from({ length: columns }).map((_, column) => (
            <span key={column} className="skeleton rounded-2 flex-fill" style={{ height: 18 }} />
          ))}
        </div>
        {Array.from({ length: rows }).map((_, row) => (
          <div
            key={row}
            className="d-flex gap-3 py-2"
            style={{ borderBottom: '1px solid var(--kanri-gray-100)' }}
          >
            {Array.from({ length: columns }).map((_, column) => (
              <span key={column} className="skeleton rounded-2 flex-fill" style={{ height: 28 }} />
            ))}
          </div>
        ))}
      </div>
    </div>
  )
}

export default TableSkeleton
