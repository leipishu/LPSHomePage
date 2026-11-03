import { term } from '@/core/term'
import { changeDir, cwdPath, listDir, resolvePath, vfsTree, type VDir, type VNode } from '@/core/vfs'
import type { Seg } from '@/types/term'
import type { Command } from './types'

function hash(text: string): number {
  let h = 0
  for (let i = 0; i < text.length; i++) h = (h * 31 + text.charCodeAt(i)) >>> 0
  return h
}

function humanSize(node: VNode): string {
  if (node.kind === 'dir') return '4.0K'
  const bytes = node.lines().reduce((sum, line) => sum + line.length + 1, 0)
  return bytes >= 1024 ? `${(bytes / 1024).toFixed(1)}K` : `${bytes}B`
}

function mode(node: VNode): string {
  return node.kind === 'dir' ? 'drwxr-xr-x' : '-rw-r--r--'
}

function stamp(name: string): string {
  const day = 1 + (hash(name) % 28)
  const hour = String(hash(name + 'h') % 24).padStart(2, '0')
  const min = String(hash(name + 'm') % 60).padStart(2, '0')
  return `Nov ${String(day).padStart(2)} ${hour}:${min}`
}

function ls(args: string[]): void {
  const flags = args.filter((a) => a.startsWith('-'))
  const paths = args.filter((a) => !a.startsWith('-'))
  const long = flags.some((f) => f.includes('l'))
  const showAll = flags.some((f) => f.includes('a'))
  const target = paths[0] ?? '.'

  const resolved = resolvePath(target)
  if (!resolved) {
    term.text(`ls: ${target}: No such file or directory`, 'err')
    return
  }
  if (resolved.node.kind === 'file') {
    term.text(target)
    return
  }

  let entries = listDir(target) ?? []
  if (!showAll) entries = entries.filter((e) => !e.name.startsWith('.'))

  if (!entries.length) return

  if (long) {
    for (const entry of entries) {
      term.segs([
        { text: mode(entry.node) + '  ', cls: 'dim' },
        { text: 'leipishu  ', cls: 'out' },
        { text: humanSize(entry.node).padStart(6) + '  ', cls: 'dim' },
        { text: stamp(entry.name) + '  ', cls: 'dim' },
        {
          text: entry.name + (entry.node.kind === 'dir' ? '/' : ''),
          cls: entry.node.kind === 'dir' ? 'prompt-path' : 'out',
        },
      ])
    }
    return
  }

  const segs: Seg[] = []
  entries.forEach((entry, i) => {
    if (i) segs.push({ text: '   ' })
    segs.push({
      text: entry.name + (entry.node.kind === 'dir' ? '/' : ''),
      cls: entry.node.kind === 'dir' ? 'prompt-path' : 'out',
    })
  })
  term.segs(segs)
}

function cd(args: string[]): void {
  const target = args[0] ?? '~'
  const err = changeDir(target)
  if (err) term.text(err, 'err')
}

function cat(args: string[]): void {
  if (!args.length) {
    term.text('cat: missing file operand', 'err')
    return
  }
  for (const path of args) {
    const resolved = resolvePath(path)
    if (!resolved) {
      term.text(`cat: ${path}: No such file or directory`, 'err')
      continue
    }
    if (resolved.node.kind === 'dir') {
      term.text(`cat: ${path}: Is a directory`, 'err')
      continue
    }
    for (const line of resolved.node.lines()) term.text(line)
  }
}

function head(args: string[]): void {
  let count = 10
  const rest: string[] = []

  for (let i = 0; i < args.length; i++) {
    const arg = args[i]
    if (arg === '-n') {
      count = Number(args[++i]) || 10
      continue
    }
    if (/^-\d+$/.test(arg)) {
      count = Number(arg.slice(1))
      continue
    }
    rest.push(arg)
  }

  if (!rest.length) {
    term.text('head: missing file operand', 'err')
    return
  }

  for (const path of rest) {
    const resolved = resolvePath(path)
    if (!resolved || resolved.node.kind === 'dir') {
      term.text(`head: ${path}: No such file or directory`, 'err')
      continue
    }
    resolved.node.lines().slice(0, count).forEach((line) => term.text(line))
  }
}

function pwd(): void {
  term.text(cwdPath())
}

