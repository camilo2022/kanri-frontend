import { CButton } from '@coreui/react'
import { ArrowRight, Check, ChevronLeft, ChevronRight, Pencil, Search, X } from 'lucide-react'
import { useEffect, useMemo, useRef, useState } from 'react'
import { answerOf, freeTextOf, pickedOf as pickedAnswers } from '../../utils/assistantAnswers'

const PAGE_SIZE = 9
const SEARCH_FROM = 18
const LETTERS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'

const longDate = (iso) =>
  new Date(`${iso}T00:00:00`).toLocaleDateString('es-CO', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  })

const shortDate = (iso) =>
  new Date(`${iso}T00:00:00`).toLocaleDateString('es-CO', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  })

const matches = (choice, value) =>
  Array.isArray(choice) ? choice.includes(value) : choice === value

const optionsOf = (step, choices) =>
  step.depends_on
    ? step.options.filter(
        (option) => option.process === '*' || matches(choices[step.depends_on], option.process),
      )
    : step.options

const isVisible = (step, choices) =>
  !step.visible_if || matches(choices[step.visible_if.key], step.visible_if.value)

const pickedOf = (step, choices) =>
  step.options?.filter((item) => matches(choices[step.key], item.value)) ?? []

const defaultOf = (step) =>
  step.multiple && step.default && !Array.isArray(step.default) ? [step.default] : step.default

// La opción que Blessi recomienda sale elegida desde el principio: la persona solo cambia si quiere otra
const recommendedOf = (step) => {
  const option = step.options?.find((item) => item.recommended)
  if (!option) return undefined
  return step.multiple ? [option.value] : option.value
}

const preselected = (step) => (step.default ? defaultOf(step) : recommendedOf(step))

const initialChoices = (steps) => {
  const choices = {}
  steps.forEach((step) => {
    if (preselected(step)) choices[step.key] = preselected(step)
    else if (step.required && step.options?.length === 1)
      choices[step.key] = step.multiple ? [step.options[0].value] : step.options[0].value
  })
  return choices
}

const AnsweredCard = ({ message }) => {
  const [shown, setShown] = useState(0)
  const steps = message.flow.steps
  // Una pregunta que no salió (dependía de otra opción) no tiene respuesta y no se muestra
  const answered = steps
    .map((_, position) => position)
    .filter((position) => answerOf(message.answers, position))
  const positions = answered.length ? answered : steps.map((_, position) => position)
  const current = Math.min(shown, positions.length - 1)

  return (
    <div className="assistant-q is-answered" role="group" aria-label="Aclaración respondida">
      <div className="assistant-q-answered-head">
        <span className="assistant-q-context">{message.title}</span>
        <span className="assistant-q-tag">
          <Check size={12} strokeWidth={3} />
          Respondida
        </span>
      </div>
      {steps.map((step, position) => {
        if (position !== positions[current]) return null
        const picked = pickedAnswers(message.answers, position)
        const free = freeTextOf(message.answers, position)
        return (
          <div key={step.key} className="assistant-q-answered-block">
            <strong className="assistant-q-question">{step.question}</strong>
            <div className="assistant-q-list">
              {step.options.map((option, order) => {
                const selected = picked.includes(Number(option.value))
                return (
                  <div
                    key={option.value}
                    className={`assistant-q-row is-static ${selected ? 'is-selected' : 'is-dim'}`}
                    aria-current={selected ? 'true' : undefined}
                  >
                    {step.multiple ? (
                      <span className="assistant-q-check" aria-hidden="true">
                        {selected && <Check size={13} strokeWidth={3} />}
                      </span>
                    ) : (
                      <span className="assistant-q-letter" aria-hidden="true">
                        {LETTERS[order] ?? order + 1}
                      </span>
                    )}
                    <span className="assistant-q-text">
                      <span className="assistant-q-label">{option.label}</span>
                      {option.description && (
                        <span className="assistant-q-desc">{option.description}</span>
                      )}
                    </span>
                    {selected && (
                      <span className="assistant-q-go" aria-hidden="true">
                        <Check size={16} />
                      </span>
                    )}
                  </div>
                )
              })}
              {free && (
                <div className="assistant-q-row is-static is-selected is-free" aria-current="true">
                  <span className="assistant-q-letter is-pen" aria-hidden="true">
                    <Pencil size={14} />
                  </span>
                  <span className="assistant-q-text">
                    <span className="assistant-q-label">{free}</span>
                  </span>
                  <span className="assistant-q-go" aria-hidden="true">
                    <Check size={16} />
                  </span>
                </div>
              )}
            </div>
          </div>
        )
      })}
      {positions.length > 1 && (
        <div className="assistant-q-foot">
          <div className="assistant-q-nav">
            <button
              type="button"
              aria-label="Pregunta anterior"
              disabled={current === 0}
              onClick={() => setShown(current - 1)}
            >
              <ChevronLeft size={15} />
            </button>
            <span>
              {current + 1} de {positions.length}
            </span>
            <button
              type="button"
              aria-label="Pregunta siguiente"
              disabled={current === positions.length - 1}
              onClick={() => setShown(current + 1)}
            >
              <ChevronRight size={15} />
            </button>
          </div>
        </div>
      )}
    </div>
  )
}

