import { useEffect, useId, useState } from 'react'
import { B_PATH, BELLY_PATH, FACE_PATH } from './blessi.paths'

const VIEW_WIDTH = 1020
const VIEW_HEIGHT = 790
const IDLE_WAVE_EVERY = 7000
const IDLE_WAVE_FOR = 2600
const DECORATIONS_FROM = 120
const SPARKLE = 'M0 -16C2 -4 4 -2 16 0C4 2 2 4 0 16C-2 4 -4 2 -16 0C-4 -2 -2 -4 0 -16Z'

const SPARKS = [
  { x: 250, y: 60, scale: 1.1, fill: '#a5b4fc', delay: '0s' },
  { x: 135, y: 300, scale: 0.75, fill: '#f0c419', delay: '-0.9s' },
  { x: 1075, y: 390, scale: 0.95, fill: '#a5b4fc', delay: '-1.6s' },
  { x: 1040, y: 575, scale: 0.6, fill: '#f0c419', delay: '-0.4s' },
  { x: 470, y: -55, scale: 0.65, fill: '#a5b4fc', delay: '-2.1s' },
  { x: 125, y: 480, scale: 0.5, fill: '#7c5cd6', delay: '-1.2s' },
  { x: 720, y: -75, scale: 0.5, fill: '#f0c419', delay: '-1.9s' },
]

const isChristmas = () => {
  const today = new Date()
  return today.getMonth() === 11 || (today.getMonth() === 0 && today.getDate() <= 6)
}

const FLAKES = [
  { x: 140, r: 7, dur: 9, delay: -1, drift: 26 },
  { x: 260, r: 5, dur: 11, delay: -6, drift: -22 },
  { x: 380, r: 8, dur: 8, delay: -3, drift: 30 },
  { x: 500, r: 5, dur: 12, delay: -9, drift: -18 },
  { x: 610, r: 7, dur: 9.5, delay: -4, drift: 24 },
  { x: 720, r: 5, dur: 10.5, delay: -7, drift: -26 },
  { x: 830, r: 8, dur: 8.5, delay: -2, drift: 20 },
  { x: 940, r: 6, dur: 11.5, delay: -8, drift: -30 },
  { x: 1050, r: 7, dur: 9, delay: -5, drift: 22 },
  { x: 200, r: 4, dur: 13, delay: -10, drift: -16 },
  { x: 440, r: 4, dur: 12.5, delay: -11, drift: 18 },
  { x: 670, r: 4, dur: 13.5, delay: -12, drift: -20 },
  { x: 890, r: 4, dur: 12, delay: -3.5, drift: 16 },
  { x: 1000, r: 5, dur: 10, delay: -6.5, drift: -24 },
]

const Snow = () => (
  <g className="bl-snow" aria-hidden="true">
    {FLAKES.map((flake) => (
      <circle
        key={flake.x}
        className="bl-flake"
        cx={flake.x}
        cy="-110"
        r={flake.r * 2.4}
        style={{
          animationDuration: `${flake.dur}s`,
          animationDelay: `${flake.delay}s`,
          '--drift': `${flake.drift}px`,
        }}
      />
    ))}
  </g>
)

const Decorations = ({ sparks, sparkScale }) => (
  <>
    <ellipse className="bl-shadow" cx="590" cy="655" rx="330" ry="22" fill="#1b1b63" />
    {sparks && isChristmas() && <Snow />}
    {sparks &&
      SPARKS.map((spark) => (
        <g
          key={`${spark.x}-${spark.y}`}
          transform={`translate(${spark.x} ${spark.y}) scale(${spark.scale * sparkScale})`}
        >
          <path
            className="spark"
            d={SPARKLE}
            fill={spark.fill}
            style={{ animationDelay: spark.delay }}
          />
        </g>
      ))}
  </>
)

