export const hasAnswers = (message) =>
  Array.isArray(message?.clarificationAnswers) && message.clarificationAnswers.length > 0

export const answerOf = (answers, position) =>
  answers?.find((answer) => answer.question === position) ?? null

export const pickedOf = (answers, position) => answerOf(answers, position)?.options ?? []

export const freeTextOf = (answers, position) => {
  const text = answerOf(answers, position)?.text
  return text ? text : null
}

export const isHidden = (message) => message?.hidden === true

export const pairAnswers = (messages) =>
  messages.map((message, index) => {
    if (message.role === 'user' && hasAnswers(message)) return { ...message, hidden: true }
    const reply = messages[index + 1]
    if (
      message.type === 'questions' &&
      message.clarification &&
      reply?.role === 'user' &&
      hasAnswers(reply)
    )
      return { ...message, state: 'answered', answers: reply.clarificationAnswers }
    return message
  })
