import { useMemo, useState } from 'react'
import dayjs from 'dayjs'
import { useSelector } from 'react-redux'
import {
  MessageSquarePlus,
  PanelLeftClose,
  PanelLeftOpen,
  Plus,
  Search,
  Trash2,
  User,
} from 'lucide-react'
import Swal from 'sweetalert2'
import CellError from '@/components/CellError'
import { Toast } from '@/components/Toast'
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
  const { conversations, conversationId, selectConversation, newConversation, removeConversation } =
    useAssistant()
  const [query, setQuery] = useState('')
  const [failed, setFailed] = useState({})

  const confirmRemove = (conversation) => {
    const title = document.createElement('strong')
    title.textContent = conversation.title
    Swal.fire({
      title: '<span class="font-montserrat fw-bold swal-title-text">Eliminar conversación</span>',
      html: `
        <div class="font-inter swal-body-text">
          Estás a punto de eliminar la conversación ${title.outerHTML}.<br/>
          Se borra de forma definitiva y no se puede recuperar.
          <div class="mt-2 swal-emphasis">¿Deseas continuar?</div>
        </div>`,
      icon: 'warning',
      iconColor: '#f0dc2b',
      showCancelButton: true,
      buttonsStyling: false,
      customClass: {
        confirmButton: 'btn btn-danger px-4 py-2 mx-2 shadow-sm fw-bold font-poppins text-white',
        cancelButton: 'btn btn-light px-4 py-2 mx-2 shadow-sm fw-bold font-poppins',
        popup: 'rounded-4 border-0 shadow-lg',
      },
      confirmButtonText: 'Sí, eliminar',
      cancelButtonText: 'Cancelar',
      reverseButtons: true,
      backdrop: `rgba(0,0,10,0.4)`,
    }).then(async (result) => {
      if (!result.isConfirmed) {
        Toast.fire({ icon: 'info', title: 'Acción cancelada' })
        return
      }
      const error = await removeConversation(conversation.id)
      setFailed(({ [conversation.id]: previous, ...rest }) =>
        error ? { ...rest, [conversation.id]: error } : rest,
      )
      if (!error) Toast.fire({ icon: 'success', title: 'Conversación eliminada' })
    })
  }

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
                <li
                  key={conversation.id}
                  className={`${conversation.id === conversationId ? 'is-active' : ''} ${failed[conversation.id] ? 'is-error' : ''}`}
                >
                  <button
                    type="button"
                    title={conversation.title}
                    className="assistant-conversation-open"
                    onClick={() => {
                      selectConversation(conversation.id)
                      onPick?.()
                    }}
                  >
                    {conversation.title}
                  </button>
                  {failed[conversation.id] && <CellError messages={[failed[conversation.id]]} />}
                  <button
                    type="button"
                    className="assistant-conversation-remove"
                    aria-label="Eliminar conversación"
                    title="Eliminar conversación"
                    onClick={() => confirmRemove(conversation)}
                  >
                    <Trash2 size={15} />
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
