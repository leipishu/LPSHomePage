import { ref } from 'vue'

export type RouteName = 'home' | 'posts' | 'post' | 'about' | 'notfound'

export interface Route {
  name: RouteName
  slug?: string
  query: Record<string, string>
}

function parseQuery(raw: string): Record<string, string> {
  const out: Record<string, string> = {}
  if (!raw) return out
  for (const [key, value] of new URLSearchParams(raw)) out[key] = value
  return out
}

function parse(hash: string): Route {
  const raw = hash.replace(/^#/, '') || '/'
  const [pathPart, queryPart] = raw.split('?')
  const path = pathPart || '/'
  const query = parseQuery(queryPart ?? '')

  if (path === '/' || path === '') return { name: 'home', query }
  if (path === '/posts') return { name: 'posts', query }
  if (path === '/about') return { name: 'about', query }

  const m = /^\/posts\/([\w-]+)$/.exec(path)
  if (m) return { name: 'post', slug: m[1], query }

  return { name: 'notfound', query }
}

const current = ref<Route>(parse(location.hash))

export { current as route }

export function navigate(path: string): void {
  const next = `#${path}`
  if (location.hash === next) {
    window.scrollTo({ top: 0, behavior: 'smooth' })
    return
  }
  location.hash = next
}

/** 只改查询参数，不重建视图，用于搜索与标签筛选 */
export function setQuery(query: Record<string, string>): void {
  const params = new URLSearchParams()
  for (const [key, value] of Object.entries(query)) {
    if (value) params.set(key, value)
  }
  const qs = params.toString()
  const base = location.hash.replace(/^#/, '').split('?')[0] || '/posts'
  const next = `#${base}${qs ? `?${qs}` : ''}`
  if (location.hash === next) return
  history.replaceState(null, '', next)
  current.value = parse(next)
}

export function initRouter(): void {
  window.addEventListener('hashchange', () => {
    current.value = parse(location.hash)
    window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior })
  })
  if (!location.hash) history.replaceState(null, '', '#/')
}

export function isActive(name: RouteName): boolean {
  return current.value.name === name
}
