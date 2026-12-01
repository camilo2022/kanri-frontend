import { useState, useMemo } from 'react'
import { CCard, CFormInput } from '@coreui/react'
import { IoMdArrowDropright } from 'react-icons/io'
import AppTooltip from '@/components/AppTooltip'
import no_data from '../../../assets/images/no-data.png'
import { BellRing, Search, Settings2 } from 'lucide-react'

const List = ({ types, onChangeView }) => {
  const [search, setSearch] = useState('')

  const visible = useMemo(() => {
    const term = search.trim().toLowerCase()
    return types.filter(
      (type) => !term || `${type.name} ${type.description}`.toLowerCase().includes(term),
    )
  }, [types, search])

  return (
    <CCard className="mb-4 p-3 p-md-4 shadow-sm border-0 animate-fade-in">
      <div className="list-header mb-3">
        <div className="d-flex align-items-center">
          <IoMdArrowDropright className="text-kanri-red" size={35} />
          <div className="font-montserrat d-flex flex-column lh-1">
            <span className="fw-bold fs-5 font-montserrat">Tipos de Notificación</span>
            <span className="list-parent-label">
              Define qué avisos existen y qué mensaje recibe cada persona.
            </span>
          </div>
        </div>
      </div>

      <div className="list-summary">
        <span className="notif-count font-montserrat fw-semibold">
          <BellRing size={15} /> {types.length} tipos de notificación
        </span>
        <div className="list-header-search">
          <Search size={15} className="list-header-search-icon" />
          <CFormInput
            className="font-inter"
            placeholder="Buscar tipo de notificación..."
            value={search}
            onChange={(e) => setSearch(e.target.value.toUpperCase())}
          />
        </div>
      </div>

      {visible.length === 0 ? (
        <div className="text-muted p-4 text-center">
          <img src={no_data} className="img-fluid empty-state-img" />
          <br />
          No hay tipos de notificación para mostrar
        </div>
      ) : (
        <div className="notif-type-grid">
          {visible.map((type, index) => (
            <div
              key={type.id}
              className="notif-type-card list-row-fade"
              style={{ animationDelay: `${Math.min(index, 15) * 25}ms` }}
            >
              <div className="d-flex align-items-start justify-content-between gap-2">
                <span
                  className="fw-bold font-montserrat"
                  style={{ color: 'var(--kanri-gray-900)', fontSize: '0.98rem' }}
                >
                  {type.name}
                </span>
                <AppTooltip content="Configurar" placement="top">
                  <button
                    className="action-btn show-btn flex-shrink-0"
                    onClick={() =>
                      onChangeView({
                        name: 'settings',
                        title: 'Configurar Tipo de Notificación',
                        type,
                      })
                    }
                  >
                    <Settings2 size={18} strokeWidth={1.5} />
                  </button>
                </AppTooltip>
              </div>
              <p className="fs-sm font-inter mb-0 notif-type-description">{type.description}</p>
              <div className="d-flex flex-wrap align-items-center gap-2 fs-xs font-inter mt-auto">
                <span style={{ color: 'var(--kanri-gray-500)' }}>Canal de comunicación:</span>
                {type.channels.length ? (
                  type.channels.map((channel) => (
                    <span key={channel.id} className="badge bg-success-subtle text-success">
                      {channel.name}
                    </span>
                  ))
                ) : (
                  <span className="badge bg-light text-muted border">Sin canales</span>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </CCard>
  )
}

export default List
