import { ref } from 'vue'
import { cfg } from '@/core/config'

const current = ref('github')

export { current as currentTheme }

export function themeIds(): string[] {
  return cfg().themes.map((theme) => theme.id)
}

export function setTheme(id: string): boolean {
  const c = cfg()
  if (!c.themes.some((theme) => theme.id === id)) return false

  document.documentElement.setAttribute('data-theme', id)
  current.value = id

  try {
    localStorage.setItem(c.storageKey || 'leipishu-theme', id)
  } catch {
    /* 隐私模式下忽略 */
  }
  return true
}

export function cycleTheme(): string {
  const ids = themeIds()
  const index = ids.indexOf(current.value)
  const next = ids[(index + 1) % ids.length]
  setTheme(next)
  return next
}

/** 启动时恢复上次的主题，没有就用默认值 */
export function initTheme(): void {
  const c = cfg()
  let saved: string | null = null
  try {
    saved = localStorage.getItem(c.storageKey || 'leipishu-theme')
  } catch {
    saved = null
  }

  const valid = saved && c.themes.some((theme) => theme.id === saved)
  setTheme(valid ? saved! : c.defaultTheme || c.themes[0].id)
}

export function themeName(id: string): string {
  return cfg().themes.find((theme) => theme.id === id)?.name ?? id
}

export function themeSwatch(id: string): string {
  return cfg().themes.find((theme) => theme.id === id)?.swatch ?? 'transparent'
}
