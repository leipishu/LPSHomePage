import { ref } from 'vue'

export type Theme = 'dark' | 'light'

const STORAGE_KEY = 'leipishu-theme'
const current = ref<Theme>('dark')

export { current as currentTheme }

function apply(theme: Theme): void {
  document.documentElement.dataset.theme = theme
  current.value = theme
  const meta = document.querySelector<HTMLMetaElement>('meta[name="theme-color"]')
  if (meta) meta.content = theme === 'light' ? '#faf9f6' : '#0c0c0b'
}

export function initTheme(): void {
  let saved: string | null = null
  try {
    saved = localStorage.getItem(STORAGE_KEY)
  } catch {
    saved = null
  }

  if (saved === 'dark' || saved === 'light') {
    apply(saved)
    return
  }

  apply(window.matchMedia('(prefers-color-scheme: light)').matches ? 'light' : 'dark')
}

export function toggleTheme(): Theme {
  const next: Theme = current.value === 'dark' ? 'light' : 'dark'
  apply(next)
  try {
    localStorage.setItem(STORAGE_KEY, next)
  } catch {
    /* 隐私模式忽略 */
  }
  return next
}
