export const efficiencyLevel = (efficiency) => {
  const value = Number(efficiency) || 0
  if (value <= 0) return 'zero'
  if (value > 100) return 'super'
  if (value >= 90) return 'high'
  if (value >= 70) return 'medium'
  return 'low'
}

const faces = {
  super: {
    fill: '#2f7cf6',
    dark: '#1546b3',
    brows: ['M19 19 Q29 8 40 16', 'M60 16 Q71 8 81 19'],
    mouth: 'M30 64 Q50 94 70 64 Z',
    mouthFill: true,
  },
  high: {
    fill: '#7cc242',
    dark: '#4a8f22',
    brows: ['M20 27 Q29 19 39 25', 'M61 25 Q71 19 80 27'],
    mouth: 'M30 70 Q50 89 70 70',
  },
  medium: {
    fill: '#fbbf24',
    dark: '#b7860c',
    brows: ['M19 26 H40', 'M60 26 H81'],
    mouth: 'M35 72 H65',
  },
  low: {
    fill: '#e02a2a',
    dark: '#951212',
    brows: ['M21 19 L41 29', 'M59 29 L79 19'],
    mouth: 'M32 79 Q50 63 68 79',
  },
  zero: {
    fill: '#8f74df',
    dark: '#6247c4',
    brows: ['M22 23 Q30 16 39 21', 'M61 21 Q70 16 78 23'],
    mouth: 'M44 74 H56',
  },
}

export const efficiencyMessages = {
  super: '¡Wow! ¡Súper eficientes!',
  high: '¡Excelente trabajo!',
  medium: '¡Bien! Se puede un poco más',
  low: 'Hay que mejorar el ritmo',
  zero: 'Aún no hay eficiencia',
}

const EfficiencyFace = ({ level }) => {
  const face = faces[level]

  return (
    <svg viewBox="-10 -10 120 120" className={`ws-face ws-face-${level}`} aria-hidden="true">
      {(level === 'high' || level === 'super') && (
        <g fill="#fff">
          <path
            className="ws-face-spark ws-face-spark-1"
            d="M2 14 L5 21 L12 24 L5 27 L2 34 L-1 27 L-8 24 L-1 21 Z"
          />
          <path
            className="ws-face-spark ws-face-spark-2"
            d="M98 2 L100 7 L105 9 L100 11 L98 16 L96 11 L91 9 L96 7 Z"
          />
          <path
            className="ws-face-spark ws-face-spark-3"
            d="M100 78 L103 85 L110 88 L103 91 L100 98 L97 91 L90 88 L97 85 Z"
          />
        </g>
      )}
      <g className="ws-face-head">
        <circle cx="50" cy="50" r="47" fill={face.fill} stroke="#fff" strokeWidth="4" />
        {[33, 67].map((x) => (
          <g key={x} className="ws-face-eye">
            <circle cx={x} cy="46" r="13" fill="#fff" />
            <circle cx={x + 1} cy="45" r="7.5" fill="#141a2e" />
            <circle cx={x + 3.5} cy="42" r="2.5" fill="#fff" />
          </g>
        ))}
        {face.brows.map((d, index) => (
          <path
            key={d}
            d={d}
            className={`ws-face-brow ws-face-brow-${index ? 'right' : 'left'}`}
            fill="none"
            stroke={face.dark}
            strokeWidth={level === 'medium' ? 6 : 5}
            strokeLinecap="round"
          />
        ))}
        <path
          d={face.mouth}
          className="ws-face-mouth"
          fill={face.mouthFill ? face.dark : 'none'}
          stroke={face.dark}
          strokeWidth="5"
          strokeLinecap="round"
        />
      </g>
    </svg>
  )
}

export default EfficiencyFace
