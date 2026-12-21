import { CButton, CModal, CModalBody, CModalFooter, CModalTitle, CSpinner } from '@coreui/react'
import { Download, ExternalLink, FileSpreadsheet, FileText, Image as ImageIcon } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import AssistantChatService from '../../services/assistant-chat.service'
import AssistantAvatar from './AssistantAvatar'
import { formatSize } from './assistantImages'
import ModalHeader from '@/components/ModalHeader'

const saveFile = (href, fileName) => {
  const anchor = document.createElement('a')
  anchor.href = href
  anchor.download = fileName || 'documento.pdf'
  anchor.click()
}

export const ImagePreviewModal = ({ title, url, visible, onClose }) => (
  <CModal
    visible={visible}
    onClose={onClose}
    size="xl"
    alignment="center"
    className="font-montserrat"
  >
    <ModalHeader className="modal-header-soft">
      <CModalTitle className="modal-title-soft">{title}</CModalTitle>
    </ModalHeader>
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

export const PdfPreviewModal = ({ title, url, fileName, onClose }) => {
  const local = url.startsWith('blob:')
  const [fetched, setFetched] = useState(null)

  useEffect(() => {
    if (local) return undefined
    let href = null
    let cancelled = false

    fetch(url)
      .then((response) => {
        if (!response.ok) throw new Error('pdf')
        return response.blob()
      })
      .then((blob) => {
        if (cancelled) return
        href = URL.createObjectURL(blob)
        setFetched(href)
      })
      .catch(() => {
        if (!cancelled) setFetched(url)
      })

    return () => {
      cancelled = true
      if (href) URL.revokeObjectURL(href)
    }
  }, [url, local])

  const source = local ? url : fetched
  const isFile = source?.startsWith('blob:')

  return (
    <CModal visible onClose={onClose} size="xl" alignment="center" className="font-montserrat">
      <ModalHeader className="modal-header-soft">
        <CModalTitle className="modal-title-soft">{title}</CModalTitle>
      </ModalHeader>
      <CModalBody className="assistant-preview-body p-0">
        {source ? (
          <iframe title={title} src={source} className="assistant-preview-frame" />
        ) : (
          <div className="assistant-preview-loading is-working" role="status">
            <AssistantAvatar size={150} state="think" idleWave={false} decorative />
            <span className="assistant-working-text">Blessi está preparando tu documento…</span>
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
          onClick={() => (isFile ? saveFile(source, fileName) : window.open(source, '_blank'))}
        >
          <Download size={14} /> Descargar
        </CButton>
      </CModalFooter>
    </CModal>
  )
}

const PREVIEW_ROWS = 50
const PREVIEW_COLUMNS = 30

const parseCsv = (text) => {
  const first = text.split('\n')[0] ?? ''
  const delimiter = [',', ';', '\t', '|'].sort(
    (a, b) => first.split(b).length - first.split(a).length,
  )[0]
  const rows = []
  let row = []
  let cell = ''
  let quoted = false

  for (let index = 0; index < text.length; index += 1) {
    const char = text[index]
    if (quoted) {
      if (char === '"' && text[index + 1] === '"') {
        cell += '"'
        index += 1
      } else if (char === '"') quoted = false
      else cell += char
    } else if (char === '"') quoted = true
    else if (char === delimiter) {
      row.push(cell)
      cell = ''
    } else if (char === '\n' || char === '\r') {
      if (char === '\r' && text[index + 1] === '\n') index += 1
      row.push(cell)
      rows.push(row)
      row = []
      cell = ''
    } else cell += char
  }
  if (cell || row.length) rows.push([...row, cell])
  return rows.filter((line) => line.some((value) => value.trim() !== ''))
}

const readSheets = async (url, fileName) => {
  const extension = fileName.split('.').pop().toLowerCase()
  const buffer = await (await fetch(url)).arrayBuffer()

  if (extension === 'xls') return { unsupported: true, sheets: [] }

  if (extension === 'csv') {
    const rows = parseCsv(new TextDecoder().decode(buffer).replace(/^\uFEFF/, ''))
    return { sheets: [{ name: 'CSV', total: rows.length, rows: rows.slice(0, PREVIEW_ROWS) }] }
  }

  const ExcelJS = (await import('exceljs')).default
  const workbook = new ExcelJS.Workbook()
  await workbook.xlsx.load(buffer)
  const sheets = workbook.worksheets
    .map((sheet) => {
      const rows = []
      let total = 0
      sheet.eachRow({ includeEmpty: false }, (row) => {
        total += 1
        if (rows.length >= PREVIEW_ROWS) return
        const cells = []
        for (let column = 1; column <= Math.min(sheet.columnCount, PREVIEW_COLUMNS); column += 1) {
          cells.push(row.getCell(column).text ?? '')
        }
        rows.push(cells)
      })
      return { name: sheet.name, total, rows }
    })
    .filter((sheet) => sheet.total > 0)
  return { sheets }
}

export const ExcelPreviewModal = ({ title, url, fileName, onClose }) => {
  const [state, setState] = useState({
    loading: true,
    sheets: [],
    unsupported: false,
    failed: false,
  })
  const [active, setActive] = useState(0)

  useEffect(() => {
    let cancelled = false
    readSheets(url, fileName)
      .then((result) => {
        if (!cancelled) setState({ loading: false, unsupported: false, failed: false, ...result })
      })
      .catch(() => {
        if (!cancelled) setState({ loading: false, sheets: [], unsupported: false, failed: true })
      })
    return () => {
      cancelled = true
    }
  }, [url, fileName])

  const sheet = state.sheets[active]

  return (
    <CModal visible onClose={onClose} size="xl" alignment="center" className="font-montserrat">
      <ModalHeader className="modal-header-soft">
        <CModalTitle className="modal-title-soft">{title}</CModalTitle>
      </ModalHeader>
      <CModalBody className="assistant-preview-sheet">
        {state.loading && (
          <div className="assistant-preview-loading">
            <CSpinner size="sm" /> Leyendo el archivo…
          </div>
        )}
        {state.unsupported && (
          <p className="text-body-secondary mb-0">
            No puedo mostrar la vista previa de archivos .xls, pero Blessi sí puede leerlo.
          </p>
        )}
        {state.failed && (
          <p className="text-body-secondary mb-0">
            No pude mostrar la vista previa de este archivo, pero Blessi puede intentar leerlo.
          </p>
        )}
        {sheet && (
          <>
            <div className="assistant-sheet-tabs">
              {state.sheets.map((item, index) => (
                <button
                  key={item.name}
                  type="button"
                  className={index === active ? 'is-active' : ''}
                  onClick={() => setActive(index)}
                >
                  {item.name} <small>({item.total})</small>
                </button>
              ))}
            </div>
            <div className="assistant-sheet-scroll">
              <table className="table table-sm mb-0">
                <tbody>
                  {sheet.rows.map((row, rowIndex) => (
                    <tr key={rowIndex}>
                      {row.map((value, columnIndex) => (
                        <td key={columnIndex}>{value}</td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            {sheet.total > sheet.rows.length && (
              <small className="text-body-secondary">
                Se muestran las primeras {sheet.rows.length} de {sheet.total} filas.
              </small>
            )}
          </>
        )}
      </CModalBody>
      <CModalFooter className="modal-footer-soft">
        <CButton color="secondary" size="sm" onClick={onClose}>
          Cerrar
        </CButton>
      </CModalFooter>
    </CModal>
  )
}

const KINDS = {
  image: { Icon: ImageIcon },
  pdf: { Icon: FileText },
  excel: { Icon: FileSpreadsheet },
}

export const AttachmentChip = ({ kind, label, detail, onOpen, title }) => {
  const { Icon } = KINDS[kind] ?? KINDS.image

  return (
    <button
      type="button"
      className={`assistant-file is-${kind}${onOpen ? '' : ' is-static'}`}
      disabled={!onOpen}
      title={title ?? label}
      aria-label={onOpen ? `Abrir ${label}` : label}
      onClick={onOpen}
    >
      <Icon size={18} className="assistant-file-kind" />
      <span className="assistant-file-text">
        <span className="assistant-file-name">{label}</span>
        {detail && <small className="assistant-file-detail">{detail}</small>}
      </span>
      {onOpen && <ExternalLink size={15} className="assistant-file-open" />}
    </button>
  )
}

const SentAttachment = ({ attachment }) => {
  const [url, setUrl] = useState(attachment.url ?? null)
  const [loading, setLoading] = useState(false)
  const [failed, setFailed] = useState(false)
  const [open, setOpen] = useState(false)
  const fetched = useRef(null)
  const unsupported = attachment.kind === 'excel' && /.xls$/i.test(attachment.name)
  const viewable = !unsupported && !failed && (!!attachment.url || attachment.available)

  useEffect(
    () => () => {
      if (fetched.current) URL.revokeObjectURL(fetched.current)
    },
    [],
  )

  const openFile = async () => {
    if (url) {
      setOpen(true)
      return
    }
    setLoading(true)
    try {
      const href = await AssistantChatService.getAttachment(attachment.messageId, attachment.index)
      fetched.current = href
      setUrl(href)
      setOpen(true)
    } catch {
      setFailed(true)
    } finally {
      setLoading(false)
    }
  }

  return (
    <>
      <div className="assistant-file-item">
        <AttachmentChip
          kind={attachment.kind}
          label={attachment.name}
          detail={attachment.size ? formatSize(attachment.size) : null}
          title={attachment.name}
          onOpen={viewable && !loading ? openFile : null}
        />
        {!viewable && <small className="assistant-file-note">Ya no se puede ver</small>}
      </div>
      {open && attachment.kind === 'image' && (
        <ImagePreviewModal
          title={attachment.name}
          url={url}
          visible
          onClose={() => setOpen(false)}
        />
      )}
      {open && attachment.kind === 'pdf' && (
        <PdfPreviewModal
          title={attachment.name}
          url={url}
          fileName={attachment.name}
          onClose={() => setOpen(false)}
        />
      )}
      {open && attachment.kind === 'excel' && (
        <ExcelPreviewModal
          title={attachment.name}
          url={url}
          fileName={attachment.name}
          onClose={() => setOpen(false)}
        />
      )}
    </>
  )
}

const AssistantAttachments = ({ attachments }) => (
  <div className="assistant-file-list">
    {attachments.map((attachment, index) => (
      <SentAttachment key={`${attachment.name}-${index}`} attachment={attachment} />
    ))}
  </div>
)

export default AssistantAttachments
