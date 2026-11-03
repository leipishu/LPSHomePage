import { computed, ref } from 'vue'
import { cfg } from './config'

export interface VFile {
  kind: 'file'
  lines: () => string[]
}

export interface VDir {
  kind: 'dir'
  children: Record<string, VNode>
}

export type VNode = VFile | VDir

const file = (lines: string[] | (() => string[])): VFile => ({
  kind: 'file',
  lines: typeof lines === 'function' ? lines : () => lines,
})

const dir = (children: Record<string, VNode>): VDir => ({ kind: 'dir', children })

export const HOME = ['home', 'leipishu']

let tree: VDir | null = null

function build(): VDir {
  const c = cfg()
  const linkLines = c.links.map((l) => `${l.name.padEnd(12)} ${l.url.padEnd(38)} # ${l.desc}`)
  const contactLines = c.contact.map((l) => `${l.label.padEnd(10)} ${l.value}`)

  return dir({
    home: dir({
      leipishu: dir({
        'README.md': file([
          `# ${c.profile.username}`,
          '',
          'Terminal-shaped personal homepage.',
          'Vue 3 + TypeScript, bundled by Vite. No UI framework, no CSS reset library.',
          '',
          '## Usage',
          '',
          '  npm install',
          '  npm run dev',
          '',
          '## Layout',
          '',
          '  src/core/terminal.ts   output buffer, prompt, history',
          '  src/core/commands/     one file per command group',
          '  src/core/snake.ts      background snake, BFS autopilot',
          '  src/core/vfs.ts        the filesystem you are reading right now',
          '',
          '## Notes',
          '',
          '  config.json is fetched at runtime, not baked into the bundle.',
          '  Edit it on the server and reload — no rebuild.',
        ]),
        'about.txt': file(() => c.about.lines),
        'contact.txt': file(contactLines),
        'links.txt': file(linkLines),
        '.signature': file([c.profile.signature]),
        '.bashrc': file([
          '# ~/.bashrc',
          "export PS1='\\u@\\h:\\w$ '",
          "alias ll='ls -l'",
          "alias la='ls -la'",
          "alias cls='clear'",
          "alias g='git'",
          '',
          '# 这个文件只是给人看的，改它不会真的生效',
        ]),
        projects: dir({
          'terminal.md': file([
            '# leipishu-terminal',
            '',
            'The page you are looking at.',
            '',
            '  stack    Vue 3, TypeScript, Vite',
            '  runtime  no backend, no analytics',
            '  theme    8 palettes, switched by CSS variables',
            '  snake    BFS + flood fill, plays itself',
          ]),
          'mc-server.md': file([
            '# minecraft server',
            '',
            '  host   server.leipishu.com',
            '  loader fabric',
            '  note   whitelist only, ask me first',
          ]),
          'mods.md': file([
            '# mods',
            '',
            '  modrinth    modrinth.com/user/leipishu',
            '  curseforge  curseforge.com/members/leipishu/projects',
            '  mcmod       mcmod.cn/author/42812.html',
          ]),
        }),
        logs: dir({
          'access.log': file([
            '203.0.113.7  - [03/Nov/2026:09:12:44 +0800] "GET / HTTP/1.1" 200 5124',
            '203.0.113.7  - [03/Nov/2026:09:12:44 +0800] "GET /assets/app.js HTTP/1.1" 200 41220',
            '198.51.100.2 - [03/Nov/2026:11:40:03 +0800] "GET /config.json HTTP/1.1" 200 3072',
            '198.51.100.2 - [03/Nov/2026:11:40:05 +0800] "POST /cgi-bin/login HTTP/1.1" 404 152',
            '192.0.2.88   - [03/Nov/2026:13:02:19 +0800] "GET /favicon.ico HTTP/1.1" 200 15406',
            '192.0.2.88   - [03/Nov/2026:13:02:21 +0800] "GET /robots.txt HTTP/1.1" 404 0',
          ]),
        }),
      }),
    }),
    etc: dir({
      motd: file([
        `${c.neofetch.os} — unauthorized access is logged.`,
        'Actually nothing is logged. This is a static page.',
      ]),
      hostname: file(['leipishu']),
      'os-release': file([
        'NAME="LEIPISHU OS"',
        'VERSION="1.0"',
        'ID=leipishu',
        'PRETTY_NAME="LEIPISHU OS 1.0"',
        'HOME_URL="https://home.leipishu.com"',
      ]),
    }),
    var: dir({
      log: dir({
        'site.log': file([
          '2026-11-03 09:12:44 INFO  boot sequence complete in 412ms',
          '2026-11-03 09:12:45 INFO  theme=github viewport=1512x860',
          '2026-11-03 09:13:02 INFO  snake: autopilot engaged',
          '2026-11-03 11:40:05 WARN  cgi-bin/login: no such endpoint',
          '2026-11-03 13:02:21 WARN  robots.txt missing, crawlers will guess',
        ]),
      }),
    }),
  })
}

export function vfsTree(): VDir {
  if (!tree) tree = build()
  return tree
}

export const cwd = ref<string[]>([...HOME])

export function cwdPath(): string {
  return '/' + cwd.value.join('/')
}

export function promptPath(): string {
  const parts = cwd.value
  const inHome = HOME.every((seg, i) => parts[i] === seg)
  if (inHome) {
    const rest = parts.slice(HOME.length)
    return '~' + rest.map((s) => '/' + s).join('')
  }
  return cwdPath()
}

function splitPath(path: string): string[] | null {
  const parts = path.startsWith('/') ? [] : [...cwd.value]
  for (const raw of path.split('/')) {
    const seg = raw.trim()
    if (!seg || seg === '.') continue
    if (seg === '~') {
      parts.length = 0
      parts.push(...HOME)
      continue
    }
    if (seg === '..') {
      if (!parts.length) return null
      parts.pop()
      continue
    }
    parts.push(seg)
  }
  return parts
}

export function resolvePath(path: string): { node: VNode; parts: string[] } | null {
  const parts = splitPath(path)
  if (!parts) return null

  let node: VNode = vfsTree()
  for (const p of parts) {
    if (node.kind !== 'dir') return null
    const next: VNode | undefined = node.children[p]
    if (!next) return null
    node = next
  }
  return { node, parts }
}

export function listDir(path: string): { name: string; node: VNode }[] | null {
  const resolved = resolvePath(path)
  if (!resolved || resolved.node.kind !== 'dir') return null
  return Object.entries(resolved.node.children)
    .map(([name, node]) => ({ name, node }))
    .sort((a, b) => a.name.localeCompare(b.name))
}

export function changeDir(path: string): string | null {
  const resolved = resolvePath(path)
  if (!resolved) return `cd: ${path}: No such file or directory`
  if (resolved.node.kind !== 'dir') return `cd: ${path}: Not a directory`
  cwd.value = resolved.parts
  return null
}

/** Tab 补全：返回同前缀的条目，目录带结尾斜杠 */
export function completePath(partial: string): string[] {
  const slash = partial.lastIndexOf('/')
  const dirPart = slash >= 0 ? partial.slice(0, slash + 1) : ''
  const prefix = slash >= 0 ? partial.slice(slash + 1) : partial
  const resolved = resolvePath(dirPart || '.')
  if (!resolved || resolved.node.kind !== 'dir') return []

  return Object.keys(resolved.node.children)
    .filter((name) => name.startsWith(prefix))
    .map((name) => {
      const node = (resolved.node as VDir).children[name]
      return dirPart + name + (node.kind === 'dir' ? '/' : '')
    })
    .sort()
}

export const promptCwd = computed(promptPath)
