import { ArrowDown, ArrowUp } from 'lucide-react'

const SortArrows = ({ active, dir }) => (
  <span className="sort-arrows">
    <ArrowUp
      size={13}
      strokeWidth={2.5}
      className={active && dir === 'asc' ? 'sort-arrow-on' : ''}
    />
    <ArrowDown
      size={13}
      strokeWidth={2.5}
      className={active && dir === 'desc' ? 'sort-arrow-on' : ''}
    />
  </span>
)

export default SortArrows
