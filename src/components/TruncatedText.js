import AppTooltip from '@/components/AppTooltip'

const TruncatedText = ({ children, maxWidth = 220 }) => (
  <AppTooltip content={children} placement="top">
    <span className="d-inline-block text-truncate align-middle" style={{ maxWidth }}>
      {children}
    </span>
  </AppTooltip>
)

export default TruncatedText
