import { useSelector } from 'react-redux'
import { History } from 'lucide-react'
import AppTooltip from '@/components/AppTooltip'

const AuditTimelineButton = ({ disabled, onClick }) => {
  const user = useSelector((state) => state.user)

  return (
    <AppTooltip content="Ver historial de cambios" placement="top">
      <button
        type="button"
        className="action-btn timeline-btn"
        disabled={
          disabled || !user?.permissions.some((permission) => permission.name === 'audits.all')
        }
        onClick={onClick}
      >
        <History size={18} strokeWidth={1.5} />
      </button>
    </AppTooltip>
  )
}

export default AuditTimelineButton
