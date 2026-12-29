import { useRef, useState } from 'react'
import { CCard, CCollapse } from '@coreui/react'
import { useSelector } from 'react-redux'
import { ChevronDown, ChevronUp, CirclePlay } from 'lucide-react'
import { IoMdArrowDropright } from 'react-icons/io'

const GuideCard = ({ video, permission, onPlay }) => (
  <div className="col-12 col-sm-6 col-lg-4 col-xxl-3">
    <div className="h-100 bg-white border rounded-3 border-kanri overflow-hidden">
      <div className="ratio ratio-16x9 bg-dark">
        <video
          src={`${video.path}#t=0.1`}
          controls
          preload="metadata"
          controlsList="nodownload"
          onPlay={onPlay}
        />
      </div>
      <div className="d-flex flex-column px-3 py-2">
        <span className="font-montserrat fw-bold text-kanri-strong fs-sm">{video.name}</span>
        <span className="font-inter text-kanri-muted" style={{ fontSize: '.75rem' }}>
          {permission.title}
        </span>
      </div>
    </div>
  </div>
)

const Guides = () => {
  const user = useSelector((state) => state.user)
  const [openId, setOpenId] = useState(null)
  const playing = useRef(null)

  const roles = (user?.roles ?? [])
    .map((role) => ({
      ...role,
      guides: (role.permissions ?? []).flatMap((permission) =>
        (permission.videos ?? []).map((video) => ({ video, permission })),
      ),
    }))
    .filter((role) => role.guides.length > 0)
    .sort((a, b) => a.title.localeCompare(b.title))

  const handlePlay = (event) => {
    if (playing.current && playing.current !== event.target) {
      playing.current.pause()
    }
    playing.current = event.target
  }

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
      <div className="px-0 px-md-4">
        {roles.length > 0 ? (
          roles.map((role) => {
            const isOpen = openId === role.id

            return (
              <CCard key={role.id} className="role-block mb-2 border-0 shadow-sm overflow-hidden">
                <button
                  type="button"
                  aria-expanded={isOpen}
                  className={`w-100 border-0 text-start text-reset p-3 d-flex align-items-center justify-content-between cursor-pointer ${isOpen ? 'bg-kanri-gray-50' : 'bg-kanri-surface'}`}
                  onClick={() => setOpenId(isOpen ? null : role.id)}
                >
                  <span className="d-flex align-items-center gap-3">
                    <CirclePlay size={22} className="text-kanri-navy flex-shrink-0" />
                    <span className="d-block">
                      <span className="d-flex flex-wrap align-items-center column-gap-2">
                        <span className="fw-bold text-dark font-montserrat">{role.title}</span>
                        <small className="text-muted font-inter">
                          ({role.guides.length} {role.guides.length === 1 ? 'video' : 'videos'})
                        </small>
                      </span>
                      <small className="text-muted d-block font-inter">{role.description}</small>
                    </span>
                  </span>
                  {isOpen ? <ChevronUp size={18} /> : <ChevronDown size={18} />}
                </button>
                <CCollapse visible={isOpen}>
                  {isOpen && (
                    <div className="p-3 border-top bg-white">
                      <div className="row g-3">
                        {role.guides.map(({ video, permission }) => (
                          <GuideCard
                            key={video.id}
                            video={video}
                            permission={permission}
                            onPlay={handlePlay}
                          />
                        ))}
                      </div>
                    </div>
                  )}
                </CCollapse>
              </CCard>
            )
          })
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
