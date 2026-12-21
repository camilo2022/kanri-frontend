import { useEffect, useRef } from 'react'
import { CModalHeader } from '@coreui/react'

const ModalHeader = ({ children, ...props }) => {
  const header = useRef(null)

  useEffect(() => {
    header.current?.querySelector('.btn-close')?.setAttribute('aria-label', 'Cerrar')
  })

  return (
    <CModalHeader ref={header} {...props}>
      {children}
    </CModalHeader>
  )
}

export default ModalHeader