const Defs = ({ id }) => (
  <defs>
    <path id={`${id}-b`} d={B_PATH} fillRule="evenodd" />
    <linearGradient id={`${id}-grad`} x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stopColor="#4646c8" />
      <stop offset=".45" stopColor="#2a2a95" />
      <stop offset="1" stopColor="#1b1b63" />
    </linearGradient>
    <linearGradient id={`${id}-sheen`} x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stopColor="#ffffff" stopOpacity=".42" />
      <stop offset=".38" stopColor="#ffffff" stopOpacity="0" />
    </linearGradient>
    <linearGradient id={`${id}-face`} x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stopColor="#ffffff" />
      <stop offset="1" stopColor="#dcdcfb" />
    </linearGradient>
    <radialGradient id={`${id}-iris`} cx=".4" cy=".35" r=".7">
      <stop offset="0" stopColor="#7d8bff" />
      <stop offset="1" stopColor="#2f2fb0" />
    </radialGradient>
    <radialGradient id={`${id}-glovegrad`} cx=".35" cy=".3" r=".8">
      <stop offset="0" stopColor="#ffffff" />
      <stop offset="1" stopColor="#d9d9f7" />
    </radialGradient>
    <g id={`${id}-glove`}>
      <ellipse
        cx="0"
        cy="0"
        rx="26"
        ry="23"
        fill={`url(#${id}-glovegrad)`}
        stroke="#24247f"
        strokeWidth="4"
      />
      <ellipse
        cx="-16"
        cy="-15"
        rx="8.5"
        ry="12"
        transform="rotate(-38 -16 -15)"
        fill={`url(#${id}-glovegrad)`}
        stroke="#24247f"
        strokeWidth="4"
      />
      <path
        d="M-4 -10 Q6 -14 14 -6"
        fill="none"
        stroke="#24247f"
        strokeWidth="2.5"
        strokeLinecap="round"
        opacity=".45"
      />
      <ellipse cx="-8" cy="-7" rx="7" ry="4" fill="#ffffff" opacity=".9" />
    </g>
  </defs>
)

const Limb = ({ d }) => (
  <>
    <path d={d} fill="none" stroke="#24247f" strokeWidth="24" strokeLinecap="round" />
    <path
      d={d}
      fill="none"
      stroke="#5252c9"
      strokeWidth="5"
      strokeLinecap="round"
      transform="translate(-1 -5)"
      opacity=".75"
    />
  </>
)

const Arms = ({ id }) => {
  const glove = <use href={`#${id}-glove`} />

  return (
    <>
      <g className="v v-talk" transform="translate(-27 0)">
        <g className="arm">
          <g className="gest gr">
            <Limb d="M840 276 Q915 282 978 318" />
            <g transform="translate(1000 330) rotate(20) scale(1.55)">{glove}</g>
          </g>
        </g>
      </g>
      <g className="v v-talk" transform="translate(-5 0)">
        <g className="arm al">
          <g className="gest gl">
            <Limb d="M640 292 Q572 300 518 332" />
            <g transform="translate(497 344) rotate(-20) scale(1.55) scale(-1 1)">{glove}</g>
          </g>
        </g>
      </g>
      <g className="v v-wave" transform="translate(-27 0)">
        <g className="arm">
          <Limb d="M840 276 Q955 262 1018 192" />
          <g transform="translate(1030 160)">
            <g className="hand-wave">
              <g transform="rotate(-25) scale(1.6)">{glove}</g>
            </g>
          </g>
        </g>
      </g>
      <g className="v v-listen" transform="translate(-27 0)">
        <g className="arm">
          <Limb d="M840 276 Q995 285 1026 200" />
          <g transform="translate(1030 170) rotate(-105) scale(1.55)">{glove}</g>
        </g>
      </g>
    </>
  )
}

const ThinkingArm = ({ id }) => (
  <g className="v v-think" transform="translate(-5 0)">
    <g className="arm">
      <Limb d="M640 292 Q700 310 742 262" />
      <g transform="translate(758 246) rotate(-62) scale(1.55) scale(-1 1)">
        <use href={`#${id}-glove`} />
      </g>
    </g>
  </g>
)

const Eye = ({ x, y, id }) => (
  <g className="eye">
    <ellipse cx={x} cy={y} rx="27" ry="35" fill="#ffffff" stroke="#15154f" strokeWidth="4.5" />
    <g className="iris">
      <circle cx={x} cy={y + 4} r="16" fill={`url(#${id}-iris)`} />
      <circle cx={x} cy={y + 4} r="7.5" fill="#0b0b2e" />
      <circle cx={x - 5} cy={y - 2} r="4.6" fill="#ffffff" />
      <circle cx={x + 5} cy={y + 10} r="2" fill="#ffffff" opacity=".8" />
    </g>
  </g>
)

