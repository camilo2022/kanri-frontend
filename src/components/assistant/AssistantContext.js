import { playReplySound, playSendSound } from '@/utils/chatSound'
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import AssistantChatService from '@/services/assistant-chat.service'
import { actionsOf, replaceAction } from '@/utils/assistantAction'
import {
  DEFAULT_MODEL,
  FREE_ROUTE_FALLBACK,
  SESSION_KEY,
  SUGGESTION_CARDS,
} from './assistant.config'
import useTextToSpeech from './hooks/useTextToSpeech'

const EXPANDED_PATH = '/assistant'
const WAVE_ON_OPEN = 2600
const RUN_KEY = `${SESSION_KEY}.run`
const RUN_MAX_AGE_MS = 300000

const AssistantContext = createContext(null)

const readSession = () => {
  try {
    return JSON.parse(sessionStorage.getItem(SESSION_KEY)) || {}
  } catch {
    return {}
  }
}

const writeSession = (value) => {
  try {
    sessionStorage.setItem(SESSION_KEY, JSON.stringify(value))
  } catch {
    return
  }
}

const readRun = () => {
  try {
    const run = JSON.parse(sessionStorage.getItem(RUN_KEY))
    return run && Date.now() - run.startedAt < RUN_MAX_AGE_MS ? run : null
  } catch {
    return null
  }
}

const writeRun = (run) => {
  try {
    sessionStorage.setItem(RUN_KEY, JSON.stringify({ ...run, startedAt: Date.now() }))
  } catch {
    return
  }
}

const clearRun = () => {
  try {
    sessionStorage.removeItem(RUN_KEY)
  } catch {
    return
  }
}

