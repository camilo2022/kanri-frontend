import { useEffect } from 'react'

const SELECTOR = '.table-responsive'
const HEIGHT = 16

const attach = (table) => {
  const bar = document.createElement('div')
  bar.className = 'floating-scrollbar'
  bar.hidden = true
  const content = document.createElement('div')
  content.className = 'floating-scrollbar-content'
  bar.appendChild(content)
  document.body.appendChild(bar)

  let source = null
  let release = 0
  const follow = (from, to) => () => {
    if (source && source !== from) return
    source = from
    clearTimeout(release)
    release = setTimeout(() => {
      source = null
    }, 120)
    if (Math.abs(to.scrollLeft - from.scrollLeft) >= 1) to.scrollLeft = from.scrollLeft
  }
  const onTable = follow(table, bar)
  const onBar = follow(bar, table)
  table.addEventListener('scroll', onTable, { passive: true })
  bar.addEventListener('scroll', onBar, { passive: true })

  const place = () => {
    const footer = document.querySelector('.footer')
    const height = Math.min(
      window.innerHeight,
      footer?.offsetParent ? footer.getBoundingClientRect().top : window.innerHeight,
    )
    const rect = table.getBoundingClientRect()
    const show =
      !!table.offsetParent &&
      table.scrollWidth > table.clientWidth + 1 &&
      rect.top < height - HEIGHT * 4 &&
      rect.bottom > height
    const appearing = show && bar.hidden
    if (bar.hidden === show) bar.hidden = !show
    if (!show) return
    const native = table.offsetHeight - table.clientHeight - table.clientTop * 2
    const barHeight = `${native > 0 ? native : HEIGHT}px`
    const bottom = `${Math.round(window.innerHeight - height)}px`
    const left = `${Math.round(rect.left + table.clientLeft)}px`
    const width = `${table.clientWidth}px`
    const inner = `${table.scrollWidth}px`
    if (bar.style.height !== barHeight) bar.style.height = barHeight
    if (bar.style.bottom !== bottom) bar.style.bottom = bottom
    if (bar.style.left !== left) bar.style.left = left
    if (bar.style.width !== width) bar.style.width = width
    if (content.style.width !== inner) content.style.width = inner
    if (appearing) bar.scrollLeft = table.scrollLeft
  }

  return {
    table,
    place,
    detach: () => {
      clearTimeout(release)
      table.removeEventListener('scroll', onTable)
      bar.removeEventListener('scroll', onBar)
      bar.remove()
    },
  }
}

const FloatingScrollbar = () => {
  useEffect(() => {
    const bars = new Map()
    let frame = 0

    const place = () => {
      cancelAnimationFrame(frame)
      frame = requestAnimationFrame(() => {
        bars.forEach((bar, table) => {
          if (table.isConnected) return
          bar.detach()
          bars.delete(table)
        })
        document.querySelectorAll(SELECTOR).forEach((table) => {
          if (!bars.has(table)) bars.set(table, attach(table))
        })
        bars.forEach((bar) => bar.place())
      })
    }

    const onScroll = (event) => {
      if (
        event.target instanceof Element &&
        (event.target.classList.contains('floating-scrollbar') || event.target.matches(SELECTOR))
      ) {
        return
      }
      place()
    }

    const observer = new MutationObserver(place)
    observer.observe(document.getElementById('root') ?? document.body, {
      childList: true,
      subtree: true,
    })
    const resize = new ResizeObserver(place)
    resize.observe(document.body)
    document.addEventListener('scroll', onScroll, { capture: true, passive: true })
    window.addEventListener('resize', place)
    document.addEventListener('transitionend', place, true)
    place()

    return () => {
      cancelAnimationFrame(frame)
      observer.disconnect()
      resize.disconnect()
      document.removeEventListener('scroll', onScroll, { capture: true })
      window.removeEventListener('resize', place)
      document.removeEventListener('transitionend', place, true)
      bars.forEach((bar) => bar.detach())
    }
  }, [])

  return null
}

export default FloatingScrollbar
