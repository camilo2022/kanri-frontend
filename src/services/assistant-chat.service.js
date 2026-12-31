import api from '../API/api'
import { getConfig } from '../axiosConfig'
import { pairAnswers } from '../utils/assistantAnswers'
import { connectEcho } from '../utils/echo'

const POLL_MS = 2000
const GIVE_UP_MS = 180000
const MAX_WAIT_MS = 300000
const REPLY_EVENT = '.assistant.reply'
const EMPTY_REPLY =
  'Perdón, no puedo contestar esa pregunta o no tengo esa información. Intenta decirlo de otra forma.'

const failureMessage = (error) =>
  error.response?.data?.errors?.message?.[0] ??
  Object.values(error.response?.data?.errors ?? {}).flat()[0] ??
  error.response?.data?.message ??
  'No pude obtener la respuesta en este momento.'

const lines = (items) =>
  `Respondo tus preguntas:\n${items.map(({ question, index }) => `- ${question.question} {q${index}}`).join('\n')}`

const toFlow = (clarification) => {
  const items = clarification.questions.map((question, index) => ({ question, index }))
  const conditional = items.find(({ question }) => question.only_if)

  return {
    intro: clarification.intro,
    template: lines(items),
    // Una pregunta que solo sale si se eligió cierta opción: sin esa opción, su línea no va en lo que se responde
    variants: conditional
      ? [
          {
            if: {
              key: `q${conditional.question.only_if.question}`,
              not: String(conditional.question.only_if.option),
            },
            template: lines(items.filter((item) => !item.question.only_if)),
          },
        ]
      : [],
    steps: clarification.questions.map((question, index) => ({
      key: `q${index}`,
      ...(question.only_if
        ? {
            visible_if: {
              key: `q${question.only_if.question}`,
              value: String(question.only_if.option),
            },
          }
        : {}),
      type: 'choice',
      chip: question.chip,
      label: question.chip,
      question: question.question,
      multiple: question.multiple,
      default: question.multiple ? [String(question.default)] : String(question.default),
      options: question.options.map((option, position) => ({
        value: String(position),
        label: option.label,
        text: option.label,
        description: option.description ?? undefined,
        recommended: position === question.default,
      })),
    })),
  }
}

const toQuestions = (clarification, base) => ({
  ...base,
  type: 'questions',
  clarification: true,
  title: 'Aclaración',
  flow: toFlow(clarification),
  state: 'active',
})

const toUsage = (usage) => (usage ? { used: usage.used, limit: usage.limit } : null)

const toLinks = (links) =>
  (links ?? []).map((link) => ({
    type: link.type,
    kind: link.kind,
    label: link.label,
    reference: link.reference,
    fileName: link.file_name,
    url: link.url,
    error: link.error,
  }))

const resetLabel = (value) =>
  new Date(value).toLocaleString('es-CO', { weekday: 'long', hour: 'numeric', minute: '2-digit' })

const waiters = new Map()

const waitForRun = (runId, channelName, onProgress) =>
  new Promise((resolve) => {
    let done = false
    const startedAt = Date.now()
    let runningSince = null
    let lastStatus = null
    const echo = connectEcho()
    const channel = echo ? echo.private(channelName) : null
    let poll = null

    const finish = (run) => {
      if (done) return
      done = true
      waiters.delete(runId)
      clearInterval(poll)
      channel?.stopListening(REPLY_EVENT, onEvent)
      resolve(run)
    }

    waiters.set(runId, finish)

    const giveUp = () =>
      finish({
        status: 'failed',
        error: { message: 'Blessi tardó demasiado en responder. Intenta de nuevo.' },
      })

    const fetchRun = async () => {
      const now = Date.now()
      if (now - startedAt > MAX_WAIT_MS || (runningSince && now - runningSince > GIVE_UP_MS)) {
        return giveUp()
      }

      try {
        const response = await api.get(`/assistant/chat/runs/${runId}`, getConfig())
        const run = response.data.data
        if (['done', 'failed', 'cancelled'].includes(run.status)) return finish(run)
        if (run.status === 'running' && !runningSince) runningSince = Date.now()
        if (run.status !== lastStatus) {
          lastStatus = run.status
          onProgress?.(run.status)
        }
      } catch (error) {
        if (error.response?.status === 404) {
          finish({ status: 'failed', error: { message: failureMessage(error) } })
        }
      }
    }

    function onEvent(event) {
      if (event.run_id === runId) fetchRun()
    }

    channel?.listen(REPLY_EVENT, onEvent)
    poll = setInterval(fetchRun, POLL_MS)
  })