export const AssistantProvider = ({ children }) => {
  const navigate = useNavigate()
  const location = useLocation()
  const saved = useRef(readSession()).current
  const returnPath = useRef(FREE_ROUTE_FALLBACK)
  const openTimer = useRef(null)
  const [open, setOpenState] = useState(false)
  const [opening, setOpening] = useState(false)
  const [micActive, setMicActive] = useState(false)
  const { speakingId, stop: stopSpeaking } = useTextToSpeech()
  const pendingRun = useRef(readRun())
  const resumed = useRef(false)
  const activeRun = useRef(null)
  const stopRequested = useRef(false)
  const [draft, setDraft] = useState(null)
  const [olderPage, setOlderPage] = useState(null)
  const [loadingOlder, setLoadingOlder] = useState(false)
  const [conversationId, setConversationId] = useState(saved.conversationId ?? null)
  const [messages, setMessages] = useState(saved.messages ?? [])
  const [status, setStatus] = useState('idle')
  const [queued, setQueued] = useState(false)
  const [conversations, setConversations] = useState([])
  const [usage, setUsage] = useState({ used: 0, limit: 0 })
  const [model, setModel] = useState(DEFAULT_MODEL)
  const [suggestions, setSuggestions] = useState(SUGGESTION_CARDS)

  const mode = location.pathname === EXPANDED_PATH ? 'expanded' : 'panel'

  const setOpen = useCallback((value) => {
    setOpenState(value)
    clearTimeout(openTimer.current)
    setOpening(value)
    if (value) openTimer.current = setTimeout(() => setOpening(false), WAVE_ON_OPEN)
  }, [])

  useEffect(() => () => clearTimeout(openTimer.current), [])

  let avatarState = 'idle'
  if (status === 'thinking' || status === 'error') avatarState = 'think'
  else if (micActive) avatarState = 'listen'
  else if (speakingId) avatarState = 'talk'
  else if (opening) avatarState = 'wave'

  useEffect(() => {
    writeSession({
      conversationId,
      messages: messages.map(({ retryFiles, attachments, ...message }) => ({
        ...message,
        attachments: attachments?.map(({ name, kind }) => ({ name, kind })),
      })),
    })
  }, [conversationId, messages])

  const refreshConversations = useCallback(async () => {
    setConversations(await AssistantChatService.listConversations())
  }, [])

  const refreshSuggestions = useCallback(async () => {
    const loaded = await AssistantChatService.getSuggestions()
    if (loaded?.length) setSuggestions(loaded)
  }, [])

  useEffect(() => {
    refreshConversations()
    refreshSuggestions()
    AssistantChatService.getUsage().then(setUsage)
  }, [refreshConversations, refreshSuggestions])

  useEffect(() => {
    if (!saved.conversationId || pendingRun.current) return
    AssistantChatService.getConversation(saved.conversationId)
      .then((conversation) => {
        setMessages(conversation.messages)
        setOlderPage(conversation.page > 1 ? conversation.page - 1 : null)
      })
      .catch(() => {})
  }, [saved.conversationId])

  const receive = useCallback(
    (response) => {
      clearRun()
      setQueued(false)
      if (response.cancelled) {
        setStatus('idle')
        refreshConversations()
        return
      }
      if (response.message.type !== 'error') playReplySound()
      setMessages((current) => [...current, response.message])
      if (response.conversationId) setConversationId(response.conversationId)
      if (response.usage) setUsage(response.usage)
      setStatus(response.message.type === 'error' ? 'error' : 'idle')
      refreshConversations()
    },
    [refreshConversations],
  )

  useEffect(() => {
    if (resumed.current || !pendingRun.current) return
    resumed.current = true
    activeRun.current = { runId: pendingRun.current.runId, userMessageId: null, text: '' }
    setStatus('thinking')
    AssistantChatService.resumeRun(pendingRun.current, (runStatus) =>
      setQueued(runStatus === 'queued'),
    ).then(receive)
  }, [receive])

  useEffect(() => {
    if (!open && mode !== 'expanded') stopSpeaking()
  }, [open, mode, stopSpeaking])

  useEffect(() => {
    window.addEventListener('pagehide', stopSpeaking)
    return () => {
      window.removeEventListener('pagehide', stopSpeaking)
      stopSpeaking()
    }
  }, [stopSpeaking])

  const deliver = async (
    id,
    text,
    files = [],
    context = null,
    clarificationReply = false,
    userMessageId = null,
    clarificationAnswers = null,
  ) => {
    const attempt = { runId: null, userMessageId, text, files, clarificationReply }
    activeRun.current = attempt
    stopRequested.current = false
    setStatus('thinking')
    const { result } = AssistantChatService.sendMessage(
      id,
      text,
      model,
      files,
      context,
      clarificationReply,
      (runStatus) => setQueued(runStatus === 'queued'),
      ({ conversationId: queuedConversation, runId, channel }) => {
        setConversationId(queuedConversation)
        writeRun({ runId, channel, conversationId: queuedConversation, text })
        attempt.runId = runId
        if (stopRequested.current) AssistantChatService.cancelRun(runId)
      },
      clarificationAnswers,
    )
    const response = await result
    activeRun.current = null
    if (response.cancelled) restore(attempt)
    receive(response)
  }

  const restore = ({ userMessageId, text, files, clarificationReply }) => {
    if (userMessageId) {
      setMessages((current) => current.filter((message) => message.id !== userMessageId))
    }
    if (!clarificationReply) setDraft({ text, files, nonce: Date.now() })
  }

  const stop = async () => {
    if (status !== 'thinking') return
    stopRequested.current = true
    const run = activeRun.current
    if (!run?.runId) return
    if ((await AssistantChatService.cancelRun(run.runId)) === null) stopRequested.current = false
  }

  const loadOlder = async () => {
    if (!olderPage || loadingOlder || !conversationId) return
    setLoadingOlder(true)
    try {
      const older = await AssistantChatService.getConversation(conversationId, olderPage)
      setMessages((current) => [...older.messages, ...current])
      setOlderPage(older.page > 1 ? older.page - 1 : null)
    } catch {
      setOlderPage(olderPage)
    } finally {
      setLoadingOlder(false)
    }
  }

  const closeFlows = (list, state = 'discarded') =>
    list.map((message) =>
      message.type === 'questions' && message.state === 'active' ? { ...message, state } : message,
    )

  const openFlow = (card) => {
    if (status === 'thinking') return
    setMessages((current) => [
      ...closeFlows(current),
      {
        id: `q-${Date.now()}`,
        role: 'assistant',
        type: 'questions',
        text: card.flow.intro,
        title: card.title,
        flow: card.flow,
        state: 'active',
        createdAt: new Date().toISOString(),
      },
    ])
  }

  const discardFlow = (messageId) =>
    setMessages((current) =>
      current.map((message) =>
        message.id === messageId && message.state === 'active'
          ? { ...message, state: 'discarded' }
          : message,
      ),
    )

  const answerFlow = async (messageId, { question, context, summary, answers }) => {
    if (status === 'thinking') return
    playSendSound()
    const userMessageId = `u-${Date.now()}`
    setMessages((current) => [
      ...current.map((message) =>
        message.id === messageId
          ? { ...message, state: 'answered', summary, ...(answers ? { answers } : {}) }
          : message,
      ),
      {
        id: userMessageId,
        role: 'user',
        type: 'text',
        text: question,
        createdAt: new Date().toISOString(),
        ...(answers ? { clarificationAnswers: answers, hidden: true } : {}),
      },
    ])
    const source = messages.find((message) => message.id === messageId)
    await deliver(
      conversationId,
      question,
      [],
      context,
      !!source?.clarification,
      userMessageId,
      source?.clarification ? answers : null,
    )
  }

  const send = async (text, images = [], context = null) => {
    const clean = text.trim()
    if ((!clean && !images.length) || status === 'thinking') return
    playSendSound()
    const userMessageId = `u-${Date.now()}`
    setMessages((current) => [
      ...closeFlows(current),
      {
        id: userMessageId,
        role: 'user',
        type: 'text',
        text: clean,
        createdAt: new Date().toISOString(),
        attachments: images.map(({ name, size, url, kind }) => ({ name, size, url, kind })),
      },
    ])
    await deliver(
      conversationId,
      clean,
      images.map(({ file, kind }) => ({ file, kind })),
      context,
      false,
      userMessageId,
    )
  }

  const retry = async (messageId, text, files = [], context = null, clarificationReply = false) => {
    if (status === 'thinking') return
    const original = [...messages]
      .reverse()
      .find((message) => message.role === 'user' && message.text === text)
    setMessages((current) => current.filter((message) => message.id !== messageId))
    await deliver(
      conversationId,
      text,
      files,
      context,
      clarificationReply,
      original?.id ?? null,
      clarificationReply ? (original?.clarificationAnswers ?? null) : null,
    )
  }

  const selectConversation = async (id) => {
    if (status === 'thinking') return
    try {
      const conversation = await AssistantChatService.getConversation(id)
      stopSpeaking()
      setConversationId(conversation.id)
      setMessages(conversation.messages)
      setOlderPage(conversation.page > 1 ? conversation.page - 1 : null)
      setStatus('idle')
    } catch {
      refreshConversations()
    }
  }

  const resolveAction = async (messageId, mode, body) => {
    const result = await AssistantChatService.resolveAction(messageId, mode, body)
    if (result.action) {
      setMessages((current) =>
        current.map((message) => {
          if (message.messageId !== messageId) return message
          const actions = replaceAction(actionsOf(message), result.action)
          return { ...message, actions, action: actions[0] ?? result.action }
        }),
      )
    }
    return result
  }

  const loadTable = useCallback(
    (messageId, index) => AssistantChatService.getTable(messageId, index),
    [],
  )

  const newConversation = async () => {
    if (status === 'thinking') return
    stopSpeaking()
    setConversationId(null)
    setMessages([])
    setOlderPage(null)
    setModel(DEFAULT_MODEL)
    setStatus('idle')
    refreshSuggestions()
  }

  const removeConversation = async (id) => {
    const result = await AssistantChatService.deleteConversation(id)
    if (result.error) return result.error
    setConversations((current) => current.filter((conversation) => conversation.id !== id))
    if (id === conversationId) newConversation()
    return null
  }

  const expand = () => {
    returnPath.current = location.pathname
    setOpen(false)
    navigate(EXPANDED_PATH)
  }

  const collapse = () => {
    navigate(returnPath.current)
    setOpen(true)
  }

  const value = useMemo(
    () => ({
      open,
      setOpen,
      mode,
      conversationId,
      messages,
      status,
      queued,
      hasOlder: olderPage !== null,
      loadingOlder,
      loadOlder,
      avatarState,
      setMicActive,
      conversations,
      usage,
      model,
      setModel,
      suggestions,
      draft,
      send,
      stop,
      retry,
      openFlow,
      answerFlow,
      discardFlow,
      resolveAction,
      selectConversation,
      newConversation,
      removeConversation,
      loadTable,
      expand,
      collapse,
    }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [
      open,
      mode,
      conversationId,
      messages,
      status,
      queued,
      olderPage,
      loadingOlder,
      avatarState,
      conversations,
      usage,
      model,
      suggestions,
      draft,
      location.pathname,
    ],
  )

  return <AssistantContext.Provider value={value}>{children}</AssistantContext.Provider>
}

export const useAssistant = () => useContext(AssistantContext)
