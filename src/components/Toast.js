import Swal from 'sweetalert2'

const toast = Swal.mixin({
  toast: true,
  position: 'top-end',
  customClass: {
    popup: 'colored-toast',
  },
  showConfirmButton: false,
  timer: 3000,
})

let errorScreen = false

export const muteToasts = () => {
  errorScreen = true
  Swal.close()
}

export const Toast = {
  fire: (...options) =>
    errorScreen ? Promise.resolve({ isDismissed: true }) : toast.fire(...options),
}
