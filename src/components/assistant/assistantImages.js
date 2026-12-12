export const MAX_ATTACHMENTS = 3
export const MAX_BYTES = 5 * 1024 * 1024
export const MAX_SIDE = 1600
export const ACCEPT = 'image/jpeg,image/png,image/webp,image/gif'

const TYPES = ACCEPT.split(',')

export const formatSize = (bytes) =>
  bytes < 1024 * 1024
    ? `${Math.max(1, Math.round(bytes / 1024))} KB`
    : `${(bytes / 1024 / 1024).toFixed(1)} MB`

export const ACCEPTED_TEXT =
  'Se aceptan imágenes (JPG, PNG, WebP, GIF), PDF, Excel (.xlsx, .xls) y CSV.'

const isHeic = (file) => /^image\/hei[cf]$/i.test(file.type) || /\.hei[cf]$/i.test(file.name)

export const checkImage = (file) => {
  if (isHeic(file)) {
    return `«${file.name}»: las fotos HEIC no se pueden enviar; compártela como JPG o toma un pantallazo.`
  }
  if (!TYPES.includes(file.type)) {
    return `«${file.name}» no es un archivo permitido. ${ACCEPTED_TEXT}`
  }
  if (file.size > MAX_BYTES) return `«${file.name}» pesa más de 5 MB.`
  return null
}

export const reduceImage = async (file) => {
  if (file.type === 'image/gif') return file

  try {
    const bitmap = await createImageBitmap(file)
    const scale = Math.min(1, MAX_SIDE / Math.max(bitmap.width, bitmap.height))

    if (scale === 1) {
      bitmap.close?.()
      return file
    }

    const canvas = document.createElement('canvas')
    canvas.width = Math.round(bitmap.width * scale)
    canvas.height = Math.round(bitmap.height * scale)
    canvas.getContext('2d').drawImage(bitmap, 0, 0, canvas.width, canvas.height)
    bitmap.close?.()

    const type = file.type === 'image/jpeg' ? 'image/jpeg' : 'image/png'
    const blob = await new Promise((resolve) => canvas.toBlob(resolve, type, 0.9))
    if (!blob) return file

    const extension = type === 'image/jpeg' ? 'jpg' : 'png'
    return new File([blob], `${file.name.replace(/\.[^.]+$/, '')}.${extension}`, { type })
  } catch {
    return file
  }
}

export const FILE_ACCEPT = '.pdf,.xlsx,.xls,.csv,application/pdf'
export const MAX_PDF_BYTES = 10 * 1024 * 1024
export const MAX_EXCEL_BYTES = 2 * 1024 * 1024
export const MAX_TOTAL_BYTES = 15 * 1024 * 1024

const extensionOf = (file) => file.name.split('.').pop().toLowerCase()

export const kindOf = (file) => {
  const extension = extensionOf(file)
  if (file.type === 'application/pdf' || extension === 'pdf') return 'pdf'
  if (['xlsx', 'xls', 'csv'].includes(extension)) return 'excel'
  return 'image'
}

export const checkFile = (file) => {
  const kind = kindOf(file)
  if (kind === 'image') return `«${file.name}» no es un archivo permitido. ${ACCEPTED_TEXT}`
  if (kind === 'pdf' && file.size > MAX_PDF_BYTES) return `«${file.name}» pesa más de 10 MB.`
  if (kind === 'excel' && file.size > MAX_EXCEL_BYTES) return `«${file.name}» pesa más de 2 MB.`
  return null
}
