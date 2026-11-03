import { asset } from '@/core/asset'
import { cfg } from '@/core/config'
import { term } from '@/core/term'
import type { GitCommit } from '@/types/config'
import type { Command } from './types'

interface GitLog {
  branch: string
  remote: string
  commits: GitCommit[]
}

let cache: GitLog | null = null
let pending: Promise<GitLog> | null = null

/** 优先读构建期导出的真实提交记录，取不到就用 config.json 里的快照 */
function loadLog(): Promise<GitLog> {
  if (cache) return Promise.resolve(cache)
  if (pending) return pending

  pending = fetch(asset('git-log.json'), { cache: 'no-cache' })
    .then((res) => (res.ok ? (res.json() as Promise<GitLog>) : Promise.reject(new Error('missing'))))
    .then((data) => {
      if (!Array.isArray(data.commits) || !data.commits.length) throw new Error('empty')
      cache = data
      return data
    })
    .catch(() => {
      const git = cfg().git
      cache = { branch: git.branch, remote: git.remote, commits: git.commits }
      return cache
    })
    .finally(() => {
      pending = null
    })

  return pending
}

async function log(args: string[]): Promise<void> {
  const { commits } = await loadLog()
  const oneline = args.includes('--oneline') || args.includes('-1')
  const at = args.indexOf('-n')
  const limit = at === -1 ? commits.length : Number(args[at + 1]) || commits.length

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

async function status(): Promise<void> {
  const { branch, remote } = await loadLog()
  term.text(`On branch ${branch}`)
  term.text(`Your branch is up to date with 'origin/${branch}'.`)
  term.blank()
  term.text('nothing to commit, working tree clean', 'ok')
  if (!remote) term.text('no remote configured', 'warn')
}

async function branch(): Promise<void> {
  const { branch } = await loadLog()
  term.segs([
    { text: '* ', cls: 'ok' },
    { text: branch, cls: 'ok' },
  ])
}

async function remote(): Promise<void> {
  const { remote } = await loadLog()
  if (!remote) {
    term.text('no remote configured', 'warn')
    return
  }
  term.text(`origin\t${remote} (fetch)`)
  term.text(`origin\t${remote} (push)`)
}

function git(args: string[]): void | Promise<void> {
  const sub = args[0]

  switch (sub) {
    case 'log':
      return log(args.slice(1))
    case 'status':
      return status()
    case 'branch':
      return branch()
    case 'remote':
      return remote()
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
