import logoB from 'src/assets/brand/logo-b.png'

const BlessMark = ({ size = 44, white = false, className = '' }) => {
  return (
    <span
      className={`bless-mark${white ? ' bless-mark-white' : ''} ${className}`.trim()}
      style={{ width: size, height: Math.round(size * 0.55) }}
    >
      <img src={logoB} alt="Bless" />
    </span>
  )
}

export default BlessMark
