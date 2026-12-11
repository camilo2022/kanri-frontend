import {
  CButton,
  CModal,
  CModalBody,
  CModalFooter,
  CModalHeader,
  CModalTitle,
  CSpinner,
} from '@coreui/react'
import { Download, ExternalLink, FileText, ImageOff } from 'lucide-react'
import { useEffect, useState } from 'react'

const title = (link) => `${link.label} · ${link.reference}`

const saveFile = (href, fileName) => {
  const anchor = document.createElement('a')
  anchor.href = href
  anchor.download = fileName || 'documento.pdf'
  anchor.click()
}

const PdfPreview = ({ link, onClose }) => {
  const [source, setSource] = useState(null)

  useEffect(() => {
    let href = null
    let cancelled = false

    fetch(link.url)
      .then((response) => {
        if (!response.ok) throw new Error('pdf')
        return response.blob()
      })
      .then((blob) => {
        if (cancelled) return
        href = URL.createObjectURL(blob)
        setSource(href)
      })
      .catch(() => {
        if (!cancelled) setSource(link.url)
      })

    return () => {
      cancelled = true
      if (href) URL.revokeObjectURL(href)
    }
  }, [link.url])

  const isFile = source?.startsWith('blob:')

  return (
    <CModal visible onClose={onClose} size="xl" alignment="center" className="font-montserrat">
      <CModalHeader className="modal-header-soft">
        <CModalTitle className="modal-title-soft">{title(link)}</CModalTitle>
      </CModalHeader>
      <CModalBody className="assistant-preview-body p-0">
        {source ? (
          <iframe title={title(link)} src={source} className="assistant-preview-frame" />
        ) : (
          <div className="assistant-preview-loading">
            <CSpinner size="sm" /> Generando el documento…
          </div>
        )}
      </CModalBody>
      <CModalFooter className="modal-footer-soft">
        <CButton
          color="secondary"
          size="sm"
          className="d-flex align-items-center gap-2"
          disabled={!source}
          onClick={() => window.open(source, '_blank', 'noopener')}
        >
          <ExternalLink size={14} /> Abrir en otra pestaña
        </CButton>
        <CButton
          size="sm"
          className="text-white d-flex align-items-center gap-2 bg-kanri-navy border-0"
          disabled={!source}
          onClick={() => (isFile ? saveFile(source, link.fileName) : window.open(source, '_blank'))}
        >
          <Download size={14} /> Descargar
        </CButton>
      </CModalFooter>
    </CModal>
  )
}

const Card = ({ preview, link, onOpen, kind }) => (
  <button
    type="button"
    className="assistant-card"
    aria-label={`Abrir ${link.label.toLowerCase()} de ${link.reference}`}
    onClick={onOpen}
  >
    <span className={`assistant-card-preview is-${kind}`}>{preview}</span>
    <span className="assistant-card-foot">
      <span className="assistant-card-text">
        <strong>{link.label}</strong>
        <small>{link.reference}</small>
      </span>
      <ExternalLink size={15} />
    </span>
  </button>
)

const PdfButton = ({ link }) => {
  const [open, setOpen] = useState(false)

  return (
    <>
      <Card
        kind="pdf"
        link={link}
        onOpen={() => setOpen(true)}
        preview={
          <>
            <FileText size={40} strokeWidth={1.5} />
            <span className="assistant-card-badge">PDF</span>
          </>
        }
      />
      {open && <PdfPreview link={link} onClose={() => setOpen(false)} />}
    </>
  )
}

const Photo = ({ link }) => {
  const [failed, setFailed] = useState(false)
  const [open, setOpen] = useState(false)

  if (failed) {
    return (
      <span className="assistant-link-missing">
        <ImageOff size={14} /> No se pudo cargar la {link.label.toLowerCase()} de {link.reference}.
      </span>
    )
  }

  return (
    <>
      <Card
        kind="photo"
        link={link}
        onOpen={() => setOpen(true)}
        preview={
          <img src={link.url} alt={title(link)} loading="lazy" onError={() => setFailed(true)} />
        }
      />
      <CModal
        visible={open}
        onClose={() => setOpen(false)}
        size="xl"
        alignment="center"
        className="font-montserrat"
      >
        <CModalHeader className="modal-header-soft">
          <CModalTitle className="modal-title-soft">{title(link)}</CModalTitle>
        </CModalHeader>
        <CModalBody className="assistant-preview-image">
          <img src={link.url} alt={title(link)} />
        </CModalBody>
        <CModalFooter className="modal-footer-soft">
          <CButton color="secondary" size="sm" onClick={() => setOpen(false)}>
            Cerrar
          </CButton>
          <CButton
            size="sm"
            className="text-white d-flex align-items-center gap-2 bg-kanri-navy border-0"
            onClick={() => window.open(link.url, '_blank', 'noopener')}
          >
            <ExternalLink size={14} /> Abrir en otra pestaña
          </CButton>
        </CModalFooter>
      </CModal>
    </>
  )
}

const AssistantLinks = ({ links }) => (
  <div className="assistant-links">
    {links.map((link) => {
      const key = `${link.type}-${link.reference}`

      if (!link.url) {
        return (
          <span key={key} className="assistant-link-missing">
            {link.label} {link.reference}: {link.error}
          </span>
        )
      }

      return link.kind === 'photo' ? (
        <Photo key={key} link={link} />
      ) : (
        <PdfButton key={key} link={link} />
      )
    })}
  </div>
)

export default AssistantLinks
