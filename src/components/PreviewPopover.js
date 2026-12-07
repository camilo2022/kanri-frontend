import { useState, useRef, useEffect } from 'react'
import { CButton, CCard } from '@coreui/react'
import AppTooltip from '@/components/AppTooltip'
import { Images, ImageUp, ZoomIn, X, ImageMinus } from 'lucide-react'
import LoadingImage from '@/components/LoadingImage'
import { revokePreview } from '@/utils/revokePreview'

const PreviewPopover = ({ image, original, field, updateSheetField, isLocked }) => {
  const [open, setOpen] = useState(false)
  const popoverRef = useRef(null)
  const [preview, setPreview] = useState(null)

  useEffect(() => () => revokePreview(preview), [preview])
  const buttonRef = useRef(null)
  const [position, setPosition] = useState({
    top: 0,
    left: 0,
  })
  const [showFullscreen, setShowFullscreen] = useState(false)

  useEffect(() => {
    const handleClickOutside = (event) => {
      const clickedPopover = popoverRef.current?.contains(event.target)
      const clickedButton = buttonRef.current?.contains(event.target)

      if (!clickedPopover && !clickedButton) {
        setOpen(false)
      }
    }

    document.addEventListener('mousedown', handleClickOutside)

    return () => {
      document.removeEventListener('mousedown', handleClickOutside)
    }
  }, [])

  const handleFileChange = (e) => {
    if (isLocked) return
    const file = e.target.files?.[0]

    if (!file) return

    const localUrl = URL.createObjectURL(file)

    updateSheetField(field, {
      file,
      photo_type_id: 3,
      photo_subtype_id: 11,
    })

    setPreview(localUrl)
  }

  return (
    <div style={{ position: 'relative', display: 'inline-block' }}>
      {!image ? (
        <>
          <CButton
            disabled={isLocked}
            ref={buttonRef}
            color="primary"
            size="sm"
            onClick={() => {
              if (isLocked) return
              if (!open && buttonRef.current) {
                const rect = buttonRef.current.getBoundingClientRect()
                setPosition({
                  top: rect.top - 20,
                  left: rect.left + rect.width / 2,
                })
              }
              setOpen(!open)
            }}
            className="d-flex align-items-center gap-2"
          >
            <ImageUp size={14} />
            Cargar
          </CButton>
        </>
      ) : (
        <>
          <CButton
            ref={buttonRef}
            color="light"
            size="sm"
            onClick={() => {
              if (!open && buttonRef.current) {
                const rect = buttonRef.current.getBoundingClientRect()
                setPosition({
                  top: rect.top - 20,
                  left: rect.left + rect.width / 2,
                })
              }
              setOpen(!open)
            }}
            className="d-flex align-items-center gap-2"
          >
            <Images size={14} />
            Visualizar
          </CButton>
        </>
      )}

      {open && (
        <div
          ref={popoverRef}
          style={{
            position: 'fixed',
            top: position.top,
            left: position.left,
            transform: 'translate(-50%, -100%)',
            zIndex: 999999,
            width: '320px',
            pointerEvents: 'auto',
          }}
        >
          <CCard
            className="overflow-hidden border-0"
            style={{
              borderRadius: '16px',
              background: '#000',
              boxShadow: '0 20px 50px rgba(0,0,0,0.35)',
            }}
          >
            <div
              className="overflow-hidden"
              style={{ height: '220px', background: 'var(--kanri-gray-200)', position: 'relative' }}
            >
              {(image || preview) && (
                <div
                  style={{
                    position: 'absolute',
                    top: '10px',
                    right: '10px',
                    gap: '8px',
                    zIndex: 2,
                  }}
                >
                  <div
                    className="d-flex align-items-center rounded-circle cursor-pointer"
                    onClick={(e) => {
                      e.preventDefault()
                      e.stopPropagation()
                      setShowFullscreen(true)
                    }}
                    style={{
                      width: '34px',
                      height: '34px',
                      background: 'rgba(0,0,0,.65)',
                      justifyContent: 'center',
                      color: '#fff',
                      marginBottom: '3px',
                    }}
                  >
                    <ZoomIn size={16} />
                  </div>

                  {preview && (
                    <div
                      className="d-flex align-items-center rounded-circle cursor-pointer"
                      onClick={(e) => {
                        e.preventDefault()
                        e.stopPropagation()
                        setPreview(null)
                        updateSheetField(field, original)
                      }}
                      style={{
                        width: '34px',
                        height: '34px',
                        background: 'rgba(0,0,0,.65)',
                        justifyContent: 'center',
                        color: '#fff',
                      }}
                    >
                      <AppTooltip
                        content="Eliminar imagen cargada"
                        style={{
                          zIndex: 999999,
                        }}
                      >
                        <ImageMinus size={16} />
                      </AppTooltip>
                    </div>
                  )}
                </div>
              )}
              <label
                className="w-100 h-100"
                style={{
                  display: 'block',
                  cursor: isLocked ? 'not-allowed' : 'pointer',
                  position: 'relative',
                }}
              >
                {image || preview ? (
                  <>
                    <LoadingImage
                      src={preview || image?.path}
                      alt="preview"
                      className="object-fit-contain p-3 w-100 h-100 object-fit-contain"
                      style={{ display: 'block', background: 'var(--kanri-gray-200)' }}
                    />

                    {!isLocked && (
                      <div
                        style={{
                          position: 'absolute',
                          inset: 0,
                          background: 'rgba(0,0,0,0.45)',
                          opacity: 0,
                          transition: '0.2s',
                          justifyContent: 'center',
                          color: '#fff',
                        }}
                        className="preview-overlay d-flex align-items-center fs-base fw-semibold"
                      >
                        Cambiar imagen
                      </div>
                    )}
                  </>
                ) : (
                  <div
                    className="d-flex align-items-center w-100 h-100"
                    style={{
                      flexDirection: 'column',
                      justifyContent: 'center',
                      gap: '10px',
                      color: 'var(--kanri-gray-500)',
                    }}
                  >
                    <ImageUp size={42} />
                    <div className="fs-base fw-semibold">Cargar imagen</div>

                    <div className="fs-xs">Click para seleccionar</div>
                  </div>
                )}

                <input
                  disabled={isLocked}
                  type="file"
                  accept="image/*"
                  hidden
                  onChange={handleFileChange}
                />
              </label>
            </div>
          </CCard>
        </div>
      )}
      {showFullscreen && (
        <div
          className="d-flex align-items-center"
          onClick={() => setShowFullscreen(false)}
          style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(0,0,0,.9)',
            zIndex: 99999999,
            justifyContent: 'center',
            padding: '40px',
          }}
        >
          <button
            className="border-0 rounded-circle cursor-pointer"
            onClick={() => setShowFullscreen(false)}
            style={{
              position: 'absolute',
              top: '20px',
              right: '20px',
              background: 'rgba(255,255,255,.15)',
              color: '#fff',
              width: '42px',
              height: '42px',
            }}
          >
            <X size={20} />
          </button>

          <LoadingImage
            className="object-fit-contain rounded-12"
            src={preview || image?.path}
            alt="preview"
            onClick={(e) => e.stopPropagation()}
            style={{ maxWidth: '95vw', maxHeight: '95vh' }}
          />
        </div>
      )}
    </div>
  )
}

export default PreviewPopover
