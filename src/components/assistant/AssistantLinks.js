import { CButton, CSpinner } from '@coreui/react'
import { Download, FileText, ImageOff } from 'lucide-react'
import { useState } from 'react'

const downloadFile = async (link) => {
  try {
    const response = await fetch(link.url)
    if (!response.ok) throw new Error('download')
    const href = URL.createObjectURL(await response.blob())
    const anchor = document.createElement('a')
    anchor.href = href
    anchor.download = link.fileName || 'documento.pdf'
    anchor.click()
    URL.revokeObjectURL(href)
  } catch {
    window.open(link.url, '_blank', 'noopener')
  }
}

const PdfButton = ({ link }) => {
  const [loading, setLoading] = useState(false)

  const onClick = async () => {
    setLoading(true)
    await downloadFile(link)
    setLoading(false)
  }

  return (
    <CButton
      color="primary"
      variant="outline"
      size="sm"
      className="assistant-link-pdf d-inline-flex align-items-center gap-2"
      disabled={loading}
      onClick={onClick}
    >
      {loading ? <CSpinner size="sm" /> : <FileText size={16} />}
      <span>
        {link.label} {link.reference}
      </span>
      {!loading && <Download size={14} />}
    </CButton>
  )
}

const Photo = ({ link }) => {
  const [failed, setFailed] = useState(false)

  if (failed) {
    return (
      <span className="assistant-link-missing">
        <ImageOff size={14} /> No se pudo cargar la {link.label.toLowerCase()} de {link.reference}.
      </span>
    )
  }

  return (
    <figure className="assistant-link-photo">
      <a href={link.url} target="_blank" rel="noopener noreferrer">
        <img
          src={link.url}
          alt={`${link.label} ${link.reference}`}
          loading="lazy"
          onError={() => setFailed(true)}
        />
      </a>
      <figcaption>
        {link.label} · {link.reference}
      </figcaption>
    </figure>
  )
}

const AssistantLinks = ({ links }) => (
  <div className="assistant-links">
    {links.map((link) => {
      if (!link.url) {
        return (
          <span key={`${link.type}-${link.reference}`} className="assistant-link-missing">
            {link.label} {link.reference}: {link.error}
          </span>
        )
      }

      return link.kind === 'photo' ? (
        <Photo key={`${link.type}-${link.reference}`} link={link} />
      ) : (
        <PdfButton key={`${link.type}-${link.reference}`} link={link} />
      )
    })}
  </div>
)

export default AssistantLinks
