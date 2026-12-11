const words = (text) =>
  String(text ?? '')
    .trim()
    .split(/\s+/)
    .filter(Boolean)

const capitalize = (word) => word.charAt(0).toUpperCase() + word.slice(1).toLowerCase()

export const personOf = (user) => user?.employee?.person

export const firstName = (user) => {
  const first = words(personOf(user)?.names)[0]
  return first ? capitalize(first) : ''
}

export const fullName = (user) =>
  [...words(personOf(user)?.names), ...words(personOf(user)?.last_names)]
    .map(capitalize)
    .join(' ') ||
  user?.username ||
  ''

export const positionName = (user) => user?.employee?.position?.name ?? ''

export const userInitials = (user) => {
  const person = personOf(user)
  return `${person?.names?.[0] ?? ''}${person?.last_names?.[0] ?? ''}`.toUpperCase()
}

export const userPhoto = (user) => personOf(user)?.photo?.path ?? null
