import { useState } from 'react'

const filled = (data) =>
  JSON.stringify(
    Object.fromEntries(
      Object.entries(data ?? {}).filter(
        ([, value]) => value !== '' && value !== null && value !== undefined,
      ),
    ),
  )

const useFormChanges = (formData) => {
  const [initial] = useState(() => filled(formData))

  return filled(formData) !== initial
}

export default useFormChanges
