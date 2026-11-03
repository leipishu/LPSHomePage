import { cfg } from '@/core/config'
import { term } from '@/core/term'
import type { Command } from './types'

const byName = new Map<string, Command>()
/** 别名 → 目标 token（可能带参数，如 ll → ['ls', '-l']） */
const aliases = new Map<string, string[]>()
let all: Command[] = []
let built = false

export function tokenize(input: string): string[] {
  const out: string[] = []
  let cur = ''
  let quote: '"' | "'" | null = null

  for (const ch of input) {
    if (quote) {
      if (ch === quote) quote = null
      else cur += ch
      continue
    }
    if (ch === '"' || ch === "'") {
      quote = ch
      continue
    }
    if (/\s/.test(ch)) {
      if (cur) {
        out.push(cur)
        cur = ''
      }
      continue
    }
    cur += ch
  }
  if (cur) out.push(cur)
  return out
}

export function registerAll(list: Command[]): void {
  all = list
  byName.clear()
  aliases.clear()

  for (const cmd of list) {
    byName.set(cmd.name, cmd)
    for (const alias of cmd.aliases ?? []) aliases.set(alias, [cmd.name])
  }

  for (const [alias, target] of Object.entries(cfg().aliases ?? {})) {
    const tokens = tokenize(target)
    if (tokens.length && byName.has(tokens[0])) aliases.set(alias, tokens)
  }

  built = true
}

export function ensureRegistry(): void {
  if (!built) throw new Error('command registry is not initialised')
}

export function allCommands(): Command[] {
  return all
}

export function commandByName(name: string): Command | undefined {
  return byName.get(name)
}

export function aliasEntries(): [string, string[]][] {
  return [...aliases.entries()].sort((a, b) => a[0].localeCompare(b[0]))
}

/** 用于 Tab 补全，默认不暴露 hidden 的彩蛋命令 */
export function commandNames(includeHidden = false): string[] {
  const names = [...byName.values()]
    .filter((cmd) => includeHidden || !cmd.hidden)
    .map((cmd) => cmd.name)

  const aliasNames = [...aliases.entries()]
    .filter(([, target]) => includeHidden || !byName.get(target[0])?.hidden)
    .map(([alias]) => alias)

  return [...names, ...aliasNames]
}

export function commandCount(): number {
  return byName.size
}

/** 解析一行输入，返回命令与参数（已展开别名） */
export function parse(raw: string): { cmd: Command; args: string[] } | null {
  const tokens = tokenize(raw.trim())
  if (!tokens.length) return null

  let name = tokens[0]
  let args = tokens.slice(1)

  const alias = aliases.get(name)
  if (alias) {
    name = alias[0]
    args = [...alias.slice(1), ...args]
  }

  const cmd = byName.get(name)
  if (!cmd) return null
  return { cmd, args }
}

export async function execute(raw: string): Promise<void> {
  const input = raw.trim()
  if (!input) return

  const parsed = parse(input)
  if (!parsed) {
    const name = tokenize(input)[0] ?? input
    term.text(cfg().text.commandNotFound.replace('{cmd}', name), 'err')
    term.text(cfg().text.typeHelpHint)
    return
  }

  try {
    await parsed.cmd.run(parsed.args)
  } catch (err) {
    term.error(err instanceof Error ? err.message : String(err))
  }
}
