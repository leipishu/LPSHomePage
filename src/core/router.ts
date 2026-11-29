import { ref } from 'vue'

export type RouteName =
  | 'home'
  | 'posts'
  | 'post'
  | 'notes'
  | 'gallery'
  | 'album'
  | 'tags'
  | 'tag'
  | 'about'
  | 'notfound'

export interface Route {
  name: RouteName
  slug?: string
  tag?: string
  query: Record<string, string>
}

/** 部署在子路径时（BASE_URL 不为 /）需要带上前缀 */
const BASE = import.meta.env.BASE_URL.replace(/\/$/, '')

/** 拼站内链接，供模板里的 href 用 */
export function href(path: string): string {
  return `${BASE}${path}`
}

function parseQuery(raw: string): Record<string, string> {
  const out: Record<string, string> = {}
  if (!raw) return out
  for (const [key, value] of new URLSearchParams(raw)) out[key] = value
  return out
}

/** 去掉结尾多余的斜杠，根路径保留。`/posts/x/` 与 `/posts/x` 是同一条路由 */
function trimSlash(path: string): string {
  return path.length > 1 ? path.replace(/\/+$/, '') : path
}

function parse(pathAndQuery: string): Route {
  const raw = pathAndQuery || '/'
  const [pathPart, queryPart] = raw.split('?')
  // 外部链接、复制粘贴、托管方的目录索引都会带结尾斜杠，先归一化再匹配
  const path = trimSlash(pathPart || '/')
  const query = parseQuery(queryPart ?? '')

  if (path === '/' || path === '') return { name: 'home', query }
  if (path === '/posts') return { name: 'posts', query }
  if (path === '/notes') return { name: 'notes', query }
  if (path === '/gallery') return { name: 'gallery', query }

  const a = /^\/gallery\/([\w-]+)$/.exec(path)
  if (a) return { name: 'album', slug: a[1], query }
  if (path === '/about') return { name: 'about', query }

  if (path === '/tags') return { name: 'tags', query }

  const m = /^\/posts\/([\w-]+)$/.exec(path)
  if (m) return { name: 'post', slug: m[1], query }

  const t = /^\/tags\/([^/]+)$/.exec(path)
  if (t) return { name: 'tag', tag: decodeURIComponent(t[1]), query }

  return { name: 'notfound', query }
}

/** 当前地址去掉 base 前缀后的路径 + 查询串 */
function here(): string {
  let path = location.pathname
  if (BASE && path.startsWith(BASE)) path = path.slice(BASE.length)
  return (path || '/') + location.search
}

/** 旧链接是 #/posts/xxx 这种，首次加载时换成新地址，避免书签失效 */
const legacy = location.hash.startsWith('#/') ? location.hash.slice(1) : null

const current = ref<Route>(parse(legacy ?? here()))

export { current as route }

export function navigate(path: string): void {
  if (here() === path) {
    window.scrollTo({ top: 0, behavior: 'smooth' })
    return
  }
  history.pushState(null, '', href(path))
  current.value = parse(path)
  window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior })
}

/** 只改查询参数，不重建视图，用于搜索与标签筛选 */
export function setQuery(query: Record<string, string>): void {
  const params = new URLSearchParams()
  for (const [key, value] of Object.entries(query)) {
    if (value) params.set(key, value)
  }
  const qs = params.toString()
  const path = here().split('?')[0] || '/posts'
  const next = `${path}${qs ? `?${qs}` : ''}`
  if (here() === next) return
  history.replaceState(null, '', href(next))
  current.value = parse(next)
}

export function initRouter(): void {
  if (legacy) {
    history.replaceState(null, '', href(legacy))
  } else {
    // 地址栏里的结尾斜杠顺手收掉：之后 navigate / setQuery 拿 here() 做比较时才是同一个串
    const [path, search] = here().split('?')
    const clean = trimSlash(path)
    if (clean !== path) {
      history.replaceState(null, '', href(`${clean}${search ? `?${search}` : ''}`))
    }
  }

  // 前进/后退交给浏览器，滚动位置由它恢复
  window.addEventListener('popstate', () => {
    current.value = parse(here())
  })
}

export function isActive(name: RouteName): boolean {
  return current.value.name === name
}
