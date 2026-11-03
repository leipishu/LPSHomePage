import { onMounted, onUnmounted, ref } from 'vue'

function measureCharWidth(fontSize: number, fontFamily: string): number {
  const canvas = document.createElement('canvas')
  const ctx = canvas.getContext('2d')
  if (!ctx) return fontSize * 0.6

  ctx.font = `${fontSize}px ${fontFamily}`
  let max = 0
  for (const sample of ['M', 'W', '0', 'x', ' ']) {
    max = Math.max(max, ctx.measureText(sample).width)
  }
  return max || fontSize * 0.6
}

/** 量出终端当前能放多少个字符，用来显示 titlebar 上的 cols×rows */
export function useTerminalGrid(getEl: () => HTMLElement | null) {
  const cols = ref(0)
  const rows = ref(0)

  let observer: ResizeObserver | null = null
  let raf = 0
  let tries = 0

  function measure(): boolean {
    const el = getEl()
    if (!el) return false

    const style = getComputedStyle(el)
    const fontSize = Number.parseFloat(style.fontSize) || 13.5
    const fontFamily = style.fontFamily || 'monospace'
    let lineHeight = Number.parseFloat(style.lineHeight)
    if (!lineHeight || Number.isNaN(lineHeight)) lineHeight = fontSize * 1.5

    const padL = Number.parseFloat(style.paddingLeft) || 0
    const padR = Number.parseFloat(style.paddingRight) || 0
    const padT = Number.parseFloat(style.paddingTop) || 0
    const padB = Number.parseFloat(style.paddingBottom) || 0

    const innerW = el.clientWidth - padL - padR
    const innerH = el.clientHeight - padT - padB
    if (innerW <= 0 || innerH <= 0) return false

    cols.value = Math.max(1, Math.floor(innerW / measureCharWidth(fontSize, fontFamily)))
    rows.value = Math.max(1, Math.floor(innerH / lineHeight))
    return true
  }

  function retry(): void {
    if (measure()) return
    if (tries++ < 120) raf = requestAnimationFrame(retry)
  }

  onMounted(() => {
    raf = requestAnimationFrame(retry)

    const el = getEl()
    if (el && typeof ResizeObserver !== 'undefined') {
      observer = new ResizeObserver(() => measure())
      observer.observe(el)
    }

    document.fonts?.ready.then(() => measure())

    window.visualViewport?.addEventListener('resize', () => measure())
  })

  onUnmounted(() => {
    cancelAnimationFrame(raf)
    observer?.disconnect()
  })

  return { cols, rows, measure }
}
