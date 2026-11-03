import { cfg } from '@/core/config'
import { history } from '@/core/history'
import { term } from '@/core/term'
import { cycleTheme, currentTheme, setTheme } from '@/composables/useTheme'
import { aliasEntries, allCommands, commandByName } from './registry'
import type { Command, CommandGroup } from './types'

const GROUP_ORDER: CommandGroup[] = ['shell', 'files', 'system', 'web', 'extra']

function help(): void {
  const c = cfg()
  term.blank()
  term.text(c.text.helpHeader)

  for (const group of GROUP_ORDER) {
    const list = allCommands()
      .filter((cmd) => cmd.group === group && !cmd.hidden)
      .sort((a, b) => a.name.localeCompare(b.name))
    if (!list.length) continue

    term.blank()
    term.text(`  ${group}`, 'dim')
    for (const cmd of list) {
      const desc = c.commands?.[cmd.name] ?? cmd.desc
      term.segs([
        { text: `    ${cmd.name.padEnd(12)}`, cls: 'prompt-path' },
        { text: desc, cls: 'out' },
      ])
    }
  }

  const aliases = aliasEntries()
  term.blank()
  if (aliases.length) {
    term.text('Aliases  ' + aliases.map(([a, t]) => `${a} → ${t.join(' ')}`).join('   '), 'dim')
  }
  term.text(c.text.shortcutsLine, 'dim')
  term.blank()
}

function man(args: string[]): void {
  if (!args.length) {
    help()
    return
  }
  const cmd = commandByName(args[0])
  if (!cmd) {
    term.error(`man: no manual entry for ${args[0]}`)
    return
  }

  const title = cmd.name.toUpperCase()
  term.blank()
  term.segs([
    { text: `${title}(1)`.padEnd(28), cls: 'dim' },
    { text: 'User Commands'.padEnd(28), cls: 'dim' },
    { text: `${title}(1)`, cls: 'dim' },
  ])
  term.blank()
  term.text('NAME', 'prompt-path')
  term.text(`    ${cmd.name} - ${cmd.desc}`)
  term.blank()
  term.text('SYNOPSIS', 'prompt-path')
  term.text(`    ${cmd.usage ?? cmd.name}`)
  if (cmd.aliases?.length) {
    term.blank()
    term.text('ALIASES', 'prompt-path')
    term.text(`    ${cmd.aliases.join(', ')}`)
  }
  term.blank()
}

function which(args: string[]): void {
  if (!args.length) {
    term.error('which: missing command name')
    return
  }
  const cmd = commandByName(args[0])
  if (!cmd) {
    term.text(`which: no ${args[0]} in (/usr/local/bin:/usr/bin:/bin)`, 'err')
    return
  }
  term.text(`/usr/local/bin/${cmd.name}`, 'ok')
}

function showHistory(): void {
  const list = history.all()
  if (!list.length) {
    term.text('(no history)')
    return
  }
  list.forEach((cmd, i) => {
    term.segs([
      { text: String(i + 1).padStart(5) + '  ', cls: 'dim' },
      { text: cmd, cls: 'out' },
    ])
  })
}

function themeCmd(args: string[]): void {
  const c = cfg()

  if (!args.length || args[0] === 'list') {
    term.text(c.text.themeListHeader)
    for (const t of c.themes) {
      const mark = currentTheme.value === t.id ? ' *' : ''
      term.segs([
        { text: `  ${t.id.padEnd(12)}`, cls: 'prompt-path' },
        { text: t.name + mark, cls: mark ? 'ok' : 'out' },
      ])
    }
    term.text(c.text.themeUsage, 'dim')
    return
  }

  if (args[0] === 'next') {
    term.text(c.text.themeSwitched.replace('{id}', cycleTheme()), 'out')
    return
  }

  const id = args[0].toLowerCase()
  if (!setTheme(id)) {
    term.text(c.text.themeNotFound.replace('{id}', id), 'err')
    return
  }
  term.text(c.text.themeSwitched.replace('{id}', id), 'out')
}

function sudo(): void {
  const c = cfg()
  term.text(c.text.sudoPrompt)
  window.setTimeout(() => {
    term.text(c.text.sudoFail, 'err')
  }, 750)
}

export const shellCommands: Command[] = [
  {
    name: 'help',
    group: 'shell',
    desc: 'List available commands',
    aliases: ['?'],
    run: help,
  },
  {
    name: 'man',
    group: 'shell',
    desc: 'Show the manual page of a command',
    usage: 'man <command>',
    run: man,
  },
  {
    name: 'which',
    group: 'shell',
    desc: 'Locate a command',
    usage: 'which <command>',
    run: which,
  },
  {
    name: 'history',
    group: 'shell',
    desc: 'Show command history',
    aliases: ['hist'],
    run: showHistory,
  },
  {
    name: 'clear',
    group: 'shell',
    desc: 'Clear the screen',
    aliases: ['cls'],
    run: () => term.clear(),
  },
  {
    name: 'echo',
    group: 'shell',
    desc: 'Print arguments',
    usage: 'echo <text>',
    run: (args) => term.text(args.join(' ')),
  },
  {
    name: 'date',
    group: 'shell',
    desc: 'Show current date and time',
    run: () => term.text(new Date().toString()),
  },
  {
    name: 'whoami',
    group: 'shell',
    desc: 'Print current user',
    run: () => term.text(cfg().profile.username, 'brand'),
  },
  {
    name: 'signature',
    group: 'shell',
    desc: 'Print personal signature',
    aliases: ['sig'],
    run: () => term.text(cfg().profile.signature, 'sign'),
  },
  {
    name: 'banner',
    group: 'shell',
    desc: 'Print the ASCII banner',
    run: () => {
      term.blank()
      term.banner(cfg().banner.join('\n'))
    },
  },
  {
    name: 'welcome',
    group: 'shell',
    desc: 'Print the welcome message',
    run: () => {
      const c = cfg()
      term.text(c.text.welcomeLine1)
      term.blank()
      term.segs([
        { text: c.profile.username, cls: 'brand' },
        { text: '  ' },
        { text: c.profile.signature, cls: 'sign' },
      ])
      term.blank()
      term.text(c.text.welcomeLine2)
      term.text(c.text.welcomeLine3)
      term.blank()
    },
  },
  {
    name: 'theme',
    group: 'shell',
    desc: 'Switch color theme',
    usage: 'theme [name|next|list]',
    run: themeCmd,
  },
  {
    name: 'license',
    group: 'shell',
    desc: 'Print the open-source license',
    run: () => {
      const c = cfg()
      term.text(c.text.licenseLine1.replace('{username}', c.profile.username))
      term.text(c.text.licenseLine2)
      term.text(c.text.licenseLine3)
      term.text(c.text.licenseLine4)
    },
  },
  {
    name: 'sudo',
    group: 'shell',
    desc: 'Try it',
    hidden: true,
    run: sudo,
  },
  {
    name: 'exit',
    group: 'shell',
    desc: 'Try it',
    hidden: true,
    run: () => term.text(cfg().text.exitMsg),
  },
]
