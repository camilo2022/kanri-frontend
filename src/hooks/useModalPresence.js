import { useEffect, useState } from 'react'

const useModalPresence = (value, duration = 150) => {
  const [kept, setKept] = useState(value)

  if (value && value !== kept) {
    setKept(value)
  }

  useEffect(() => {
    if (value || !kept) {
      return
    }

    const timer = setTimeout(() => setKept(null), duration)

    return () => clearTimeout(timer)
  }, [value, kept, duration])

  return value || kept
}

export default useModalPresence
