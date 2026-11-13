const can = (user, permission) => !!user?.permissions?.some((item) => item.name === permission)

export const isOperator = (user) =>
  can(user, 'productivity.workstation') && !can(user, 'productivity.store')

export const homePath = (user) => (isOperator(user) ? '/productivity?station=mine' : '/dashboard')