function walk(node: VDir, prefix: string, depth: number, showAll: boolean, out: string[]): void {
  const entries = Object.entries(node.children)
    .filter(([name]) => showAll || !name.startsWith('.'))
    .sort((a, b) => a[0].localeCompare(b[0]))

  entries.forEach(([name, child], index) => {
    const last = index === entries.length - 1
    out.push(`${prefix}${last ? '└── ' : '├── '}${name}${child.kind === 'dir' ? '/' : ''}`)
    if (child.kind === 'dir' && depth < 3) {
      walk(child, prefix + (last ? '    ' : '│   '), depth + 1, showAll, out)
    }
  })
}

function tree(args: string[]): void {
  const showAll = args.some((a) => a.includes('a'))
  const target = args.find((a) => !a.startsWith('-')) ?? '.'
  const resolved = resolvePath(target)

  if (!resolved) {
    term.text(`tree: ${target}: No such file or directory`, 'err')
    return
  }
  if (resolved.node.kind === 'file') {
    term.text(target)
    return
  }

  term.text(target === '.' ? '.' : target, 'prompt-path')
  const out: string[] = []
  walk(resolved.node, '', 0, showAll, out)
  out.forEach((line) => term.text(line))

  const dirs = out.filter((l) => l.endsWith('/')).length
  term.blank()
  term.text(`${dirs} directories, ${out.length - dirs} files`, 'dim')
}

function highlight(line: string, re: RegExp): Seg[] {
  const segs: Seg[] = []
  let last = 0
  for (const match of line.matchAll(re)) {
    const index = match.index ?? 0
    if (index > last) segs.push({ text: line.slice(last, index), cls: 'out' })
    segs.push({ text: match[0], cls: 'hi' })
    last = index + match[0].length
  }
  if (last < line.length) segs.push({ text: line.slice(last), cls: 'out' })
  if (!segs.length) segs.push({ text: line, cls: 'out' })
  return segs
}

function grep(args: string[]): void {
  const flags = args.filter((a) => a.startsWith('-'))
  const rest = args.filter((a) => !a.startsWith('-'))
  const numbered = flags.some((f) => f.includes('n'))
  const ignoreCase = flags.some((f) => f.includes('i'))

  if (rest.length < 2) {
    term.text('usage: grep [-n] [-i] <pattern> <file...>', 'err')
    return
  }

  const pattern = rest[0]
  const files = rest.slice(1)
  const re = new RegExp(pattern.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), ignoreCase ? 'gi' : 'g')
  let hits = 0

  for (const path of files) {
    const resolved = resolvePath(path)
    if (!resolved || resolved.node.kind === 'dir') {
      term.text(`grep: ${path}: No such file or directory`, 'err')
      continue
    }
    resolved.node.lines().forEach((line, i) => {
      if (!new RegExp(re.source, re.flags).test(line)) return
      hits++
      const segs: Seg[] = [{ text: `${path}:`, cls: 'prompt-path' }]
      if (numbered) segs.push({ text: `${i + 1}:`, cls: 'dim' })
      segs.push(...highlight(line, re))
      term.segs(segs)
    })
  }

  if (!hits) term.text(`(no matches for "${pattern}")`, 'dim')
}

function find(args: string[]): void {
  const needle = args.find((a) => !a.startsWith('-'))
  if (!needle) {
    term.text('usage: find <name>', 'err')
    return
  }

  const results: string[] = []
  const visit = (node: VDir, prefix: string) => {
    for (const [name, child] of Object.entries(node.children)) {
      const path = prefix ? `${prefix}/${name}` : name
      if (name.includes(needle)) results.push(path)
      if (child.kind === 'dir') visit(child, path)
    }
  }
  visit(vfsTree(), '')
  results.sort()

  if (!results.length) {
    term.text(`find: no match for "${needle}"`, 'dim')
    return
  }
  results.forEach((path) => term.text(`./${path}`, 'out'))
}

export const fsCommands: Command[] = [
  { name: 'ls', group: 'files', desc: 'List directory contents', usage: 'ls [-l] [-a] [path]', run: ls },
  { name: 'cd', group: 'files', desc: 'Change directory', usage: 'cd [path]', run: cd },
  { name: 'pwd', group: 'files', desc: 'Print working directory', run: pwd },
  { name: 'cat', group: 'files', desc: 'Print file contents', usage: 'cat <file...>', run: cat },
  { name: 'head', group: 'files', desc: 'Print the first lines of a file', usage: 'head [-n N] <file>', run: head },
  { name: 'tree', group: 'files', desc: 'List the tree of a directory', usage: 'tree [-a] [path]', run: tree },
  { name: 'grep', group: 'files', desc: 'Search inside files', usage: 'grep [-n] [-i] <pattern> <file...>', run: grep },
  { name: 'find', group: 'files', desc: 'Find files by name', usage: 'find <name>', run: find },
]
