import { CModal, CModalHeader, CModalTitle, CModalBody } from '@coreui/react'
import { Image } from 'lucide-react'
import LoadingImage from '@/components/LoadingImage'

const ModalPhotoPreview = ({ photo, onClose }) => (
  <CModal
    visible={!!photo}
    onClose={onClose}
    alignment="center"
    size="lg"
    className="font-montserrat"
  >
    <CModalHeader className="modal-header-soft">
      <CModalTitle className="modal-title-soft d-flex align-items-center gap-2">
        <Image size={18} /> {photo?.title}
      </CModalTitle>
    </CModalHeader>
    <CModalBody className="d-flex justify-content-center bg-kanri-gray-50">
      {photo && (
        <LoadingImage
          src={photo.src}
          alt={photo.title}
          className="img-fluid rounded-3 photo-preview-img"
        />
      )}
    </CModalBody>
  </CModal>
)

export default ModalPhotoPreview
