import * as FaIcons from 'react-icons/fa'

const DEFAULT_COLOR = '#3B82F6'

export const getNotificationIcon = (name) => FaIcons[name] ?? FaIcons.FaBell

export const notificationColorStyle = (color) => ({
  '--notif-color': /^#[0-9A-Fa-f]{6}$/.test(color ?? '') ? color : DEFAULT_COLOR,
})
