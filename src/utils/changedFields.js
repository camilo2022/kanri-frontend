const same = (a, b) => String(a ?? '') === String(b ?? '')

export const changedFields = (data, record) =>
  Object.fromEntries(
    Object.entries(data).filter(([key, value]) => {
      if (Array.isArray(value)) {
        return (
          JSON.stringify([...value].sort()) !== JSON.stringify([...(record?.[key] ?? [])].sort())
        )
      }

      if (value && typeof value === 'object') {
        return Object.entries(value).some(([name, item]) => !same(item, record?.[key]?.[name]))
      }

      return !same(value, record?.[key])
    }),
  )
