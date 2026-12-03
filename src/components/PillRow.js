import { useCallback, useEffect, useRef, useState } from 'react'
import { CNav, CNavItem, CNavLink } from '@coreui/react'
import { BadgeAlert, Bookmark, ChevronLeft, ChevronRight } from 'lucide-react'
import AppTooltip from '@/components/AppTooltip'

const PillRow = ({
  title,
  singular,
  plural,
  items,
  selectedId,
  onSelect,
  errorTip,
  empty,
  action,
}) => {
  const scrollerRef = useRef(null)
  const trackRef = useRef(null)
  const [position, setPosition] = useState({ start: true, end: true })

  const measure = useCallback(() => {
    const scroller = scrollerRef.current
    if (!scroller) return
    const { scrollLeft, scrollWidth, clientWidth } = scroller
    setPosition({
      start: scrollLeft <= 1,
      end: scrollLeft + clientWidth >= scrollWidth - 1,
    })
  }, [])

  useEffect(() => {
    const observer = new ResizeObserver(() => measure())
    if (scrollerRef.current) observer.observe(scrollerRef.current)
    if (trackRef.current) observer.observe(trackRef.current)
    return () => observer.disconnect()
  }, [measure, items.length])

  const move = (direction) => {
    const scroller = scrollerRef.current
    if (!scroller || !trackRef.current) return
    const bounds = scroller.getBoundingClientRect()
    const positions = Array.from(trackRef.current.children).map((item) => {
      const rect = item.getBoundingClientRect()
      return {
        left: scroller.scrollLeft + rect.left - bounds.left,
        right: scroller.scrollLeft + rect.right - bounds.left,
      }
    })
    const view_start = scroller.scrollLeft
    const view_end = view_start + scroller.clientWidth
    let target = 0

    if (direction > 0) {
      const cut = positions.find((item) => item.right > view_end + 1)
      target = cut ? cut.left : view_end
    } else {
      const first = positions.find((item) => item.left >= view_start - 1)
      const limit = (first ? first.left : view_start) - scroller.clientWidth
      const start = positions.find((item) => item.left >= limit - 1)
      target = start ? start.left : 0
    }

    scroller.scrollTo({ left: Math.max(0, target), behavior: 'smooth' })
  }

  const withErrors = items.filter((item) => item.hasErrors).length

  return (
    <>
      <div className="d-flex flex-wrap align-items-center justify-content-between gap-2 mb-2 px-1">
        <div className="d-flex flex-wrap align-items-center gap-2">
          <Bookmark className="text-kanri-navy" size={18} />
          <span className="font-montserrat fw-bold text-dark" style={{ fontSize: '0.95rem' }}>
            {title}
          </span>
          {items.length > 0 && (
            <span className="brand-row-range font-inter">
              {items.length} {items.length === 1 ? singular : plural}
            </span>
          )}
          {withErrors > 0 && (
            <span className="brand-errors-alert font-inter">
              <BadgeAlert size={15} />
              {withErrors} {withErrors === 1 ? `${singular} con errores` : `${plural} con errores`}
            </span>
          )}
        </div>
        {action}
      </div>
      {items.length > 0 ? (
        <div className="brand-row p-1 bg-white border rounded-3 shadow-sm mb-3 border-kanri">
          {!position.start && (
            <button
              type="button"
              className="brand-row-arrow brand-row-arrow-left"
              aria-label={`Anteriores: ${plural}`}
              onClick={() => move(-1)}
            >
              <ChevronLeft size={18} />
            </button>
          )}
          <div ref={scrollerRef} className="brand-scroller" onScroll={measure}>
            <CNav variant="pills" className="brand-track gap-1" ref={trackRef}>
              {items.map((item) => {
                const isSelected = selectedId === item.id
                return (
                  <CNavItem key={item.id}>
                    <CNavLink
                      className={`font-montserrat fw-semibold rounded-2 gap-2 py-2 px-3 text-nowrap transition-all ${item.hasErrors ? 'trademark-link-error' : 'trademark-link'} ${
                        isSelected ? (item.hasErrors ? 'active-brand-error' : 'active-brand') : ''
                      } ${item.disabled ? 'filter-empty' : ''}`}
                      active={isSelected}
                      onClick={() => !item.disabled && onSelect(item)}
                    >
                      {item.name}
                      {item.hasErrors && (
                        <AppTooltip className="font-inter" content={errorTip}>
                          <span
                            className="cursor-pointer"
                            style={{ color: '#ef4444', marginLeft: '2px' }}
                          >
                            <BadgeAlert size={17} className="style-badge-alerts" />
                          </span>
                        </AppTooltip>
                      )}
                    </CNavLink>
                  </CNavItem>
                )
              })}
            </CNav>
          </div>
          {!position.end && (
            <button
              type="button"
              className="brand-row-arrow brand-row-arrow-right"
              aria-label={`Más ${plural}`}
              onClick={() => move(1)}
            >
              <ChevronRight size={18} />
            </button>
          )}
        </div>
      ) : (
        <div className="p-2 mb-3 bg-white border rounded-3 shadow-sm border-kanri text-muted font-inter small text-center">
          {empty}
        </div>
      )}
    </>
  )
}

export default PillRow
