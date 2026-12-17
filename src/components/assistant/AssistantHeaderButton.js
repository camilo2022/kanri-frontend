import { useEffect, useState } from 'react'
import { useSelector } from 'react-redux'
import { CHeaderNav } from '@coreui/react'
import AppTooltip from '@/components/AppTooltip'
import { ASSISTANT_NAME } from './assistant.config'
import AssistantAvatar from './AssistantAvatar'
import { useAssistant } from './AssistantContext'

const FIRST_GREETING_AFTER = 10000
const GREETING_EVERY = 60000
const GREETING_FOR = 4000
const USED_KEY = 'blessi_used'

const wasUsed = () => {
  try {
    return sessionStorage.getItem(USED_KEY) === '1'
  } catch {
    return false
  }
}

const markUsed = () => {
  try {
    sessionStorage.setItem(USED_KEY, '1')
  } catch {
    return
  }
}

const AssistantHeaderButton = () => {
  const kiosk = useSelector((state) => state.kiosk)
  const assistant = useAssistant()
  const [greeting, setGreeting] = useState(false)
  const { open, setOpen, mode, avatarState } = assistant ?? {}
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  const canGreet = !!assistant && !kiosk && !reducedMotion && !open && avatarState === 'idle'

  useEffect(() => {
    if (!canGreet) return undefined
    let hide = 0
    const greet = () => {
      if (wasUsed()) return
      setGreeting(true)
      hide = setTimeout(() => setGreeting(false), GREETING_FOR)
    }
    const first = setTimeout(greet, FIRST_GREETING_AFTER)
    const every = setInterval(greet, GREETING_EVERY)

    return () => {
      clearTimeout(first)
      clearInterval(every)
      clearTimeout(hide)
      setGreeting(false)
    }
  }, [canGreet])

  if (!assistant || kiosk || mode === 'expanded') return null

  return (
    <CHeaderNav className="ms-2">
      <li className="nav-item d-flex align-items-center">
        <AppTooltip content={`Pregúntale a ${ASSISTANT_NAME}`} placement="bottom">
          <button
            type="button"
            className="assistant-head font-inter"
            aria-label={`Pregúntale a ${ASSISTANT_NAME}`}
            onClick={() => {
              markUsed()
              setOpen(!open)
            }}
          >
            <AssistantAvatar
              size={28}
              state={greeting ? 'wave' : avatarState}
              idleWave={false}
              round
              decorative
            />
            <span className="assistant-head-label">{ASSISTANT_NAME}</span>
            {greeting && (
              <span className="assistant-head-bubble font-inter" aria-hidden="true">
                ¡Hablemos!
              </span>
            )}
          </button>
        </AppTooltip>
      </li>
    </CHeaderNav>
  )
}

export default AssistantHeaderButton
