import { reactive } from 'vue'

export interface SocialItem {
  id: string
  label: string
  url: string
}

export interface SkillItem {
  name: string
  note: string
}

export interface SkillGroup {
  group: string
  items: SkillItem[]
}

export interface ProfileConfig {
  name: string
  handle: string
  avatar: string
  role: string
  statement: string
  bio: string[]
  github: string
  repo: string
}

export interface SiteConfig {
  profile: ProfileConfig
  social: SocialItem[]
  skills: SkillGroup[]
}

const state = reactive<{ data: SiteConfig | null }>({ data: null })

export async function loadSite(url = `${import.meta.env.BASE_URL}config.json`): Promise<SiteConfig> {
  const res = await fetch(url, { cache: 'no-cache' })
  if (!res.ok) throw new Error(`HTTP ${res.status} ${res.statusText}`)
  const data = (await res.json()) as SiteConfig
  state.data = data
  return data
}

export function site(): SiteConfig {
  if (!state.data) throw new Error('config.json has not been loaded')
  return state.data
}

export { state as siteState }
