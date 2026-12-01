import { useState, useMemo } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  CButton,
  CCard,
  CFormInput,
  CFormSelect,
  CPagination,
  CPaginationItem,
} from '@coreui/react'
import { IoMdArrowDropright } from 'react-icons/io'
import AppTooltip from '@/components/AppTooltip'
import { notificationTones, timeAgo } from '@/components/NotificationBell'
import no_data from '../../../assets/images/no-data.png'
import {
  Bell,
  CheckCheck,
  ChevronLeft,
  ChevronRight,
  ChevronsLeft,
  ChevronsRight,
  ExternalLink,
  MailCheck,
  MailOpen,
  Search,
} from 'lucide-react'

const filters = [
  { key: 'all', label: 'Todas' },
  { key: 'unread', label: 'Sin leer' },
  { key: 'read', label: 'Leídas' },
]

const Inbox = ({ items, markAsRead, markAsUnread, markAllAsRead }) => {
  const navigate = useNavigate()
  const [filter, setFilter] = useState('all')
  const [search, setSearch] = useState('')
  const [perPage, setPerPage] = useState(10)
  const [page, setPage] = useState(1)

  const unread = items.filter((item) => !item.read_at).length

  const visible = useMemo(() => {
    const term = search.trim().toLowerCase()
    return items.filter((item) => {
      if (filter === 'unread' && item.read_at) return false
      if (filter === 'read' && !item.read_at) return false
      return !term || `${item.title} ${item.message} ${item.type}`.toLowerCase().includes(term)
    })
  }, [items, filter, search])

  const totalPages = Math.max(1, Math.ceil(visible.length / perPage))
  const currentPage = Math.min(page, totalPages)
  const from = (currentPage - 1) * perPage
  const rows = visible.slice(from, from + perPage)

  const counts = {
    all: items.length,
    unread,
    read: items.length - unread,
  }

  const open = (item) => {
    markAsRead(item.id)
    navigate(item.path)
  }

  return (
    <CCard className="mb-4 p-3 p-md-4 shadow-sm border-0 animate-fade-in">
      <div className="list-header mb-3">
        <div className="d-flex align-items-center">
          <IoMdArrowDropright className="text-kanri-red" size={35} />
          <div className="font-montserrat d-flex flex-column lh-1">
            <span className="fw-bold fs-5 font-montserrat">Notificaciones</span>
            <span className="list-parent-label">
              {unread > 0 ? `Tienes ${unread} sin leer` : 'Estás al día'}
            </span>
          </div>
        </div>
        <div className="list-header-controls">
          <CButton
            variant="outline"
            className="d-flex align-items-center gap-2 font-poppins btn-primary-dark list-header-action"
            disabled={unread === 0}
            onClick={markAllAsRead}
          >
            <CheckCheck size={16} /> Marcar todas como leídas
          </CButton>
        </div>
      </div>

      <div className="list-summary">
        <div className="d-flex flex-wrap gap-2">
          {filters.map((item) => (
            <button
              key={item.key}
              type="button"
              className="notif-filter font-inter fw-semibold"
              data-active={filter === item.key}
              onClick={() => {
                setFilter(item.key)
                setPage(1)
              }}
            >
              {item.label}
              <span className="notif-filter-count">{counts[item.key]}</span>
            </button>
          ))}
        </div>
        <div className="list-header-search">
          <Search size={15} className="list-header-search-icon" />
          <CFormInput
            className="font-inter"
            placeholder="Buscar notificación..."
            value={search}
            onChange={(e) => {
              setSearch(e.target.value)
              setPage(1)
            }}
          />
        </div>
      </div>

      <div className="d-flex flex-column gap-2 mb-4">
        {rows.length === 0 ? (
          <div className="text-muted p-4 text-center">
            <img src={no_data} className="img-fluid empty-state-img" />
            <br />
            No hay notificaciones para mostrar
          </div>
        ) : (
          rows.map((item, index) => (
            <div
              key={item.id}
              className="notif-item list-row-fade"
              data-unread={!item.read_at}
              style={{ animationDelay: `${Math.min(index, 15) * 25}ms` }}
            >
              <span className="notif-icon" style={notificationTones[item.tone]}>
                <Bell size={18} />
              </span>
              <div className="flex-grow-1" style={{ minWidth: 0 }}>
                <div className="d-flex flex-wrap align-items-center gap-2">
                  <span
                    className="fw-bold font-montserrat"
                    style={{ color: 'var(--kanri-gray-900)' }}
                  >
                    {item.title}
                  </span>
                  {!item.read_at && <span className="notif-dot" />}
                </div>
                <div className="fs-sm font-inter" style={{ color: 'var(--kanri-gray-600)' }}>
                  {item.message}
                </div>
                <div
                  className="d-flex flex-wrap gap-3 mt-1 fs-xs font-inter"
                  style={{ color: 'var(--kanri-gray-400)' }}
                >
                  <span>{item.type}</span>
                  <span>{timeAgo(item.created_at)}</span>
                </div>
              </div>
              <div className="d-flex gap-2 align-items-center flex-shrink-0">
                <AppTooltip content="Ir al registro" placement="top">
                  <button className="action-btn show-btn" onClick={() => open(item)}>
                    <ExternalLink size={18} strokeWidth={1.5} />
                  </button>
                </AppTooltip>
                {item.read_at ? (
                  <AppTooltip content="Marcar como sin leer" placement="top">
                    <button
                      className="action-btn permisos-btn"
                      onClick={() => markAsUnread(item.id)}
                    >
                      <MailOpen size={18} strokeWidth={1.5} />
                    </button>
                  </AppTooltip>
                ) : (
                  <AppTooltip content="Marcar como leída" placement="top">
                    <button className="action-btn restore-btn" onClick={() => markAsRead(item.id)}>
                      <MailCheck size={18} strokeWidth={1.5} />
                    </button>
                  </AppTooltip>
                )}
              </div>
            </div>
          ))
        )}
      </div>

      <div className="list-footer font-poppins">
        <div className="d-flex align-items-center gap-2 text-muted small">
          Ver
          <CFormSelect
            className="per-page-select"
            size="sm"
            value={perPage}
            onChange={(e) => {
              setPerPage(Number(e.target.value))
              setPage(1)
            }}
          >
            <option value="10">10</option>
            <option value="25">25</option>
            <option value="50">50</option>
          </CFormSelect>
          notificaciones por página
          {visible.length > 0 && (
            <span className="ms-2">
              {`Mostrando ${from + 1}–${Math.min(from + perPage, visible.length)} de ${visible.length}`}
            </span>
          )}
        </div>
        <CPagination size="sm" aria-label="Navegación de páginas" className="mb-0">
          <CPaginationItem disabled={currentPage === 1} onClick={() => setPage(1)}>
            <ChevronsLeft size={14} />
          </CPaginationItem>
          <CPaginationItem disabled={currentPage === 1} onClick={() => setPage(currentPage - 1)}>
            <ChevronLeft size={14} />
          </CPaginationItem>
          <CPaginationItem active>{currentPage}</CPaginationItem>
          <CPaginationItem
            disabled={currentPage === totalPages}
            onClick={() => setPage(currentPage + 1)}
          >
            <ChevronRight size={14} />
          </CPaginationItem>
          <CPaginationItem
            disabled={currentPage === totalPages}
            onClick={() => setPage(totalPages)}
          >
            <ChevronsRight size={14} />
          </CPaginationItem>
        </CPagination>
      </div>
    </CCard>
  )
}

export default Inbox
