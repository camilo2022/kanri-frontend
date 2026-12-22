export const withCurrentOption = (options, current, label = 'name') =>
  current?.id && !options.some((option) => String(option.value) === String(current.id))
    ? [...options, { label: current[label], value: current.id }]
    : options