const buildBody = (
  conversationId,
  text,
  model,
  files,
  context,
  clarificationReply,
  clarificationAnswers,
) => {
  if (!files.length) {
    return {
      conversation_id: conversationId == null ? null : String(conversationId),
      message: text,
      model: model ?? null,
      ...(context ? { context } : {}),
      ...(clarificationReply ? { clarification_reply: true } : {}),
      ...(clarificationAnswers ? { clarification_answers: clarificationAnswers } : {}),
    }
  }

  const body = new FormData()
  if (conversationId != null) body.append('conversation_id', String(conversationId))
  if (text) body.append('message', text)
  if (model) body.append('model', model)
  if (context) body.append('context', context)
  if (clarificationReply) body.append('clarification_reply', '1')
  if (clarificationAnswers)
    body.append('clarification_answers', JSON.stringify(clarificationAnswers))
  files.forEach(({ file, kind }) =>
    body.append(kind === 'image' ? 'images[]' : 'files[]', file, file.name),
  )
  return body
}

const toRunResult = (run, conversationId, errorMessage) => {
  if (run.status === 'cancelled') {
    return { cancelled: true, conversationId: run.conversation_id ?? conversationId }
  }

  if (run.status === 'failed') {
    return {
      ...errorMessage(run.error?.message),
      conversationId: run.conversation_id ?? conversationId,
    }
  }

  const reply = {
    id: `a-${Date.now()}`,
    role: 'assistant',
    createdAt: new Date().toISOString(),
    type: run.reply.type,
    text: run.reply.text?.trim() || EMPTY_REPLY,
    messageId: run.reply.message_id,
    tables: run.reply.tables ?? [],
    links: toLinks(run.reply.links),
    action: run.reply.action ?? null,
    actions: run.reply.actions ?? (run.reply.action ? [run.reply.action] : []),
    actionFailures: run.reply.action_failures ?? [],
    pendingCount: run.reply.pending_count ?? 0,
  }

  return {
    message: run.reply.clarification ? toQuestions(run.reply.clarification, reply) : reply,
    conversationId,
    usage: toUsage(run.usage),
  }
}

const resumeRun = async ({ runId, channel, conversationId, text }, onProgress = null) => {
  const errorMessage = (message) => ({
    message: {
      id: `a-${Date.now()}`,
      role: 'assistant',
      createdAt: new Date().toISOString(),
      type: 'error',
      text: message,
      retryText: text,
      retryFiles: [],
      retryContext: null,
      retryClarification: false,
    },
    usage: null,
  })

  const run = await waitForRun(runId, channel, onProgress)

  return toRunResult(run, conversationId, errorMessage)
}

const send = async (
  conversationId,
  text,
  model,
  files = [],
  context = null,
  clarificationReply = false,
  onProgress = null,
  onQueued = null,
  clarificationAnswers = null,
) => {
  const errorMessage = (message) => ({
    message: {
      id: `a-${Date.now()}`,
      role: 'assistant',
      createdAt: new Date().toISOString(),
      type: 'error',
      text: message,
      retryText: text,
      retryFiles: files,
      retryContext: context,
      retryClarification: clarificationReply,
    },
    usage: null,
  })

  try {
    const queued = await api.post(
      '/assistant/chat/messages',
      buildBody(
        conversationId,
        text,
        model,
        files,
        context,
        clarificationReply,
        clarificationAnswers,
      ),
      getConfig(),
    )
    const { run_id: runId, channel, conversation_id: newConversationId } = queued.data.data
    onQueued?.({ conversationId: newConversationId, runId, channel })
    const run = await waitForRun(runId, channel, onProgress)

    return toRunResult(run, newConversationId, errorMessage)
  } catch (error) {
    const limit = error.response?.status === 429 ? error.response.data?.data : null
    if (limit?.reply?.type === 'limit') {
      return {
        message: {
          id: `a-${Date.now()}`,
          role: 'assistant',
          createdAt: new Date().toISOString(),
          type: 'limit',
          text: limit.reply.text,
          resetAt: resetLabel(limit.reply.resets_at),
        },
        usage: toUsage(limit.usage),
      }
    }
    return errorMessage(failureMessage(error))
  }
}

const listConversations = async () => {
  try {
    const response = await api.get('/assistant/chat/conversations', {
      ...getConfig(),
      params: { per_page: 30 },
    })
    return response.data.data.conversations.map(({ id, title, updated_at: updatedAt }) => ({
      id,
      title,
      updatedAt,
    }))
  } catch {
    return []
  }
}

