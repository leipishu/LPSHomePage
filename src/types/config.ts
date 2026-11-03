export interface ProfileConfig {
  pageTitle: string
  favicon: string
  username: string
  signature: string
  avatar: string
  windowTitle: string
  promptUser: string
  promptPath: string
  repoUrl: string
}

export interface SocialItem {
  id: string
  label: string
  url: string
}

export interface LinkItem {
  name: string
  url: string
  desc: string
}

export interface ThemeItem {
  id: string
  name: string
  swatch: string
}

export interface SnakeConfig {
  enabled: boolean
  opacity: number
  speed: number
  maxLength: number
  player: { speed: number }
}

export interface FeaturesConfig {
  cursorGlow?: boolean
  themedCursor?: boolean
  contextMenu?: boolean
  windowDrag?: boolean
}

export interface StatusBarConfig {
  branch: string
  encoding: string
  eol: string
  shell: string
}

export interface FooterConfig {
  license: string
  copyright: string
  linkText: string
  linkUrl: string
}

export type IntroStep =
  | { type: 'blank' }
  | { type: 'output'; text: string }
  | { type: 'command'; text: string }
  | { type: 'placeholder'; placeholder: string; cls?: string }
  | { type: 'links' }

export interface IntroConfig {
  enabled: boolean
  startDelay: number
  lineDelay: [number, number]
  commandDelay: [number, number]
  lines: IntroStep[]
}

export interface TextConfig {
  helpHeader: string
  shortcutsLine: string
  commandNotFound: string
  typeHelpHint: string
  themeNotFound: string
  themeSwitched: string
  themeUsage: string
  themeListHeader: string
  welcomeLine1: string
  welcomeLine2: string
  welcomeLine3: string
  sudoPrompt: string
  sudoFail: string
  exitMsg: string
  licenseLine1: string
  licenseLine2: string
  licenseLine3: string
  licenseLine4: string
  gameStarting: string
  gameHelp: string
}

export interface NeofetchConfig {
  os: string
  host: string
  kernel: string
  shell: string
  terminal: string
}

export interface GitCommit {
  hash: string
  msg: string
}

export interface GitConfig {
  branch: string
  remote: string
  commits: GitCommit[]
}

export interface ContactItem {
  label: string
  value: string
}

export interface AppConfig {
  profile: ProfileConfig
  social: SocialItem[]
  banner: string[]
  snake: SnakeConfig
  links: LinkItem[]
  themes: ThemeItem[]
  defaultTheme: string
  storageKey: string
  features: FeaturesConfig
  statusBar: StatusBarConfig
  footer: FooterConfig
  intro: IntroConfig
  text: TextConfig
  aliases?: Record<string, string>
  commands?: Record<string, string>
  about: { lines: string[] }
  contact: ContactItem[]
  neofetch: NeofetchConfig
  git: GitConfig
}
