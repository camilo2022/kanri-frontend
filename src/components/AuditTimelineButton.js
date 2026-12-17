import { useSelector } from 'react-redux'
import { History } from 'lucide-react'
import AppTooltip from '@/components/AppTooltip'
import { hasPermission } from '@/utils/permissions'

const AuditTimelineButton = ({ permission, disabled, onClick }) => {
  const user = useSelector((state) => state.user)

  return (
    <AppTooltip
      content={disabled ? 'Sin cambios registrados' : 'Ver historial de cambios'}
      placement="top"
    >
      <button
        type="button"
        className="action-btn timeline-btn"
        disabled={disabled || !hasPermission(user, permission)}
        onClick={onClick}
      >
        <History size={18} strokeWidth={1.5} />
      </button>
    </AppTooltip>
  )
}

export default AuditTimelineButton
