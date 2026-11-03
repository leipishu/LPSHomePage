import { cfg } from '@/core/config'
import { term } from '@/core/term'
import type { Command } from './types'

function log(args: string[]): void {
  const commits = cfg().git.commits
  const oneline = args.includes('--oneline') || args.includes('-1')
  const limit = args.includes('-n') ? Number(args[args.indexOf('-n') + 1]) || commits.length : commits.length

  commits.slice(0, limit).forEach((commit) => {
    if (oneline) {
      term.segs([
        { text: commit.hash + ' ', cls: 'warn' },
        { text: commit.msg, cls: 'out' },
      ])
      return
    }
    term.segs([{ text: `commit ${commit.hash}`, cls: 'warn' }])
    term.text(`    ${commit.msg}`)
    term.blank()
  })
}

function status(): void {
  const git = cfg().git
  term.text(`On branch ${git.branch}`)
  term.text(`Your branch is up to date with 'origin/${git.branch}'.`)
  term.blank()
  term.text('nothing to commit, working tree clean', 'ok')
}

function branch(): void {
  term.segs([
    { text: '* ', cls: 'ok' },
    { text: cfg().git.branch, cls: 'ok' },
  ])
}

function remote(): void {
  term.text(`origin\t${cfg().git.remote} (fetch)`)
  term.text(`origin\t${cfg().git.remote} (push)`)
}

function git(args: string[]): void {
  const sub = args[0]

  switch (sub) {
    case 'log':
      log(args.slice(1))
      return
    case 'status':
      status()
      return
    case 'branch':
      branch()
      return
    case 'remote':
      remote()
      return
    case undefined:
      term.text('usage: git <log|status|branch|remote>', 'err')
      return
    default:
      term.text(`git: '${sub}' is not a git command. See 'git --help'.`, 'err')
  }
}

export const gitCommands: Command[] = [
  { name: 'git', group: 'extra', desc: 'Show the history of this page', usage: 'git <log|status|branch|remote>', run: git },
]
