import React from 'react'
import { CFooter } from '@coreui/react'

const AppFooter = () => {
  return (
    <CFooter position="sticky" className="px-2 px-sm-3 px-lg-4 font-poppins">
      <div className="d-none d-md-block">
        <span>&copy; {new Date().getFullYear()} </span>
        <a
          href="https://orgbless.com/"
          target="_blank"
          rel="noopener noreferrer"
          className="text-decoration-none text-kanri-accent"
        >
          Organización Bless
        </a>
        <span className="ms-1">. Todos los derechos reservados.</span>
      </div>
      <div className="mx-auto me-md-0">
        <span className="me-1">Realizado por</span>
        <span className="fw-bold">Organización Bless</span>
      </div>
    </CFooter>
  )
}

export default React.memo(AppFooter)
