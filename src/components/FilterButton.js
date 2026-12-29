import { CPopover } from '@coreui/react'
import { Funnel } from 'lucide-react'
import AppTooltip from '@/components/AppTooltip'

const FilterButton = ({ fields, toggles = [], options, applied, onClick }) => {
  const count = Object.keys(applied).length
  const button = (
    <button
      type="button"
      className={`list-filter-toggle list-filter-icon ${count > 0 ? 'active' : ''}`}
      aria-label="Filtrar"
      onClick={onClick}
    >
      <Funnel size={17} />
    </button>
  )

  if (count === 0)
    return (
      <AppTooltip content="Filtrar" placement="top">
        {button}
      </AppTooltip>
    )

  return (
    <CPopover
      trigger={['hover', 'focus']}
      placement="bottom"
      title={<span className="font-montserrat fw-bold fs-sm">Filtros aplicados</span>}
      content={
        <div className="filter-summary font-inter">
          {toggles
            .filter((toggle) => applied[toggle.key])
            .map((toggle) => (
              <div key={toggle.key} className="filter-summary-row">
                <span className="text-kanri-muted">{toggle.label}</span>
                <span className="fw-semibold text-end">Sí</span>
              </div>
            ))}
          {fields
            .filter((field) => applied[field.key])
            .map((field) => (
              <div key={field.key} className="filter-summary-row">
                <span className="text-kanri-muted">{field.label}</span>
                <span className="fw-semibold text-end">
                  {(options[field.key] ?? [])
                    .filter((option) => applied[field.key].includes(option.value))
                    .map((option) => option.label)
                    .join(', ')}
                </span>
              </div>
            ))}
        </div>
      }
    >
      {button}
    </CPopover>
  )
}

export default FilterButton
