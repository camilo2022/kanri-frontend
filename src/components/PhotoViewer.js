import { useEffect, useState } from 'react'
import { CModal, CModalBody, CModalTitle } from '@coreui/react'
import { ChevronLeft, ChevronRight, Image } from 'lucide-react'
import ModalHeader from '@/components/ModalHeader'

const PhotoViewer = ({ photos, index = 0, onClose }) => {
  const [current, setCurrent] = useState(index)
  const photo = photos[current]

  useEffect(() => {
    const handleKey = (event) => {
      if (event.key === 'ArrowLeft')
        setCurrent((prev) => (prev - 1 + photos.length) % photos.length)
      if (event.key === 'ArrowRight') setCurrent((prev) => (prev + 1) % photos.length)
    }
    window.addEventListener('keydown', handleKey)
    return () => window.removeEventListener('keydown', handleKey)
  }, [photos.length])

  return (
    <CModal visible onClose={onClose} alignment="center" size="lg" className="font-montserrat">
      <ModalHeader className="modal-header-soft">
        <CModalTitle className="modal-title-soft d-flex align-items-center gap-2 text-break">
          <Image size={18} /> {photo?.name}
        </CModalTitle>
      </ModalHeader>
      <CModalBody className="d-flex flex-column align-items-center gap-3">
        <div className="photo-viewer-frame">
          <img src={photo?.src} alt={photo?.name} className="photo-viewer-img" />
        </div>
        {photos.length > 1 && (
          <div className="d-flex align-items-center gap-3 font-inter">
            <button
              type="button"
              className="btn btn-light btn-sm d-flex align-items-center rounded-circle p-2"
              onClick={() => setCurrent((prev) => (prev - 1 + photos.length) % photos.length)}
            >
              <ChevronLeft size={18} />
            </button>
            <small className="text-muted">
              {current + 1} / {photos.length}
            </small>
            <button
              type="button"
              className="btn btn-light btn-sm d-flex align-items-center rounded-circle p-2"
              onClick={() => setCurrent((prev) => (prev + 1) % photos.length)}
            >
              <ChevronRight size={18} />
            </button>
          </div>
        )}
      </CModalBody>
    </CModal>
  )
}

export default PhotoViewer
