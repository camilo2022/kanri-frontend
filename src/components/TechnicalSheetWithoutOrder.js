import React, { useState } from 'react'
import { X } from 'lucide-react'
import LoadingImage from '@/components/LoadingImage'

const TechnicalSheetWithoutOrder = ({ technical_sheet, sizes }) => {
  const [showFullscreen, setShowFullscreen] = useState(false)

  const renderValue = (value) => {
    if (!value) {
      return <span className="text-muted">N/A</span>
    }

    return value
  }

  return (
    <>
      <tr>
        <td className="table-cell cell-width-160">
          <div className="d-flex align-items-center justify-content-center h-100">
            <span className="font-inter text-center table-input">
              {renderValue(technical_sheet?.code)}
            </span>
          </div>
        </td>

        <td className="table-cell cell-width-160">
          <div className="d-flex align-items-center justify-content-center h-100">
            <span className="font-inter text-center table-input">
              {renderValue(technical_sheet?.garment_type?.name)}
            </span>
          </div>
        </td>

        <td className="table-cell cell-width-160">
          <div className="d-flex align-items-center justify-content-center h-100">
            <span className="font-inter text-center table-input">
              {renderValue(technical_sheet?.wash_tone?.name)}
            </span>
          </div>
        </td>

        <td className="table-cell cell-width-160">
          <div className="d-flex align-items-center justify-content-center h-100">
            <span className="font-inter text-center table-input">
              {renderValue(technical_sheet?.boot_type?.name)}
            </span>
          </div>
        </td>

        <td className="table-cell cell-width-160">
          <div className="d-flex align-items-center justify-content-center h-100">
            <span className="font-inter text-center table-input">
              {renderValue(technical_sheet?.observation)}
            </span>
          </div>
        </td>

        <td className="table-cell cell-width-230">
          <div className="d-flex justify-content-center align-items-center h-100">
            {technical_sheet?.photo_d?.path ? (
              <div
                className="overflow-hidden rounded-12"
                style={{
                  width: '110px',
                  height: '125px',
                  border: '1px solid var(--kanri-gray-200)',
                  background: 'var(--kanri-surface)',
                  padding: '3px',
                }}
              >
                <LoadingImage
                  className="w-100 h-100 object-fit-contain cursor-pointer"
                  src={technical_sheet.photo_d.path}
                  alt="Foto delantera"
                  onClick={() => setShowFullscreen(technical_sheet.photo_d.path)}
                  style={{ borderRadius: '9px' }}
                />
              </div>
            ) : (
              <span className="font-inter fs-base" style={{ color: 'var(--kanri-gray-400)' }}>
                N/A
              </span>
            )}
          </div>
        </td>

        <td className="table-cell cell-width-160">
          <div className="d-flex justify-content-center align-items-center h-100">
            {technical_sheet?.photo_t?.path ? (
              <div
                className="overflow-hidden rounded-12"
                style={{
                  width: '110px',
                  height: '125px',
                  border: '1px solid var(--kanri-gray-200)',
                  background: 'var(--kanri-surface)',
                  padding: '3px',
                }}
              >
                <LoadingImage
                  className="w-100 h-100 object-fit-contain cursor-pointer"
                  src={technical_sheet.photo_t.path}
                  alt="Foto delantera"
                  onClick={() => setShowFullscreen(technical_sheet.photo_t.path)}
                  style={{ borderRadius: '9px' }}
                />
              </div>
            ) : (
              <span className="font-inter fs-base" style={{ color: 'var(--kanri-gray-400)' }}>
                N/A
              </span>
            )}
          </div>
        </td>

        <td colSpan={sizes.length + 10} className="table-cell text-center align-middle">
          <span className="font-inter text-muted">No hay órdenes de producción</span>
        </td>
      </tr>

      {showFullscreen && (
        <div
          className="d-flex align-items-center"
          onClick={() => setShowFullscreen(null)}
          style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(0, 0, 0, 0.9)',
            zIndex: 99999999,
            justifyContent: 'center',
            padding: '40px',
          }}
        >
          <button
            type="button"
            onClick={() => setShowFullscreen(null)}
            style={{
              position: 'absolute',
              top: '20px',
              right: '20px',
              background: 'rgba(255, 255, 255, 0.15)',
              color: '#fff',
              width: '42px',
              height: '42px',
              justifyContent: 'center',
            }}
            className="style-btn-action-image d-flex align-items-center border-0 rounded-circle cursor-pointer"
          >
            <X size={20} />
          </button>

          <LoadingImage
            className="object-fit-contain rounded-12"
            src={showFullscreen}
            alt="Vista ampliada"
            onClick={(e) => e.stopPropagation()}
            style={{
              maxWidth: '90vw',
              maxHeight: '90vh',
              width: 'auto',
              height: 'auto',
              background: 'var(--kanri-surface)',
              padding: '4px',
            }}
          />
        </div>
      )}
    </>
  )
}

export default React.memo(TechnicalSheetWithoutOrder)