const deleteConversation = async (id) => {
  try {
    await api.delete(`/assistant/chat/conversations/${id}`, getConfig())
    return {}
  } catch (error) {
    return { error: failureMessage(error) }
  }
}

const CONVERSATION_PAGE_SIZE = 100

const getConversation = async (id, page = null) => {
  const request = (number) =>
    api.get(`/assistant/chat/conversations/${id}`, {
      ...getConfig(),
      params: { per_page: CONVERSATION_PAGE_SIZE, page: number },
    })

  let response = await request(page ?? 1)

  if (page === null && response.data.data.pagination.total_pages > 1) {
    response = await request(response.data.data.pagination.total_pages)
  }

  const { title, messages, pagination } = response.data.data
  const older = page !== null
  return {
    id,
    title,
    page: pagination.current_page,
    totalPages: pagination.total_pages,
    messages: pairAnswers(
      messages.map((message) => {
        const base = {
          id: message.id,
          role: message.role,
          type: 'text',
          text: message.text,
          messageId: message.id,
          createdAt: message.created_at,
          attachments: (message.attachments ?? []).map(
            ({ name, kind, available, available_until }, index) => ({
              name,
              kind,
              messageId: message.id,
              index,
              available,
              availableUntil: available_until,
            }),
          ),
          tables: message.tables ?? [],
          links: toLinks(message.links),
          action: message.action ?? null,
          actions: message.actions?.length
            ? message.actions
            : message.action
              ? [message.action]
              : [],
          actionFailures: message.action_failures ?? [],
          pendingCount: message.pending_count ?? 0,
          clarificationAnswers: message.clarification_answers ?? null,
        }
        return message.clarification ? toQuestions(message.clarification, base) : base
      }),
    ).map((message, index, list) =>
      message.type === 'questions' && (older || index !== list.length - 1)
        ? {
            ...message,
            state: 'answered',
            summary: message.flow.steps.map((step) => ({ label: step.question, value: '' })),
          }
        : message,
    ),
  }
}

const getAttachment = async (messageId, index) => {
  const response = await api.get(`/assistant/chat/messages/${messageId}/attachments/${index}`, {
    ...getConfig(),
    responseType: 'blob',
  })
  return URL.createObjectURL(response.data)
}

const getTable = async (messageId, index) => {
  try {
    const response = await api.get(
      `/assistant/chat/messages/${messageId}/tables/${index}`,
      getConfig(),
    )
    const table = response.data.data
    return {
      table: {
        columns: table.columns,
        groups: table.groups ?? [],
        merge: table.merge ?? [],
        rows: table.rows,
        total: table.total,
        truncated: table.truncated,
      },
    }
  } catch (error) {
    return error.response?.status === 404 ? { unavailable: true } : { error: failureMessage(error) }
  }
}

const cancelRun = async (runId) => {
  try {
    const response = await api.post(`/assistant/chat/runs/${runId}/cancel`, {}, getConfig())
    const status = response.data.data.status
    if (status === 'cancelled') waiters.get(runId)?.({ status: 'cancelled' })
    return status
  } catch {
    return null
  }
}

const resolveAction = async (messageId, mode, body) => {
  try {
    const response = await api.post(
      `/assistant/chat/messages/${messageId}/action/${mode}`,
      body,
      getConfig(),
    )
    return { action: response.data.data }
  } catch (error) {
    return { errors: error.response?.data?.errors ?? { message: [failureMessage(error)] } }
  }
}

const getSuggestions = async () => {
  try {
    const response = await api.get('/assistant/chat/suggestions', getConfig())
    return response.data.data.suggestions
  } catch {
    return null
  }
}

const getUsage = async () => {
  try {
    const response = await api.get('/assistant/chat/usage/me', getConfig())
    return toUsage(response.data.data)
  } catch {
    return { used: 0, limit: 0 }
  }
}

const sendMessage = (
  conversationId,
  text,
  model,
  files = [],
  context = null,
  clarificationReply = false,
  onProgress = null,
  onQueued = null,
  clarificationAnswers = null,
) => ({
  status: 'thinking',
  result: send(
    conversationId,
    text,
    model,
    files,
    context,
    clarificationReply,
    onProgress,
    onQueued,
    clarificationAnswers,
  ),
})

const AssistantChatService = {
  listConversations,
  getConversation,
  getAttachment,
  getUsage,
  getSuggestions,
  getTable,
  deleteConversation,
  cancelRun,
  resolveAction,
  sendMessage,
  resumeRun,
}

export default AssistantChatService
