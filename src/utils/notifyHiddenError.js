import { Toast } from '@/components/Toast'

const isVisible = (key, visible) =>
  visible.some((name) => key === name || key.startsWith(name.endsWith('.') ? name : `${name}.`))

export const notifyHiddenError = (errors, visible) => {
  const hidden = Object.entries(errors ?? {}).find(([key]) => !isVisible(key, visible))

  if (hidden) {
    Toast.fire({
      icon: 'error',
      title: [].concat(hidden[1])[0],
    })
  }
}
