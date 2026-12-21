export const SectionTitle = ({ children }) => (
  <div className="d-flex align-items-center gap-3">
    <div style={{ flex: 0.02, height: '2px', backgroundColor: 'var(--kanri-gray-200)' }} />
    <h5 className="mb-0 fw-bold font-montserrat">{children}</h5>
    <div style={{ flex: 1, height: '2px', backgroundColor: 'var(--kanri-gray-200)' }} />
  </div>
)

const MovementStateCard = ({ tone, icon: Icon, title, children }) => (
  <div className={`state-card state-card-${tone} mt-3`}>
    <span className="state-card-icon">
      <Icon size={24} strokeWidth={2.8} />
    </span>
    <div className="state-card-title font-montserrat">{title}</div>
    <div className="state-card-text font-inter">{children}</div>
  </div>
)

export default MovementStateCard
