import { useEffect, useRef } from 'react'

const useScrollTopOnPageChange = (page, loadedPage = page) => {
  const ready = useRef(false)

  useEffect(() => {
    if (loadedPage === undefined || loadedPage === null) {
      return
    }

    if (!ready.current) {
      ready.current = true
      return
    }

    if (Number(loadedPage) === Number(page)) {
      window.scrollTo({ top: 0, behavior: 'smooth' })
    }
  }, [page, loadedPage])
}

export default useScrollTopOnPageChange
