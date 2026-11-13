import { useState } from 'react'

const LoadingImage = ({ src, className = '', alt = '', ...props }) => {
  const [loadedSrc, setLoadedSrc] = useState(null)
  const loading = !!src && loadedSrc !== src

  return (
    <img
      {...props}
      src={src}
      alt={alt}
      className={`${className}${loading ? ' img-loading' : ''}`}
      onLoad={() => setLoadedSrc(src)}
      onError={() => setLoadedSrc(src)}
    />
  )
}

export default LoadingImage
