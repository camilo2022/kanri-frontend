import { useState } from 'react'

const LoadingImage = ({ src, className = '', alt = '', fallback, ...props }) => {
  const [loadedSrc, setLoadedSrc] = useState(null)
  const [failedSrc, setFailedSrc] = useState(null)
  const loading = !!src && loadedSrc !== src

  if (fallback && failedSrc === src) return fallback

  return (
    <img
      {...props}
      src={src}
      alt={alt}
      className={`${className}${loading ? ' img-loading' : ''}`}
      onLoad={() => setLoadedSrc(src)}
      onError={() => {
        setLoadedSrc(src)
        setFailedSrc(src)
      }}
    />
  )
}

export default LoadingImage
