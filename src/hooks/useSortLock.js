import { useEffect, useRef, useState } from 'react'

const useSortLock = (params) => {
  const [sorting, setSorting] = useState(false)
  const requested = useRef({ column: params.column, dir: params.dir })

  useEffect(() => {
    requested.current = { column: params.column, dir: params.dir }
  }, [params.column, params.dir])

  const startSort = () => setSorting(true)

  const endSort = (fetched) => {
    if (fetched.column === requested.current.column && fetched.dir === requested.current.dir) {
      setSorting(false)
    }
  }

  return { sorting, startSort, endSort }
}

export default useSortLock
