import { ImageOff } from 'lucide-react'

const NoPhoto = ({ width = '90px', height = '102.5px' }) => (
  <div
    className="d-flex flex-column align-items-center justify-content-center gap-1 rounded-12 font-inter"
    style={{
      width,
      height,
      border: '1px dashed var(--kanri-gray-300)',
      background: 'var(--kanri-gray-100)',
      color: 'var(--kanri-gray-400)',
    }}
  >
    <ImageOff size={22} />
    <span style={{ fontSize: '0.7rem' }}>Sin foto</span>
  </div>
)

export default NoPhoto
