const rulerNumbers = Array.from({ length: 40 }, (_, index) => index * 5)

const screens = {
  401: {
    label: 'SESIÓN NO ACTIVA',
    title: 'Necesitas iniciar sesión',
    text: 'Tu sesión no está activa o ya venció. Vuelve a ingresar para continuar con tu trabajo.',
    homeHref: '/',
  },
  403: {
    label: 'SIN PERMISO',
    title: 'No tienes permiso para entrar aquí',
    text: 'Tu rol no tiene acceso a esta sección. Si crees que deberías tenerlo, pídeselo a quien administra el sistema.',
  },
  404: {
    label: 'PÁGINA NO ENCONTRADA',
    title: 'No encontramos esta página',
    text: 'La dirección no existe o fue movida. Revisa el enlace o vuelve al inicio.',
  },
  408: {
    label: 'TIEMPO AGOTADO',
    title: 'La solicitud tardó demasiado',
    text: 'El servidor no respondió a tiempo. Revisa tu conexión e inténtalo de nuevo.',
  },
  429: {
    label: 'DEMASIADAS SOLICITUDES',
    title: 'Vas muy rápido, espera un momento',
    text: 'Se hicieron muchas solicitudes seguidas. Espera un minuto y recarga la página.',
  },
  500: {
    label: 'ERROR DEL SISTEMA',
    title: 'Algo falló y no fue culpa tuya',
    text: 'El servidor tuvo un problema al procesar tu solicitud. Lo que ya estaba guardado sigue intacto: recarga la página e inténtalo de nuevo.',
  },
}

const ErrorScreen = ({ code }) => {
  const { label, title, text, homeHref = '/dashboard' } = screens[code] ?? screens[500]
  const digits = String(screens[code] ? code : 500)

  return (
    <div className="error-screen">
      <div className="error-ruler error-ruler-top">
        <div className="error-ruler-numbers">
          {rulerNumbers.map((number) => (
            <span key={number}>{number}</span>
          ))}
        </div>
        <div className="error-ruler-marker" />
      </div>

      <div className="error-screen-body">
        <img src="/logo-kanri.png" alt="Kanri" className="error-screen-logo" />
        <div className="error-screen-chip">{label}</div>
        <div className="error-screen-code font-poppins">
          {digits[0]}
          <span>{digits[1]}</span>
          {digits[2]}
        </div>
        <h1 className="error-screen-title font-poppins">{title}</h1>
        <p className="error-screen-text font-inter">{text}</p>
        <div className="error-screen-actions">
          <button
            type="button"
            className="error-screen-button error-screen-button-primary font-poppins"
            onClick={() => window.location.reload()}
          >
            Recargar
          </button>
          <a
            href={homeHref}
            className="error-screen-button error-screen-button-outline font-poppins"
          >
            Ir al inicio
          </a>
        </div>
      </div>

      <div className="error-ruler error-ruler-bottom"></div>
    </div>
  )
}

export default ErrorScreen
