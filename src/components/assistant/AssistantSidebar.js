import { useMemo, useState } from 'react'
import dayjs from 'dayjs'
import { useSelector } from 'react-redux'
import { MessageSquarePlus, PanelLeftClose, PanelLeftOpen, Plus, Search, User } from 'lucide-react'
import { useAssistant } from './AssistantContext'
import { fullName, positionName, userInitials, userPhoto } from './assistantUser'

const GROUPS = ['Hoy', 'Ayer', 'Últimos 7 días', 'Anteriores']

const plain = (text) =>
  String(text ?? '')
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .toLowerCase()

const groupOf = (value) => {
  if (!value) return 'Anteriores'
  const today = dayjs().startOf('day')
  const day = dayjs(value)
  if (!day.isBefore(today)) return 'Hoy'
  if (!day.isBefore(today.subtract(1, 'day'))) return 'Ayer'
  if (!day.isBefore(today.subtract(7, 'day'))) return 'Últimos 7 días'
  return 'Anteriores'
}

const AssistantSidebar = ({ collapsed, open, onToggle, onPick }) => {
  const user = useSelector((state) => state.user)
  const { conversations, conversationId, selectConversation, newConversation } = useAssistant()
  const [query, setQuery] = useState('')

  const groups = useMemo(() => {
    const filtered = conversations.filter((conversation) =>
      plain(conversation.title).includes(plain(query.trim())),
    )
    return GROUPS.map((name) => ({
      name,
      items: filtered.filter((conversation) => groupOf(conversation.updatedAt) === name),
    })).filter((group) => group.items.length > 0)
  }, [conversations, query])

  const photo = userPhoto(user)

  return (
    <aside className={`assistant-side${collapsed ? ' is-collapsed' : ''}${open ? ' is-open' : ''}`}>
      <div className="assistant-side-top">
        <button
          type="button"
          className="assistant-new"
          onClick={() => {
            newConversation()
            onPick?.()
          }}
          aria-label="Nueva conversación"
        >
          {collapsed ? <MessageSquarePlus size={18} /> : <Plus size={18} />}
          <span className="assistant-side-label">Nueva conversación</span>
        </button>
        <button
          type="button"
          className="assistant-icon-btn assistant-side-toggle"
          onClick={onToggle}
          aria-label={collapsed ? 'Expandir el panel' : 'Contraer el panel'}
        >
          {collapsed ? <PanelLeftOpen size={18} /> : <PanelLeftClose size={18} />}
        </button>
      </div>

      <label className="assistant-search assistant-side-label">
        <Search size={16} />
        <input
          type="search"
          value={query}
          placeholder="Buscar conversación"
          onChange={(event) => setQuery(event.target.value)}
        />
      </label>

      <div className="assistant-side-list assistant-side-label">
        {groups.length === 0 && (
          <p className="assistant-side-empty">
            {query ? 'No hay conversaciones con ese título.' : 'Aún no tienes conversaciones.'}
          </p>
        )}
        {groups.map((group) => (
          <section key={group.name}>
            <h6 className="assistant-group">{group.name}</h6>
            <ul className="assistant-conversations">
              {group.items.map((conversation) => (
                <li key={conversation.id}>
                  <button
                    type="button"
                    title={conversation.title}
                    className={conversation.id === conversationId ? 'is-active' : ''}
                    onClick={() => {
                      selectConversation(conversation.id)
                      onPick?.()
                    }}
                  >
                    {conversation.title}
                  </button>
                </li>
              ))}
            </ul>
          </section>
        ))}
      </div>

      <div className="assistant-me">
        <span className="assistant-me-avatar">
          {photo ? <img src={photo} alt="" /> : userInitials(user) || <User size={16} />}
        </span>
        <span className="assistant-me-text assistant-side-label">
          <strong>{fullName(user)}</strong>
          <small>{positionName(user)}</small>
        </span>
      </div>
    </aside>
  )
}

export default AssistantSidebar
