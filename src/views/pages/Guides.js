import { useState } from 'react'
import { CCard, CCollapse } from '@coreui/react'
import { useSelector } from 'react-redux'
import { ChevronDown, ChevronLeft, ChevronRight, ChevronUp, CirclePlay, Play } from 'lucide-react'
import { IoMdArrowDropright } from 'react-icons/io'

const GuidePlayer = ({ groups }) => {
  const [index, setIndex] = useState(0)

  const videos = groups.flatMap((group) =>
    group.videos.map((video) => ({ ...video, group: group.title })),
  )
  const video = videos[index] ?? videos[0]
  let position = 0

  return (
    <div className="p-3 border-top bg-white">
      <div className="row g-3">
        <div className="col-12 col-lg-8">
          <div className="d-flex flex-column gap-3">
            <div className="ratio ratio-16x9 bg-dark rounded-3 overflow-hidden">
              <video
                key={video.id}
                src={`${video.path}#t=0.1`}
                controls
                preload="metadata"
                controlsList="nodownload"
                onEnded={() => index < videos.length - 1 && setIndex(index + 1)}
              />
            </div>
            <div className="d-flex flex-wrap align-items-center justify-content-between gap-3 p-3 border rounded-3 border-kanri">
              <div className="d-flex flex-column">
                <span className="font-montserrat fw-bold text-kanri-strong">{video.name}</span>
                <span className="font-inter text-kanri-muted fs-sm">
                  {video.group} · video {index + 1} de {videos.length}
                </span>
              </div>
              {videos.length > 1 && (
                <div className="d-flex gap-2">
                  {index > 0 && (
                    <button
                      type="button"
                      className="guide-step font-inter"
                      onClick={() => setIndex(index - 1)}
                    >
                      <ChevronLeft size={16} /> Anterior
                    </button>
                  )}
                  {index < videos.length - 1 && (
                    <button
                      type="button"
                      className="guide-step guide-step-next font-inter"
                      onClick={() => setIndex(index + 1)}
                    >
                      Siguiente <ChevronRight size={16} />
                    </button>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>
        <div className="col-12 col-lg-4">
          <div className="guide-list border rounded-3 border-kanri">
            <div className="guide-list-head d-flex align-items-baseline justify-content-between">
              <span className="font-montserrat fw-bold text-kanri-strong fs-sm">Contenido</span>
              <span className="font-inter text-kanri-muted fs-xs">
                {videos.length} {videos.length === 1 ? 'video' : 'videos'}
              </span>
            </div>
            <div className="guide-list-body">
              {groups.map((group) => (
                <div key={group.id} className="d-flex flex-column gap-1">
                  {groups.length > 1 && (
                    <span className="guide-list-group font-inter">{group.title}</span>
                  )}
                  {group.videos.map((item) => {
                    const current = position++
                    const active = current === index

                    return (
                      <button
                        key={item.id}
                        type="button"
                        className={`guide-item font-inter ${active ? 'guide-item-active' : ''}`}
                        aria-current={active}
                        onClick={() => setIndex(current)}
                      >
                        <span className="guide-item-number">
                          {active ? <Play size={12} /> : current + 1}
                        </span>
                        <span className="d-flex flex-column">
                          <span className="guide-item-name">{item.name}</span>
                          {active && <span className="guide-item-state">Reproduciendo</span>}
                        </span>
                      </button>
                    )
                  })}
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

const Guides = () => {
  const user = useSelector((state) => state.user)
  const [openId, setOpenId] = useState(null)

  const roles = (user?.roles ?? [])
    .map((role) => {
      const groups = (role.permissions ?? [])
        .filter((permission) => (permission.videos ?? []).length > 0)
        .map((permission) => ({
          id: permission.id,
          title: permission.title,
          videos: permission.videos,
        }))
      return {
        ...role,
        groups,
        total: groups.reduce((sum, group) => sum + group.videos.length, 0),
      }
    })
    .filter((role) => role.total > 0)
    .sort((a, b) => a.title.localeCompare(b.title))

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
                          ({role.total} {role.total === 1 ? 'video' : 'videos'})
                        </small>
                      </span>
                      <small className="text-muted d-block font-inter">{role.description}</small>
                    </span>
                  </span>
                  {isOpen ? <ChevronUp size={18} /> : <ChevronDown size={18} />}
                </button>
                <CCollapse visible={isOpen}>
                  {isOpen && <GuidePlayer groups={role.groups} />}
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
