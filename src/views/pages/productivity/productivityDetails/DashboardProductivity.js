import { useEffect, useState } from 'react'
import { CButton, CCard, CSpinner } from '@coreui/react'
import { IoMdArrowDropright } from 'react-icons/io'
import { ArrowLeftCircle, WifiOff } from 'lucide-react'
import { Toast } from '@/components/Toast'
import ShiftDashboard from '@/components/ShiftDashboard'

const formatTime = (time) => {
  if (!time) return ''
  const [hours, minutes] = time.split(':')
  return `${hours % 12 || 12}:${minutes} ${hours >= 12 ? 'PM' : 'AM'}`
}

const DashboardProductivity = ({ shift, process, find, onBack }) => {
  const [board, setBoard] = useState(() => ({ data: shift, updatedAt: Date.now() }))
  const [offline, setOffline] = useState(false)

  useEffect(() => {
    let active = true
    const load = () =>
      find(shift.id)
        .then((response) => {
          if (!active) return
          setBoard({ data: response.data.productivity, updatedAt: Date.now() })
          setOffline(false)
        })
        .catch((error) => {
          if (!active) return
          if (error?.offline) {
            setOffline(true)
            return
          }
          Toast.fire({
            icon: 'error',
            title:
              Object.values(error?.errors ?? {})?.[0]?.[0] ||
              error?.message ||
              'No se pudo cargar el tablero del turno.',
          })
          onBack()
        })
    const timer = shift.status === 'En curso' ? setInterval(load, 60000) : null
    if (timer) window.addEventListener('online', load)
    return () => {
      active = false
      if (timer) {
        clearInterval(timer)
        window.removeEventListener('online', load)
      }
    }
  }, [shift.id])

  return (
    <CCard className="mb-4 p-4 shadow-sm border-0 animate-fade-in">
      <div className="d-flex flex-wrap align-items-center justify-content-between gap-2 mb-4">
        <div className="d-flex">
          <IoMdArrowDropright style={{ color: '#C21111' }} size={32} />
          <div className="d-flex flex-column">
            <span
              className="fw-bold font-montserrat"
              style={{ fontSize: '1.2rem', color: '#0F172A', lineHeight: '1.1' }}
            >
              Tablero del turno
            </span>
            <span
              className="font-inter"
              style={{ color: '#64748B', fontSize: '.80rem', fontWeight: 400, marginTop: '2px' }}
            >
              {process?.name} · Turno del {shift.date} de {formatTime(shift.start_time)} a{' '}
              {formatTime(shift.end_time)}
            </span>
          </div>
        </div>
        <CButton
          className="d-flex align-items-center gap-2 font-poppins btn-primary-revolve"
          onClick={onBack}
        >
          <ArrowLeftCircle size={16} /> Volver
        </CButton>
      </div>
      {offline && (
        <div className="d-flex align-items-center gap-2 mb-3 px-3 py-2 rounded-3 font-inter fs-sm fw-semibold text-kanri-muted border">
          <WifiOff size={16} />
          Sin conexión con el servidor. Se muestran los datos de las{' '}
          {new Date(board.updatedAt).toLocaleTimeString('es-CO', {
            hour: '2-digit',
            minute: '2-digit',
          })}
          ; se reintenta solo.
        </div>
      )}
      {board.data ? (
        <ShiftDashboard shift={board.data} process={process} updatedAt={board.updatedAt} />
      ) : (
        <div className="d-flex align-items-center justify-content-center gap-2 py-4 font-inter fs-sm fw-semibold text-kanri-muted animate-fade-in">
          <CSpinner size="sm" className="text-kanri-navy" />
          Armando el tablero del turno...
        </div>
      )}
    </CCard>
  )
}

export default DashboardProductivity
