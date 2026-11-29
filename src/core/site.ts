import { reactive } from 'vue'

export interface SocialItem {
  id: string
  label: string
  url: string
  /** 图标名，对应 components/icons.ts 里的键 */
  icon?: string
  /** 悬浮时图标用的品牌色；不写就保持当前文字色 */
  color?: string
}

export interface SkillItem {
  name: string
  note: string
  /** 图标名，对应 components/icons.ts 里的键 */
  icon?: string
  /** 悬浮时图标用的品牌色；不写就保持当前文字色 */
  color?: string
  /** 悬浮卡片里显示的长描述 */
  detail?: string
  /** 关联的仓库名，对应 config.repos */
  projects?: string[]
  /** 关联文章用的标签，命中任意一个就列出来 */
  tags?: string[]
}

export interface RepoItem {
  name: string
  url: string
  desc: string
  lang?: string
}

export interface SkillGroup {
  group: string
  /** 图标名，对应 components/icons.ts 里的键 */
  icon?: string
  /** 悬浮时图标用的品牌色；不写就保持当前文字色 */
  color?: string
  items: SkillItem[]
}

export interface ProfileConfig {
  name: string
  handle: string
  /** 个性签名，等宽字体渲染在名字旁边；留空则不显示 */
  signature?: string
  avatar: string
  role: string
  statement: string
  shortBio: string
  github: string
  repo: string
  /** 站点根地址，构建期生成 RSS / sitemap / canonical 用 */
  site?: string
}

/** 界面上所有文案。改这里就够了，组件里不留硬编码文本。 */
export interface CopyConfig {
  nav: {
    home: string
    posts: string
    notes: string
    gallery: string
    tags: string
    about: string
    aria: string
  }
  gallery: {
    title: string
    lede: string
    empty: string
    photos: string
    back: string
    close: string
    prev: string
    next: string
    taken: string
    size: string
    file: string
    download: string
    downloading: string
    info: string
    hideInfo: string
    loadOriginal: string
    loadingOriginal: string
    originalLoaded: string
    loadFailed: string
  }
  notes: { title: string; lede: string; empty: string }
  actions: {
    readPosts: string
    github: string
    source: string
    allPosts: string
    allNotes: string
    more: string
    backTop: string
    search: string
    searchTitle: string
    themeDark: string
    themeLight: string
  }
  skills: { title: string; note: string }
  home: {
    postsTitle: string
    postsEmpty: string
    notesTitle: string
    contribTitle: string
    contribNote: string
    contribNone: string
    aboutTitle: string
  }
  posts: {
    title: string
    lede: string
    searchPlaceholder: string
    searchClear: string
    filterLabel: string
    found: string
    clear: string
    viewGrid: string
    viewList: string
    empty: string
  }
  post: {
    back: string
    reading: string
    tags: string
    toc: string
    minutes: string
    words: string
    newer: string
    older: string
    notFoundTitle: string
    notFoundLede: string
    copyCode: string
    copied: string
    licensePrefix: string
    licenseName: string
    licenseSuffix: string
    licenseUrl: string
    related: string
  }
  tags: {
    title: string
    lede: string
    indexLede: string
    all: string
    back: string
    empty: string
  }
  about: {
    title: string
    links: string
    contribTitle: string
    contribNote: string
  }
  footer: {
    rights: string
    codeLabel: string
    codeName: string
    articleLabel: string
    articleName: string
    licenseUrl: string
    gallery: string
    tags: string
  }
  notFound: { code: string; title: string; lede: string; home: string }
  search: {
    title: string
    placeholder: string
    empty: string
    select: string
    open: string
    close: string
  }
  menu: {
    open: string
    copyLink: string
    copyPage: string
    top: string
    about: string
    repo: string
  }
  contrib: {
    label: string
    summary: string
    aria: string
    day: string
    failed: string
    failedTail: string
    publicOnly: string
    less: string
    more: string
  }
}

export interface SiteConfig {
  profile: ProfileConfig
  copy: CopyConfig
  social: SocialItem[]
  skills: SkillGroup[]
  repos?: RepoItem[]
}

/** 把 `{n}` 这类占位符换成实际值 */
export function fill(template: string, vars: Record<string, string | number>): string {
  return template.replace(/\{(\w+)\}/g, (whole, key: string) =>
    key in vars ? String(vars[key]) : whole,
  )
}

const state = reactive<{ data: SiteConfig | null }>({ data: null })

export async function loadSite(url = `${import.meta.env.BASE_URL}config.json`): Promise<SiteConfig> {
  // 配置拉不到就别一直转圈，10 秒后按失败处理
  const res = await fetch(url, { cache: 'no-cache', signal: AbortSignal.timeout(10000) })
  if (!res.ok) throw new Error(`HTTP ${res.status} ${res.statusText}`)
  const data = (await res.json()) as SiteConfig
  state.data = data
  return data
}

export function site(): SiteConfig {
  if (!state.data) throw new Error('config.json has not been loaded')
  return state.data
}

/** 所有技能项，按分组顺序摊平 */
export function allSkills(): SkillItem[] {
  return site().skills.flatMap((group) => group.items)
}

export function copy(): CopyConfig {
  return site().copy
}

export { state as siteState }
