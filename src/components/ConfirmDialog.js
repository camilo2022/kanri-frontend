import Swal from 'sweetalert2'
import { Toast } from '@/components/Toast'

const listOptions = (button, title, html) => ({
  title: `<span class="font-montserrat fw-bold swal-title-text">${title}</span>`,
  html: `
    <div class="font-inter swal-body-text">
      ${html}<br/>
      <div class="mt-2 swal-emphasis">¿Deseas continuar?</div>
    </div>`,
  icon: 'warning',
  iconColor: '#f0dc2b',
  buttonsStyling: false,
  customClass: {
    confirmButton: `btn ${button} px-4 py-2 mx-2 shadow-sm fw-bold font-poppins text-white`,
    cancelButton: 'btn btn-light px-4 py-2 mx-2 shadow-sm fw-bold font-poppins',
    popup: 'rounded-4 border-0 shadow-lg',
  },
  cancelButtonText: 'No, cancelar',
  reverseButtons: true,
  backdrop: 'rgba(0,0,10,0.4)',
})

const VARIANTS = {
  save: (title, html) => ({
    title,
    html: `<div style="font-size:14px">
            ${html}<br/>
            <strong>¿Deseas continuar?</strong>
          </div>`,
    icon: 'question',
    confirmButtonColor: '#3085d6',
    cancelButtonColor: '#d33',
    cancelButtonText: 'Cancelar',
  }),
  danger: (title, html) => listOptions('btn-danger', title, html),
  success: (title, html) => listOptions('btn-success', title, html),
}

export const confirmAction = async ({ variant = 'save', title, html, confirmText }) => {
  const result = await Swal.fire({
    ...VARIANTS[variant](title, html),
    showCancelButton: true,
    confirmButtonText: confirmText,
  })

  if (!result.isConfirmed) {
    Toast.fire({ icon: 'info', title: 'Acción cancelada' })
  }

  return result.isConfirmed
}
