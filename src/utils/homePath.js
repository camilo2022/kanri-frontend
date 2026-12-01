import { hasPermission } from './permissions'

const can = hasPermission

export const isOperator = (user) =>
  can(user, 'productivity.workstation') && !can(user, 'productivity.store')

export const homePath = (user) => (isOperator(user) ? '/productivity?station=mine' : '/dashboard')
