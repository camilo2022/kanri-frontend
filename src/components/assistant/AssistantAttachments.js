import { CButton, CModal, CModalBody, CModalFooter, CModalHeader, CModalTitle } from '@coreui/react'
import { ExternalLink, Image as ImageIcon } from 'lucide-react'
import { useState } from 'react'
import { formatSize } from './assistantImages'

export const ImagePreviewModal = ({ title, url, visible, onClose }) => (
  <CModal
    visible={visible}
    onClose={onClose}
    size="xl"
    alignment="center"
    className="font-montserrat"
  >
    <CModalHeader className="modal-header-soft">
      <CModalTitle className="modal-title-soft">{title}</CModalTitle>
    </CModalHeader>
    <CModalBody className="assistant-preview-image">
      <img src={url} alt={title} />
    </CModalBody>
    <CModalFooter className="modal-footer-soft">
      <CButton color="secondary" size="sm" onClick={onClose}>
        Cerrar
      </CButton>
      <CButton
        size="sm"
        className="text-white d-flex align-items-center gap-2 bg-kanri-navy border-0"
        onClick={() => window.open(url, '_blank', 'noopener')}
      >
        <ExternalLink size={14} /> Abrir en otra pestaña
      </CButton>
    </CModalFooter>
  </CModal>
)

const SentImage = ({ attachment }) => {
  const [open, setOpen] = useState(false)
  const viewable = !!attachment.url
  const detail = `${attachment.name}${attachment.size ? ` · ${formatSize(attachment.size)}` : ''}`

  const content = (
    <>
      <span className={`assistant-card-preview ${viewable ? 'is-photo' : 'is-image'}`}>
        {viewable ? (
          <img src={attachment.url} alt={attachment.name} />
        ) : (
          <>
            <ImageIcon size={40} strokeWidth={1.5} />
            <span className="assistant-card-badge is-image">IMG</span>
          </>
        )}
      </span>
      <span className="assistant-card-foot">
        <span className="assistant-card-text">
          <strong>Imagen enviada</strong>
          <small>{detail}</small>
        </span>
        {viewable && <ExternalLink size={15} />}
      </span>
    </>
  )

  if (!viewable) return <div className="assistant-card is-static">{content}</div>

  return (
    <>
      <button
        type="button"
        className="assistant-card"
        aria-label={`Ver ${attachment.name}`}
        onClick={() => setOpen(true)}
      >
        {content}
      </button>
      <ImagePreviewModal
        title={attachment.name}
        url={attachment.url}
        visible={open}
        onClose={() => setOpen(false)}
      />
    </>
  )
}

const AssistantAttachments = ({ attachments }) => (
  <div className="assistant-links assistant-sent-images">
    {attachments.map((attachment, index) => (
      <SentImage key={`${attachment.name}-${index}`} attachment={attachment} />
    ))}
  </div>
)

export default AssistantAttachments
