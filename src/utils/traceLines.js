const traceLines = (settings) =>
  (Array.isArray(settings) ? settings : Object.values(settings ?? {})).filter(
    (item) => item && typeof item === 'object' && 'large' in item,
  )

export default traceLines
