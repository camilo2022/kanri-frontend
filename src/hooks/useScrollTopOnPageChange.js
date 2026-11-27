import { useEffect, useRef } from 'react'

const useScrollTopOnPageChange = (page, loadedPage = page, target = null) => {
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
      if (target?.current) {
        target.current.scrollIntoView({ behavior: 'smooth', block: 'start' })
        return
      }
      window.scrollTo({ top: 0, behavior: 'smooth' })
    }
  }, [page, loadedPage, target])
}

export default useScrollTopOnPageChange
