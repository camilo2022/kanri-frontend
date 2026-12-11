import { useState } from 'react'
import { AttachmentChip, ImagePreviewModal, PdfPreviewModal } from './AssistantAttachments'

const title = (link) => `${link.label} · ${link.reference}`

const LinkChip = ({ link }) => {
  const [open, setOpen] = useState(false)
  const kind = link.kind === 'photo' ? 'image' : 'pdf'

  if (!link.url) {
    return <AttachmentChip kind={kind} label={title(link)} title={link.error} onOpen={null} />
  }

  return (
    <>
      <AttachmentChip kind={kind} label={title(link)} onOpen={() => setOpen(true)} />
      {open && kind === 'pdf' && (
        <PdfPreviewModal
          title={title(link)}
          url={link.url}
          fileName={link.fileName}
          onClose={() => setOpen(false)}
        />
      )}
      {open && kind === 'image' && (
        <ImagePreviewModal
          title={title(link)}
          url={link.url}
          visible
          onClose={() => setOpen(false)}
        />
      )}
    </>
  )
}

const AssistantLinks = ({ links }) => (
  <div className="assistant-file-list">
    {links.map((link) => (
      <LinkChip key={`${link.type}-${link.reference}`} link={link} />
    ))}
  </div>
)

export default AssistantLinks
