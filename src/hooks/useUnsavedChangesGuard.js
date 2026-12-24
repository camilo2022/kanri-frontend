import { useEffect } from 'react'
import { useBlocker } from 'react-router-dom'
import Swal from 'sweetalert2'
import { Toast } from '@/components/Toast'

const useUnsavedChangesGuard = (hasUnsaved, moduleName) => {
  useEffect(() => {
    if (!hasUnsaved) return

    const warn = (event) => {
      event.preventDefault()
      event.returnValue = true
    }

    window.addEventListener('beforeunload', warn)

    return () => window.removeEventListener('beforeunload', warn)
  }, [hasUnsaved])

  const blocker = useBlocker(
    ({ currentLocation, nextLocation }) =>
      hasUnsaved && currentLocation.pathname !== nextLocation.pathname,
  )

  useEffect(() => {
    if (blocker.state !== 'blocked') return

    Swal.fire({
      title: `Salir de ${moduleName}`,
      html: `<div style="font-size:16px;">
              <strong>Atención:</strong> si sales, toda la información no guardada se perderá.
              <br /><br />
              <strong>¿Deseas continuar?</strong>
            </div>`,
      icon: 'warning',
      showCancelButton: true,
      confirmButtonColor: '#3085d6',
      cancelButtonColor: '#d33',
      confirmButtonText: 'Sí, salir',
      cancelButtonText: 'Cancelar',
    }).then((result) => {
      if (result.isConfirmed) {
        blocker.proceed()
        return
      }

      Toast.fire({
        icon: 'info',
        title: 'Acción cancelada',
      })
      blocker.reset()
    })
  }, [blocker, moduleName])
}

export default useUnsavedChangesGuard
