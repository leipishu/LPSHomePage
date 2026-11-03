import { cfg } from '@/core/config'
import { startMatrix } from '@/core/matrix'
import { startPlayer } from '@/core/snake'
import { term } from '@/core/term'
import type { Command } from './types'

function game(): void {
  const c = cfg()
  term.text(c.text.gameStarting)
  term.text(c.text.gameHelp)
  window.setTimeout(() => startPlayer(), 400)
}

function coffee(): void {
  term.blank()
  term.text('      ( (', 'warn')
  term.text('       ) )', 'warn')
  term.text('    ........', 'warn')
  term.text('    |      |]', 'warn')
  term.text('    \\      /', 'warn')
  term.text('     `----\'', 'warn')
  term.blank()
  term.text("HTTP 418: I'm a teapot.", 'dim')
}

function rm(args: string[]): void {
  const recursive = args.some((a) => a.includes('r') || a.includes('R'))
  const force = args.some((a) => a.includes('f'))
  const targets = args.filter((a) => !a.startsWith('-'))

  if (!targets.length) {
    term.text('rm: missing operand', 'err')
    return
  }

  const root = targets.some((t) => t === '/' || t === '~' || t === '*')
  if (root && recursive && force) {
    term.text("rm: it's a static page. nothing to delete.", 'warn')
    return
  }

  for (const target of targets) {
    term.text(`rm: cannot remove '${target}': Read-only file system`, 'err')
  }
}

export const extraCommands: Command[] = [
  {
    name: 'game',
    group: 'extra',
    desc: 'Play the snake game',
    aliases: ['play', 'snake'],
    run: game,
  },
  {
    name: 'matrix',
    group: 'extra',
    desc: 'Enter the matrix',
    aliases: ['neo'],
    run: () => startMatrix(),
  },
  {
    name: 'coffee',
    group: 'extra',
    desc: 'Brew a cup',
    hidden: true,
    run: coffee,
  },
  {
    name: 'rm',
    group: 'extra',
    desc: 'Remove files',
    usage: 'rm [-rf] <path>',
    hidden: true,
    run: rm,
  },
]
