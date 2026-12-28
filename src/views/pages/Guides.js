import { useState } from 'react'
import { CCard } from '@coreui/react'
import { useSelector } from 'react-redux'
import { CirclePlay, ChevronDown } from 'lucide-react'
import { IoMdArrowDropright } from 'react-icons/io'
import { userPermissions } from '@/utils/permissions'

const GuideCard = ({ guide, open, onToggle }) => {
  const driveId = guide.video.path.match(/\/file\/d\/([^/?]+)/)?.[1]

  return (
    <div className="bg-white border rounded-3 border-kanri overflow-hidden">
      <button
        type="button"
        className="d-flex align-items-center justify-content-between gap-3 w-100 p-3 border-0 bg-transparent text-start"
        aria-expanded={open}
        onClick={onToggle}
      >
        <span className="d-flex align-items-center gap-3">
          <CirclePlay size={22} className="text-kanri-navy flex-shrink-0" />
          <span className="d-flex flex-column">
            <span className="font-montserrat fw-bold text-kanri-strong">{guide.video.name}</span>
            <span className="font-inter text-kanri-muted fs-sm">{guide.title}</span>
          </span>
        </span>
        <ChevronDown
          size={18}
          className="text-kanri-muted flex-shrink-0"
          style={{ transform: open ? 'rotate(180deg)' : 'none' }}
        />
      </button>
      {open && (
        <div className="px-3 pb-3">
          <div className="ratio ratio-16x9 rounded-3 overflow-hidden">
            <iframe
              src={
                driveId ? `https://drive.google.com/file/d/${driveId}/preview` : guide.video.path
              }
              title={guide.video.name}
              allow="autoplay; fullscreen"
              allowFullScreen
            />
          </div>
        </div>
      )}
    </div>
  )
}

const Guides = () => {
  const user = useSelector((state) => state.user)
  const [openId, setOpenId] = useState(null)

  const guides = [
    ...new Map(
      userPermissions(user)
        .filter((permission) => permission.video?.path)
        .map((permission) => [permission.id, permission]),
    ).values(),
  ].sort((a, b) => a.video.name.localeCompare(b.video.name))

  return (
    <CCard className="mb-4 p-3 p-md-4 shadow-sm border-0 animate-fade-in">
      <div className="d-flex mb-4">
        <IoMdArrowDropright className="text-kanri-red" size={32} />
        <div className="d-flex flex-column">
          <span
            className="fw-bold font-montserrat text-kanri-strong"
            style={{ fontSize: '1.2rem', lineHeight: '1.1' }}
          >
            Guías
          </span>
          <span
            className="font-inter text-kanri-muted"
            style={{ fontSize: '.80rem', fontWeight: 400, marginTop: '2px' }}
          >
            Videos de ayuda de las funciones que tienes disponibles
          </span>
        </div>
      </div>
      <div className="px-0 px-md-4 d-flex flex-column gap-3">
        {guides.length > 0 ? (
          guides.map((guide) => (
            <GuideCard
              key={guide.id}
              guide={guide}
              open={openId === guide.id}
              onToggle={() => setOpenId(openId === guide.id ? null : guide.id)}
            />
          ))
        ) : (
          <div className="text-center py-5 text-muted font-inter bg-white border rounded-3 border-dashed border-kanri">
            <p className="mb-0 small fw-medium">Aún no hay guías para tus permisos.</p>
          </div>
        )}
      </div>
    </CCard>
  )
}

export default Guides
