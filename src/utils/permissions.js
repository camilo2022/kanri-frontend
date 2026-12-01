export const userPermissions = (user) => (user?.roles ?? []).flatMap((role) => role.permissions ?? [])

export const hasPermission = (user, name) =>
  userPermissions(user).some((permission) => permission.name === name)
