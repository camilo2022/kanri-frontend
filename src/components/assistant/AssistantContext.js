import { playReplySound, playSendSound } from '@/utils/chatSound'
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import AssistantChatService from '@/services/assistant-chat.service'
import {
  DEFAULT_MODEL,
  FREE_ROUTE_FALLBACK,
  MODEL_KEY,
  MODEL_OPTIONS,
  SESSION_KEY,
  SUGGESTION_CARDS,
} from './assistant.config'
import useTextToSpeech from './hooks/useTextToSpeech'

const EXPANDED_PATH = '/assistant'
const WAVE_ON_OPEN = 2600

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

const readModel = () => {
  try {
    const saved = localStorage.getItem(MODEL_KEY)
    return MODEL_OPTIONS.some((option) => option.id === saved) ? saved : DEFAULT_MODEL
  } catch {
    return DEFAULT_MODEL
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
  const { speakingId } = useTextToSpeech()
  const [conversationId, setConversationId] = useState(saved.conversationId ?? null)
  const [messages, setMessages] = useState(saved.messages ?? [])
  const [status, setStatus] = useState('idle')
  const [conversations, setConversations] = useState([])
  const [usage, setUsage] = useState({ used: 0, limit: 0 })
  const [model, setModelState] = useState(readModel)
  const [suggestions, setSuggestions] = useState(SUGGESTION_CARDS)

  const setModel = useCallback((value) => {
    setModelState(value)
    try {
      localStorage.setItem(MODEL_KEY, value)
    } catch {
      return
    }
  }, [])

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
    if (!saved.conversationId) return
    AssistantChatService.getConversation(saved.conversationId)
      .then((conversation) => setMessages(conversation.messages))
      .catch(() => {})
  }, [saved.conversationId])

  const deliver = async (id, text, files = [], context = null, clarificationReply = false) => {
    setStatus('thinking')
    const { result } = AssistantChatService.sendMessage(
      id,
      text,
      model,
      files,
      context,
      clarificationReply,
    )
    const response = await result
    if (response.message.type !== 'error') playReplySound()
    setMessages((current) => [...current, response.message])
    if (response.conversationId) setConversationId(response.conversationId)
    if (response.usage) setUsage(response.usage)
    setStatus(response.message.type === 'error' ? 'error' : 'idle')
    refreshConversations()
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

  const answerFlow = async (messageId, { question, context, summary }) => {
    if (status === 'thinking') return
    playSendSound()
    setMessages((current) => [
      ...current.map((message) =>
        message.id === messageId ? { ...message, state: 'answered', summary } : message,
      ),
      {
        id: `u-${Date.now()}`,
        role: 'user',
        type: 'text',
        text: question,
        createdAt: new Date().toISOString(),
      },
    ])
    const source = messages.find((message) => message.id === messageId)
    await deliver(conversationId, question, [], context, !!source?.clarification)
  }

  const send = async (text, images = [], context = null) => {
    const clean = text.trim()
    if ((!clean && !images.length) || status === 'thinking') return
    playSendSound()
    setMessages((current) => [
      ...closeFlows(current),
      {
        id: `u-${Date.now()}`,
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
    )
  }

  const retry = async (messageId, text, files = [], context = null, clarificationReply = false) => {
    if (status === 'thinking') return
    setMessages((current) => current.filter((message) => message.id !== messageId))
    await deliver(conversationId, text, files, context, clarificationReply)
  }

  const selectConversation = async (id) => {
    if (status === 'thinking') return
    try {
      const conversation = await AssistantChatService.getConversation(id)
      setConversationId(conversation.id)
      setMessages(conversation.messages)
      setStatus('idle')
    } catch {
      refreshConversations()
    }
  }

  const loadTable = useCallback(
    (messageId, index) => AssistantChatService.getTable(messageId, index),
    [],
  )

  const newConversation = async () => {
    if (status === 'thinking') return
    setConversationId(null)
    setMessages([])
    setStatus('idle')
    refreshSuggestions()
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
      avatarState,
      setMicActive,
      conversations,
      usage,
      model,
      setModel,
      suggestions,
      send,
      retry,
      openFlow,
      answerFlow,
      discardFlow,
      selectConversation,
      newConversation,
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
      avatarState,
      conversations,
      usage,
      model,
      suggestions,
      location.pathname,
    ],
  )

  return <AssistantContext.Provider value={value}>{children}</AssistantContext.Provider>
}

export const useAssistant = () => useContext(AssistantContext)
