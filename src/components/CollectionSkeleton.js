const CollectionSkeleton = () => {
  return (
    <div className="d-flex flex-column gap-3 animate-fade-in">
      <span className="skeleton rounded-2" style={{ width: '100%', height: 132 }} />
      <span className="skeleton rounded-3" style={{ width: '100%', height: 48 }} />
      <span className="skeleton rounded-3" style={{ width: '100%', height: 320 }} />
    </div>
  )
}

export default CollectionSkeleton