const Brow = ({ className, d }) => (
  <g className={`brow ${className}`}>
    <path d={d} fill="none" stroke="#ffffff" strokeWidth="13" strokeLinecap="round" />
    <path d={d} fill="none" stroke="#15154f" strokeWidth="7" strokeLinecap="round" />
  </g>
)

const MouthLine = ({ d }) => (
  <>
    <path d={d} fill="none" stroke="#ffffff" strokeWidth="12" strokeLinecap="round" />
    <path d={d} fill="none" stroke="#15154f" strokeWidth="6" strokeLinecap="round" />
  </>
)

const Face = ({ id }) => (
  <g transform="translate(783.2 112) scale(1.55) translate(-830 -112)">
    <g className="eyes">
      <g transform="rotate(-8 828 108)">
        <Eye x={800} y={112} id={id} />
        <Eye x={857} y={106} id={id} />
      </g>
    </g>
    <g className="brows">
      <Brow className="brow-l" d="M774 64 Q798 50 822 58" />
      <Brow className="brow-r" d="M836 56 Q860 42 884 50" />
    </g>
    <g className="v-smile">
      <MouthLine d="M808 160 Q830 178 854 154" />
    </g>
    <g className="v v-talk">
      <g className="mouth-open">
        <ellipse
          cx="831"
          cy="163"
          rx="15"
          ry="13"
          fill="#15154f"
          stroke="#ffffff"
          strokeWidth="4"
        />
        <ellipse cx="831" cy="169" rx="8" ry="4.5" fill="#ff7aa8" />
      </g>
    </g>
    <g className="v v-think">
      <MouthLine d="M814 164 Q822 158 831 162 Q840 166 848 159" />
    </g>
    <ellipse
      className="v v-listen"
      cx="831"
      cy="162"
      rx="8"
      ry="9.5"
      fill="#15154f"
      stroke="#ffffff"
      strokeWidth="4"
    />
  </g>
)

const Letter = ({ id, withFace = true }) => (
  <>
    <path className="bl-belly" d={BELLY_PATH} fill="#eeeefc" />
    <path className="bl-face" d={FACE_PATH} fill={`url(#${id}-face)`} />
    <use className="bl-b-deep" href={`#${id}-b`} transform="translate(8 11)" fill="#12124a" />
    <use className="bl-b-edge" href={`#${id}-b`} transform="translate(4 5.5)" fill="#1a1a5e" />
    <use className="bl-b-main" href={`#${id}-b`} fill={`url(#${id}-grad)`} />
    <use href={`#${id}-b`} fill={`url(#${id}-sheen)`} />
    {withFace && <Face id={id} />}
  </>
)

const Reactions = () => (
  <g transform="translate(-27 0)">
    <g className="v v-think">
      <circle className="dot" cx="1012" cy="34" r="6" fill="#a5b4fc" />
      <circle
        className="dot"
        cx="1042"
        cy="2"
        r="9"
        fill="#a5b4fc"
        style={{ animationDelay: '.2s' }}
      />
      <circle
        className="dot"
        cx="1082"
        cy="-40"
        r="13"
        fill="#a5b4fc"
        style={{ animationDelay: '.4s' }}
      />
    </g>
    <g className="v v-listen" fill="none" stroke="#7c5cd6" strokeWidth="5" strokeLinecap="round">
      <path className="wv" d="M1080 146 Q1070 170 1080 194" />
      <path className="wv" d="M1102 134 Q1088 170 1102 206" style={{ animationDelay: '.35s' }} />
      <path className="wv" d="M1124 122 Q1106 170 1124 218" style={{ animationDelay: '.7s' }} />
    </g>
  </g>
)

const useIdleWave = (state, enabled) => {
  const [waving, setWaving] = useState(false)

  useEffect(() => {
    if (state !== 'idle' || !enabled) return undefined
    let stop = 0
    const every = setInterval(() => {
      setWaving(true)
      stop = setTimeout(() => setWaving(false), IDLE_WAVE_FOR)
    }, IDLE_WAVE_EVERY)
    return () => {
      clearInterval(every)
      clearTimeout(stop)
      setWaving(false)
    }
  }, [state, enabled])

  return waving
}

