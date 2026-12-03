import { useEffect, useMemo, useRef, useState } from 'react'
import { CFormInput } from '@coreui/react'
import { ChevronDown, Search } from 'lucide-react'

const tagLabels = { process: 'Proceso', subprocess: 'Subproceso', operation: 'Operación' }

const GroupCheck = ({ checked, indeterminate, onChange, label }) => {
  const ref = useRef(null)

  useEffect(() => {
    if (ref.current) ref.current.indeterminate = indeterminate
  }, [indeterminate])

  return (
    <input
      ref={ref}
      type="checkbox"
      className="form-check-input notif-pick-check"
      checked={checked}
      aria-label={label}
      onChange={onChange}
    />
  )
}

const PickList = ({ groups, ids, onChange, flat }) => {
  const [search, setSearch] = useState('')
  const [expanded, setExpanded] = useState([])

  const visible = useMemo(() => {
    const term = search.trim().toLowerCase()
    if (!term) return groups
    return groups
      .map((group) =>
        group.label.toLowerCase().includes(term)
          ? group
          : {
              ...group,
              children: group.children.filter((child) => child.label.toLowerCase().includes(term)),
            },
      )
      .filter((group) => group.children.length)
  }, [groups, search])

  const toggleGroup = (group) => {
    const values = group.children.map((child) => child.value)
    const all = values.every((value) => ids.includes(value))
    onChange(
      all
        ? ids.filter((id) => !values.includes(id))
        : [...ids, ...values.filter((value) => !ids.includes(value))],
    )
  }

  const toggleOpen = (id) =>
    setExpanded((prev) => (prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]))

  const toggleItem = (value) =>
    onChange(ids.includes(value) ? ids.filter((id) => id !== value) : [...ids, value])

  return (
    <div className="notif-pick-root">
      <div className="position-relative mb-2">
        <Search size={16} className="report-search-icon" />
        <CFormInput
          className="report-search-input font-inter"
          placeholder="Buscar..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
      </div>
      <div className="notif-pick-list notif-pick-inline">
        {visible.length > 0 ? (
          visible.map((group) => {
            const shown = group.children.filter((child) => child.tag !== 'process')
            const selected = shown.filter((child) => ids.includes(child.value))
            const allSelected = group.children.every((child) => ids.includes(child.value))
            const someSelected = group.children.some((child) => ids.includes(child.value))
            const open = flat || search.trim() !== '' || expanded.includes(group.id)
            const items = shown.map((child) => (
              <label
                key={child.value}
                className={`notif-pick-item font-montserrat ${flat ? 'is-flat' : ''}`}
              >
                <span className="flex-grow-1 text-truncate">{child.label}</span>
                {child.tag && <span className="notif-pick-tag">{tagLabels[child.tag]}</span>}
                <input
                  type="checkbox"
                  className="form-check-input notif-pick-check"
                  checked={ids.includes(child.value)}
                  onChange={() => toggleItem(child.value)}
                />
              </label>
            ))
            return (
              <div key={group.id} className="notif-pick-group">
                {flat ? (
                  items
                ) : (
                  <>
                    <div
                      className="notif-pick-head font-montserrat"
                      role="button"
                      tabIndex={0}
                      aria-expanded={open}
                      onClick={() => toggleOpen(group.id)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault()
                          toggleOpen(group.id)
                        }
                      }}
                    >
                      <ChevronDown size={16} className="notif-pick-chevron" data-open={open} />
                      <span className="flex-grow-1 text-truncate">{group.label}</span>
                      <span className="notif-pick-count">
                        {selected.length}/{shown.length}
                      </span>
                      <span
                        onClick={(e) => e.stopPropagation()}
                        onKeyDown={(e) => e.stopPropagation()}
                      >
                        <GroupCheck
                          checked={allSelected}
                          indeterminate={someSelected && !allSelected}
                          label={`Seleccionar todo ${group.label}`}
                          onChange={() => toggleGroup(group)}
                        />
                      </span>
                    </div>
                    <div className="notif-var-collapse" data-open={open} inert={!open}>
                      <div className="notif-var-collapse-inner">{items}</div>
                    </div>
                  </>
                )}
              </div>
            )
          })
        ) : (
          <div className="text-muted small p-3 text-center">No se encontraron resultados.</div>
        )}
      </div>
    </div>
  )
}

export default PickList
