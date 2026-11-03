import { ref, type Ref } from 'vue'
import { cfg } from '@/core/config'
import { isTouchDevice } from '@/core/env'

const MIN_W = 280
const MIN_H = 180
const EDGE_PAD = 12
const RESET_MS = 420
const RESET_EASE = 'cubic-bezier(0.2, 0.8, 0.3, 1)'

export interface WindowController {
  minimized: Ref<boolean>
  dragging: Ref<boolean>
  resizing: Ref<boolean>
  offscreen: Ref<boolean>
  bind: (term: HTMLElement, bar: HTMLElement) => void
  toggleMinimize: () => void
  setMinimized: (value: boolean) => void
  reset: () => void
  focusInput: () => void
}

export function useWindowController(): WindowController {
  const minimized = ref(false)
  const dragging = ref(false)
  const resizing = ref(false)
  const offscreen = ref(false)

  let term: HTMLElement | null = null
  let bar: HTMLElement | null = null
  let bound = false

  const dragOffset = { x: 0, y: 0 }

  /* ─────────── 基础 ─────────── */

  function applyTransform(): void {
    if (term) term.style.transform = `translate(${dragOffset.x}px, ${dragOffset.y}px)`
  }

  function wrapEl(): HTMLElement {
    return (term?.closest('.wrap') as HTMLElement | null) ?? document.body
  }

  function focusInput(): void {
    if (isTouchDevice()) return
    const input = term?.querySelector<HTMLInputElement>('.input-line input')
    input?.focus()
  }

  function isOffscreen(): boolean {
    if (!term) return false
    const rect = term.getBoundingClientRect()
    return (
      rect.right <= 0 ||
      rect.bottom <= 0 ||
      rect.left >= window.innerWidth ||
      rect.top >= window.innerHeight
    )
  }

  function updateOffscreen(): void {
    offscreen.value = isOffscreen()
  }

  /* ─────────── 最小化 ─────────── */

  function setMinimized(value: boolean): void {
    minimized.value = value
    if (!value) window.setTimeout(focusInput, 90)
  }

  function toggleMinimize(): void {
    setMinimized(!minimized.value)
  }

  /* ─────────── 归位 ─────────── */

  function reset(): void {
    if (!term) return
    offscreen.value = false

    const wasAbsolute = term.style.position === 'absolute'

    if (!wasAbsolute) {
      if (!dragOffset.x && !dragOffset.y) return
      dragOffset.x = 0
      dragOffset.y = 0
      term.style.transition = `transform ${RESET_MS}ms ${RESET_EASE}`
      term.style.transform = ''
      window.setTimeout(() => {
        if (term) term.style.transition = ''
      }, RESET_MS + 20)
      return
    }

    const wrap = wrapEl()
    const wrapRect = wrap.getBoundingClientRect()
    const wrapStyle = getComputedStyle(wrap)
    const borderL = Number.parseFloat(wrapStyle.borderLeftWidth) || 0
    const borderT = Number.parseFloat(wrapStyle.borderTopWidth) || 0

    const relative = (el: HTMLElement) => {
      const r = el.getBoundingClientRect()
      return {
        left: r.left - wrapRect.left - borderL,
        top: r.top - wrapRect.top - borderT,
        width: r.width,
        height: r.height,
      }
    }

    const currentRect = relative(term)

    term.style.transition = 'none'
    term.style.position = ''
    term.style.margin = ''
    term.style.alignSelf = ''
    term.style.left = ''
    term.style.top = ''
    term.style.width = ''
    term.style.height = ''
    term.style.transform = ''
    void term.offsetWidth

    const targetRect = relative(term)

    term.style.position = 'absolute'
    term.style.left = `${currentRect.left}px`
    term.style.top = `${currentRect.top}px`
    term.style.width = `${currentRect.width}px`
    term.style.height = `${currentRect.height}px`
    void term.offsetWidth

    term.style.transition = [
      `left ${RESET_MS}ms ${RESET_EASE}`,
      `top ${RESET_MS}ms ${RESET_EASE}`,
      `width ${RESET_MS}ms ${RESET_EASE}`,
      `height ${RESET_MS}ms ${RESET_EASE}`,
    ].join(', ')

    term.style.left = `${targetRect.left}px`
    term.style.top = `${targetRect.top}px`
    term.style.width = `${targetRect.width}px`
    term.style.height = `${targetRect.height}px`

    dragOffset.x = 0
    dragOffset.y = 0

    let done = false
    const finish = () => {
      if (done || !term) return
      done = true
      term.style.transition = ''
      term.style.position = ''
      term.style.margin = ''
      term.style.alignSelf = ''
      term.style.left = ''
      term.style.top = ''
      term.style.width = ''
      term.style.height = ''
      term.style.transform = ''
      updateOffscreen()
    }
    window.setTimeout(finish, RESET_MS + 40)
  }

  /* ─────────── 拖动 ─────────── */

  function initDrag(): void {
    if (!term || !bar) return

    let startX = 0
    let startY = 0
    let touchId: number | null = null

    const begin = (x: number, y: number) => {
      dragging.value = true
      startX = x - dragOffset.x
      startY = y - dragOffset.y
      document.body.style.userSelect = 'none'
    }

    const move = (x: number, y: number) => {
      if (!dragging.value) return
      dragOffset.x = x - startX
      dragOffset.y = y - startY
      applyTransform()
      updateOffscreen()
    }

    const end = () => {
      if (!dragging.value) return
      dragging.value = false
      touchId = null
      document.body.style.userSelect = ''
      updateOffscreen()
    }

    bar.addEventListener('mousedown', (e) => {
      if (e.target instanceof Element && e.target.closest('.dots')) return
      if (e.button !== 0) return
      begin(e.clientX, e.clientY)
      e.preventDefault()
    })

    document.addEventListener('mousemove', (e) => {
      if (dragging.value) move(e.clientX, e.clientY)
    })
    document.addEventListener('mouseup', end)

    bar.addEventListener(
      'touchstart',
      (e) => {
        if (e.target instanceof Element && e.target.closest('.dots')) return
        if (e.touches.length !== 1) return
        const touch = e.touches[0]
        touchId = touch.identifier
        begin(touch.clientX, touch.clientY)
      },
      { passive: true },
    )

    bar.addEventListener(
      'touchmove',
      (e) => {
        if (!dragging.value || touchId === null) return
        for (const touch of Array.from(e.touches)) {
          if (touch.identifier !== touchId) continue
          move(touch.clientX, touch.clientY)
          if (e.cancelable) e.preventDefault()
          return
        }
      },
      { passive: false },
    )

    bar.addEventListener('touchend', end)
    bar.addEventListener('touchcancel', end)

    bar.addEventListener('dblclick', (e) => {
      if (e.target instanceof Element && e.target.closest('.dots')) return
      reset()
    })
  }

  /* ─────────── 缩放 ─────────── */

  function initResize(): void {
    if (!term) return

    const wrap = wrapEl()
    let activeDir: string | null = null
    let startX = 0
    let startY = 0
    let startW = 0
    let startH = 0
    let startLeft = 0
    let startTop = 0
    let touchId: number | null = null

    const bounds = () => {
      const style = getComputedStyle(wrap)
      const padL = Number.parseFloat(style.paddingLeft) || 0
      const padR = Number.parseFloat(style.paddingRight) || 0
      const padT = Number.parseFloat(style.paddingTop) || 0
      const padB = Number.parseFloat(style.paddingBottom) || 0
      return {
        left: padL + EDGE_PAD,
        top: padT + EDGE_PAD,
        right: wrap.clientWidth - padR - EDGE_PAD,
        bottom: wrap.clientHeight - padB - EDGE_PAD,
      }
    }

    const currentRect = () => {
      if (!term) return { left: 0, top: 0, width: 0, height: 0 }
      const r = term.getBoundingClientRect()
      const wrapRect = wrap.getBoundingClientRect()
      const style = getComputedStyle(wrap)
      const borderL = Number.parseFloat(style.borderLeftWidth) || 0
      const borderT = Number.parseFloat(style.borderTopWidth) || 0
      return {
        left: r.left - wrapRect.left - borderL,
        top: r.top - wrapRect.top - borderT,
        width: r.width,
        height: r.height,
      }
    }

    const detach = () => {
      if (!term) return { left: 0, top: 0, width: 0, height: 0 }
      const rect = currentRect()
      dragOffset.x = 0
      dragOffset.y = 0
      term.style.transform = ''
      term.style.position = 'absolute'
      term.style.margin = '0'
      term.style.alignSelf = ''
      term.style.left = `${rect.left}px`
      term.style.top = `${rect.top}px`
      term.style.width = `${rect.width}px`
      term.style.height = `${rect.height}px`
      return rect
    }

    const begin = (dir: string, x: number, y: number) => {
      if (!term) return
      const rect = detach()
      const b = bounds()

      let width = Math.min(rect.width, b.right - b.left)
      let height = Math.min(rect.height, b.bottom - b.top)
      const left = Math.min(Math.max(rect.left, b.left), b.right - width)
      const top = Math.min(Math.max(rect.top, b.top), b.bottom - height)

      if (left !== rect.left || top !== rect.top || width !== rect.width || height !== rect.height) {
        term.style.left = `${left}px`
        term.style.top = `${top}px`
        term.style.width = `${width}px`
        term.style.height = `${height}px`
      }

      startX = x
      startY = y
      startW = width
      startH = height
      startLeft = left
      startTop = top

      activeDir = dir
      resizing.value = true
      document.body.style.userSelect = 'none'
      updateOffscreen()
    }

    const move = (x: number, y: number) => {
      if (!term || !resizing.value || !activeDir) return

      const dx = x - startX
      const dy = y - startY
      const west = activeDir.includes('w')
      const east = activeDir.includes('e')
      const north = activeDir.includes('n')
      const south = activeDir.includes('s')

      let width = startW
      let height = startH
      if (east) width = startW + dx
      if (west) width = startW - dx
      if (south) height = startH + dy
      if (north) height = startH - dy

      if (width < MIN_W) width = MIN_W
      if (height < MIN_H) height = MIN_H

      let left = startLeft
      let top = startTop
      if (west) left = startLeft + startW - width
      if (north) top = startTop + startH - height

      const b = bounds()

      if (left < b.left) {
        if (west) {
          width -= b.left - left
          left = b.left
        } else {
          left = b.left
        }
      }
      if (left + width > b.right) {
        if (east) width = b.right - left
        else left = b.right - width
      }
      if (top < b.top) {
        if (north) {
          height -= b.top - top
          top = b.top
        } else {
          top = b.top
        }
      }
      if (top + height > b.bottom) {
        if (south) height = b.bottom - top
        else top = b.bottom - height
      }

      const availW = b.right - b.left
      const availH = b.bottom - b.top
      if (width < Math.min(MIN_W, availW)) width = Math.min(MIN_W, availW)
      if (height < Math.min(MIN_H, availH)) height = Math.min(MIN_H, availH)

      term.style.left = `${left}px`
      term.style.top = `${top}px`
      term.style.width = `${width}px`
      term.style.height = `${height}px`

      updateOffscreen()
    }

    const end = () => {
      if (!resizing.value) return
      resizing.value = false
      activeDir = null
      touchId = null
      document.body.style.userSelect = ''
      updateOffscreen()
    }

    const handleOf = (target: EventTarget | null): HTMLElement | null =>
      target instanceof Element ? (target.closest('.terminal-resize-handle') as HTMLElement | null) : null

    term.addEventListener('mousedown', (e) => {
      const handle = handleOf(e.target)
      if (!handle || e.button !== 0) return
      e.preventDefault()
      e.stopPropagation()
      begin(handle.dataset.dir ?? 'se', e.clientX, e.clientY)
    })

    document.addEventListener('mousemove', (e) => {
      if (resizing.value) move(e.clientX, e.clientY)
    })
    document.addEventListener('mouseup', end)

    term.addEventListener(
      'touchstart',
      (e) => {
        const handle = handleOf(e.target)
        if (!handle || e.touches.length !== 1) return
        e.preventDefault()
        e.stopPropagation()
        const touch = e.touches[0]
        touchId = touch.identifier
        begin(handle.dataset.dir ?? 'se', touch.clientX, touch.clientY)
      },
      { passive: false },
    )

    document.addEventListener(
      'touchmove',
      (e) => {
        if (!resizing.value || touchId === null) return
        for (const touch of Array.from(e.touches)) {
          if (touch.identifier !== touchId) continue
          move(touch.clientX, touch.clientY)
          if (e.cancelable) e.preventDefault()
          return
        }
      },
      { passive: false },
    )

    document.addEventListener('touchend', (e) => {
      if (!resizing.value) return
      for (const touch of Array.from(e.changedTouches)) {
        if (touch.identifier === touchId) {
          end()
          return
        }
      }
    })
    document.addEventListener('touchcancel', end)

    window.addEventListener('resize', () => {
      if (!term) return
      if (term.style.position !== 'absolute') {
        updateOffscreen()
        return
      }
      const b = bounds()
      let width = Number.parseFloat(term.style.width) || term.offsetWidth
      let height = Number.parseFloat(term.style.height) || term.offsetHeight
      let left = Number.parseFloat(term.style.left) || 0
      let top = Number.parseFloat(term.style.top) || 0

      width = Math.min(width, b.right - b.left)
      height = Math.min(height, b.bottom - b.top)
      left = Math.min(Math.max(left, b.left), b.right - width)
      top = Math.min(Math.max(top, b.top), b.bottom - height)

      term.style.left = `${left}px`
      term.style.top = `${top}px`
      term.style.width = `${width}px`
      term.style.height = `${height}px`
      updateOffscreen()
    })
  }

  function bind(termEl: HTMLElement, barEl: HTMLElement): void {
    if (bound) return
    bound = true
    term = termEl
    bar = barEl

    if (cfg().features.windowDrag === false) return

    initDrag()
    initResize()
    updateOffscreen()
  }

  return {
    minimized,
    dragging,
    resizing,
    offscreen,
    bind,
    toggleMinimize,
    setMinimized,
    reset,
    focusInput,
  }
}