const ROUND = { x: 840, y: 170, r: 270 }
const ROUND_VIEW = `${ROUND.x - ROUND.r} ${ROUND.y - ROUND.r} ${ROUND.r * 2} ${ROUND.r * 2}`

const SantaHat = ({ compact = false }) => (
  <g className="bl-hat" transform="translate(736 -8) scale(-1.1 1.1) rotate(9)">
    <path
      d="M-78 -8 C-76 -78 -26 -132 38 -126 C82 -122 112 -98 110 -66 C98 -80 74 -80 62 -62 C52 -46 54 -26 58 -8 Z"
      fill="#a81c2e"
      stroke="#6e0e1c"
      strokeWidth="4"
      strokeLinejoin="round"
    />
    {!compact && (
      <path
        d="M-52 -20 C-50 -64 -26 -98 8 -110 C-10 -80 -8 -48 2 -16 Z"
        fill="#d13d52"
        opacity=".5"
      />
    )}
    <circle cx="110" cy="-60" r="26" fill="#ffffff" stroke="#d9dbf2" strokeWidth="4" />
    <path
      d="M-96 -6 C-96 -24 -78 -30 -50 -28 L52 -28 C82 -30 96 -24 96 -6 C96 12 82 20 52 18 L-50 18 C-78 20 -96 12 -96 -6 Z"
      fill="#ffffff"
      stroke="#d9dbf2"
      strokeWidth="4"
      strokeLinejoin="round"
    />
  </g>
)

const Character = ({ id }) => (
  <g className="bl-body">
    <g className="tilt">
      <Letter id={id} withFace={false} />
      {isChristmas() && <SantaHat />}
      <Face id={id} />
      <Arms id={id} />
      <ThinkingArm id={id} />
      <Reactions />
    </g>
  </g>
)

const RoundCharacter = ({ id, compact }) => (
  <>
    <defs>
      <clipPath id={`${id}-clip`}>
        <circle cx={ROUND.x} cy={ROUND.y} r={ROUND.r} />
      </clipPath>
    </defs>
    <circle cx={ROUND.x} cy={ROUND.y} r={ROUND.r} fill="#ffffff" />
    <g clipPath={`url(#${id}-clip)`}>
      <g className="bl-body">
        <g className="tilt">
          <Letter id={id} withFace={!isChristmas()} />
        </g>
      </g>
    </g>
    <g className="bl-body">
      <g className="tilt">
        {isChristmas() && <SantaHat compact={compact} />}
        {isChristmas() && <Face id={id} />}
        <Arms id={id} />
        <ThinkingArm id={id} />
        <Reactions />
      </g>
    </g>
  </>
)

const AssistantAvatar = ({
  state = 'idle',
  size = 64,
  idleWave = true,
  round = false,
  decorations,
  sparkScale = 1,
  className = '',
  title = 'Blessi',
  decorative = false,
}) => {
  const id = `bl${useId().replace(/:/g, '')}`
  const waving = useIdleWave(state, idleWave)
  const mode = waving ? 'wave' : state
  const showSparks = !round && (decorations ?? size >= DECORATIONS_FROM)
  const height = round ? size : Math.round((size * VIEW_HEIGHT) / VIEW_WIDTH)

  return (
    <span
      className={`bl m-${mode}${round ? ' is-round' : ''} ${className}`.trim()}
      style={{ width: size, height }}
    >
      <svg
        xmlns="http://www.w3.org/2000/svg"
        viewBox={round ? ROUND_VIEW : `90 -100 ${VIEW_WIDTH} ${VIEW_HEIGHT}`}
        role={decorative ? undefined : 'img'}
        aria-label={decorative ? undefined : title}
        aria-hidden={decorative ? 'true' : undefined}
        style={{ overflow: 'visible' }}
      >
        <Defs id={id} />
        {round ? (
          <RoundCharacter id={id} compact={size < 28} />
        ) : (
          <>
            <Decorations sparks={showSparks} sparkScale={sparkScale} />
            <Character id={id} />
          </>
        )}
      </svg>
    </span>
  )
}

export default AssistantAvatar