const AssistantQuestionCard = ({ message, disabled, onSubmit, onDiscard }) => {
  const { flow, state, summary } = message
  const steps = flow.steps
  const [choices, setChoices] = useState(() => initialChoices(steps))
  const [others, setOthers] = useState({})
  const [customDate, setCustomDate] = useState('')
  const [index, setIndex] = useState(0)
  const [page, setPage] = useState(0)
  const [search, setSearch] = useState('')
  const [tried, setTried] = useState(false)
  const [editing, setEditing] = useState(null)
  const body = useRef(null)
  const otherField = useRef(null)

  const visible = useMemo(
    () =>
      steps.filter(
        (step) =>
          isVisible(step, choices) &&
          !(step.required && step.options?.length === 1 && !step.depends_on),
      ),
    [steps, choices],
  )
  const position = Math.min(index, visible.length - 1)
  const step = visible[position]
  const last = position === visible.length - 1

  useEffect(() => {
    if (state !== 'active') return
    body.current?.querySelector('button.assistant-q-row, input')?.focus({ preventScroll: true })
  }, [position, state])

  useEffect(() => {
    if (editing) otherField.current?.focus({ preventScroll: true })
  }, [editing])

  if (state === 'answered' && message.clarification && message.answers) {
    return <AnsweredCard message={message} />
  }

  if (state === 'answered') {
    return (
      <div className="assistant-q is-done">
        {summary.map((item) => (
          <span key={item.label} className="assistant-q-summary">
            <Check size={14} />
            <span>
              {item.value ? (
                <>
                  {item.label}: <strong>{item.value}</strong>
                </>
              ) : (
                item.label
              )}
            </span>
          </span>
        ))}
      </div>
    )
  }

  if (state === 'discarded') {
    return (
      <div className="assistant-q is-done">
        <span className="assistant-q-discarded">Preguntas sin responder</span>
      </div>
    )
  }

  const other = (others[step.key] ?? '').trim()
  const patternOk = step.type !== 'text' || new RegExp(step.pattern).test(other)
  const answered = (item) => {
    const free = (others[item.key] ?? '').trim()
    if (item.type === 'text') return new RegExp(item.pattern).test(free)
    if (free) return true
    const picked = pickedOf(item, choices)
    if (!picked.length) return false
    return picked.some((option) => option.custom) ? !!customDate : true
  }
  const stepAnswered = answered(step)
  const canSkip = visible.every((item) => answered(item) || (item.default && !item.required))
  const allAnswered = visible.every(answered)

  const build = (usingDefaults) => {
    const final = usingDefaults ? { ...choices } : choices
    if (usingDefaults) {
      visible.forEach((item) => {
        if (!answered(item) && item.default) final[item.key] = defaultOf(item)
      })
    }
    const variant = flow.variants?.find((item) => !matches(final[item.if.key], item.if.not))
    const template = variant ? variant.template : flow.template
    const chosen = (item) =>
      item.options?.filter((entry) => matches(final[item.key], entry.value)) ?? []
    const view = (item) => {
      const free = (others[item.key] ?? '').trim()
      if (free) return item.type === 'text' ? free.toUpperCase() : free
      const picked = chosen(item)
      if (!picked.length) return null
      return picked
        .map((option) =>
          option.custom
            ? item.custom_text.replace('{fecha_larga}', longDate(customDate))
            : option.text,
        )
        .join(', ')
    }
    const question = steps
      .filter((item) => template.includes(`{${item.key}}`))
      .reduce((text, item) => text.replace(`{${item.key}}`, view(item) ?? ''), template)
    const context = steps
      .filter((item) => isVisible(item, final))
      .flatMap((item) => {
        if ((others[item.key] ?? '').trim()) return []
        return chosen(item).map((option) =>
          option.custom ? item.custom_context.replace('{fecha_iso}', customDate) : option.context,
        )
      })
      .filter(Boolean)
      .join('; ')
    const rows = visible.map((item) => {
      const picked = chosen(item)
      const free = (others[item.key] ?? '').trim()
      let value = picked.length ? picked.map((option) => option.label).join(', ') : null
      if (free) value = item.type === 'text' ? free.toUpperCase() : free
      else if (picked.length === 1 && picked[0].custom) value = longDate(customDate)
      else if (picked.length === 1 && picked[0].from && picked[0].from === picked[0].to)
        value = `${picked[0].label} (${shortDate(picked[0].from)})`
      return { label: item.chip, value }
    })
    const answers = message.clarification
      ? visible.map((item) => {
          const free = (others[item.key] ?? '').trim()
          return {
            question: Number(item.key.slice(1)),
            options: free ? [] : chosen(item).map((option) => Number(option.value)),
            ...(free ? { text: free.slice(0, 120) } : {}),
          }
        })
      : null
    onSubmit({ question, context: context || null, summary: rows, answers })
  }

  const goTo = (target) => {
    setTried(false)
    setPage(0)
    setSearch('')
    setEditing(null)
    setIndex(Math.max(0, Math.min(target, visible.length - 1)))
  }

  const choose = (option) => {
    setOthers((current) => ({ ...current, [step.key]: '' }))
    setEditing(null)
    setChoices((current) => {
      const picked = Array.isArray(current[step.key]) ? current[step.key] : []
      const value = step.multiple
        ? picked.includes(option.value)
          ? picked.filter((item) => item !== option.value)
          : [...picked, option.value]
        : option.value
      const next = { ...current, [step.key]: value }
      steps
        .filter((item) => item.depends_on === step.key)
        .forEach((item) => {
          if (preselected(item)) next[item.key] = preselected(item)
          else delete next[item.key]
        })
      return next
    })
    if (!option.custom && !last && !step.multiple) goTo(position + 1)
  }

  const forward = () => {
    if (step.type === 'text') {
      setTried(true)
      if (!patternOk) return
    }
    if (!stepAnswered) return
    if (last) build(false)
    else goTo(position + 1)
  }

  const onKeyDown = (event) => {
    if (event.target.tagName === 'INPUT') return
    if (event.key === 'ArrowLeft') goTo(position - 1)
    if (event.key === 'ArrowRight' && stepAnswered && !last) goTo(position + 1)
  }

  const all = step.type === 'text' ? [] : optionsOf(step, choices)
  const filtered = search
    ? all.filter((option) => option.label.toLowerCase().includes(search.toLowerCase()))
    : all
  const pages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE))
  const shown =
    all.length > PAGE_SIZE && !search
      ? filtered.slice(page * PAGE_SIZE, page * PAGE_SIZE + PAGE_SIZE)
      : filtered
  const question = (step.question ?? step.label).replace(
    '{proceso}',
    steps.find((item) => item.key === 'proceso')?.options.find((o) => o.value === choices.proceso)
      ?.label ?? '',
  )
  const picked = pickedOf(step, choices)
  const customPicked = !other && picked.some((option) => option.custom)
  const writing = step.type === 'text' || editing === step.key || other !== ''
  const count = step.multiple ? picked.length : 0
  const showSkip = canSkip && !(step.required && !stepAnswered)
  const nextLabel = last ? 'Preguntar' : step.multiple ? 'Enviar todo' : 'Siguiente'
  const showNext = last || step.multiple || writing || customPicked
  const questionId = `q-${message.id}-${step.key}`

  return (
    <div className="assistant-q" role="group" aria-label={message.title} onKeyDown={onKeyDown}>
      <button
        type="button"
        className="assistant-q-close"
        aria-label="Cancelar"
        title="Cancelar"
        onClick={onDiscard}
      >
        <X size={15} />
      </button>

      <div key={step.key} ref={body} className="assistant-q-body">
        <div className="assistant-q-head">
          <span className="assistant-q-context">
            {message.title} · {step.chip}
          </span>
          <strong id={questionId} className="assistant-q-question">
            {question}
          </strong>
          {step.multiple && <small>Puedes marcar varias</small>}
        </div>

        {step.type !== 'text' && all.length > SEARCH_FROM && (
          <label className="assistant-q-search">
            <Search size={14} />
            <input
              className="assistant-q-input"
              placeholder="Buscar…"
              aria-label="Buscar opción"
              value={search}
              onChange={(event) => {
                setSearch(event.target.value)
                setPage(0)
              }}
            />
          </label>
        )}

        <div
          className="assistant-q-list"
          role={step.multiple ? 'group' : 'radiogroup'}
          aria-labelledby={questionId}
        >
          {shown.map((option, order) => {
            const selected = !other && matches(choices[step.key], option.value)
            return (
              <button
                key={option.value}
                type="button"
                role={step.multiple ? 'checkbox' : 'radio'}
                aria-checked={selected}
                className={`assistant-q-row${selected ? ' is-selected' : ''}`}
                onClick={() => choose(option)}
              >
                {step.multiple ? (
                  <span className="assistant-q-check" aria-hidden="true">
                    {selected && <Check size={13} strokeWidth={3} />}
                  </span>
                ) : (
                  <span className="assistant-q-letter" aria-hidden="true">
                    {LETTERS[order] ?? order + 1}
                  </span>
                )}
                <span className="assistant-q-text">
                  <span className="assistant-q-label">
                    {option.label}
                    {option.recommended && <small className="assistant-q-hint">Recomendada</small>}
                  </span>
                  {option.description && (
                    <span className="assistant-q-desc">{option.description}</span>
                  )}
                </span>
                <span className="assistant-q-go" aria-hidden="true">
                  {selected && !step.multiple ? <Check size={16} /> : <ArrowRight size={16} />}
                </span>
              </button>
            )
          })}
          {step.type !== 'text' && shown.length === 0 && (
            <span className="assistant-q-empty">Sin resultados</span>
          )}

          {step.type !== 'text' && all.length > PAGE_SIZE && !search && (
            <div className="assistant-q-pages">
              <button
                type="button"
                aria-label="Opciones anteriores"
                disabled={page === 0}
                onClick={() => setPage(page - 1)}
              >
                <ChevronLeft size={15} />
              </button>
              <span>
                {page + 1} / {pages}
              </span>
              <button
                type="button"
                aria-label="Más opciones"
                disabled={page >= pages - 1}
                onClick={() => setPage(page + 1)}
              >
                <ChevronRight size={15} />
              </button>
            </div>
          )}

          {step.type === 'date' && customPicked && (
            <div className="assistant-q-field">
              <input
                type="date"
                className="form-control form-control-sm assistant-q-input assistant-q-date"
                aria-label="Fecha"
                value={customDate}
                onChange={(event) => setCustomDate(event.target.value)}
                onKeyDown={(event) => event.key === 'Enter' && forward()}
              />
            </div>
          )}

          {writing ? (
            <div className={`assistant-q-field${tried && !patternOk ? ' is-invalid' : ''}`}>
              <span className="assistant-q-letter is-pen" aria-hidden="true">
                <Pencil size={14} />
              </span>
              <input
                ref={otherField}
                className={`form-control form-control-sm assistant-q-input${tried && !patternOk ? ' is-invalid' : ''}`}
                placeholder={step.type === 'text' ? step.placeholder : 'Escribe tu respuesta…'}
                aria-label={step.type === 'text' ? question : 'Otra respuesta'}
                maxLength={step.type === 'text' ? 40 : 120}
                value={others[step.key] ?? ''}
                onChange={(event) =>
                  setOthers((current) => ({ ...current, [step.key]: event.target.value }))
                }
                onBlur={() => !other && step.type !== 'text' && setEditing(null)}
                onKeyDown={(event) => event.key === 'Enter' && forward()}
              />
            </div>
          ) : (
            <button
              type="button"
              className="assistant-q-row is-other"
              onClick={() => setEditing(step.key)}
            >
              <span className="assistant-q-letter is-pen" aria-hidden="true">
                <Pencil size={14} />
              </span>
              <span className="assistant-q-text">
                <span className="assistant-q-label">Otra respuesta</span>
              </span>
            </button>
          )}
          {tried && !patternOk && <small className="assistant-q-error">{step.error}</small>}
        </div>
      </div>

      <div className="assistant-q-foot">
        <div className="assistant-q-nav">
          <button
            type="button"
            aria-label="Pregunta anterior"
            disabled={position === 0}
            onClick={() => goTo(position - 1)}
          >
            <ChevronLeft size={15} />
          </button>
          <span>
            {position + 1} de {visible.length}
          </span>
          <button
            type="button"
            aria-label="Pregunta siguiente"
            disabled={last || !stepAnswered}
            onClick={() => goTo(position + 1)}
          >
            <ChevronRight size={15} />
          </button>
        </div>
        <div className="assistant-q-actions">
          {step.multiple && (
            <span className="assistant-q-count">
              {count} {count === 1 ? 'seleccionada' : 'seleccionadas'}
            </span>
          )}
          {showSkip && (
            <button
              type="button"
              className="assistant-q-skip"
              disabled={disabled}
              onClick={() => build(true)}
            >
              Omitir
            </button>
          )}
          {showNext && (
            <CButton
              size="sm"
              className="bg-kanri-navy text-white border-0 assistant-q-next"
              disabled={disabled || !stepAnswered || (last && !allAnswered)}
              onClick={forward}
            >
              {nextLabel}
            </CButton>
          )}
        </div>
      </div>
    </div>
  )
}

export default AssistantQuestionCard
