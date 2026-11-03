/**
 * 把仓库的真实提交记录导出成 public/git-log.json，
 * 供终端里的 `git log` 读取。dev / build 前自动执行。
 * 没有 git 或不在仓库里时静默跳过，前端会退回 config.json 里的静态列表。
 */
import { execFileSync } from 'node:child_process'
import { writeFileSync, mkdirSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const outFile = resolve(root, 'public/git-log.json')
const SEP = '\u001f'
const LIMIT = 40

function git(args) {
  return execFileSync('git', args, {
    cwd: root,
    encoding: 'utf8',
    stdio: ['ignore', 'pipe', 'ignore'],
  }).trim()
}

try {
  const raw = git(['log', `-n${LIMIT}`, `--pretty=format:%h${SEP}%s`])
  const commits = raw
    .split('\n')
    .filter(Boolean)
    .map((line) => {
      const [hash, msg] = line.split(SEP)
      return { hash, msg }
    })

  if (!commits.length) throw new Error('empty log')

  let branch = 'main'
  let remote = ''
  try {
    branch = git(['rev-parse', '--abbrev-ref', 'HEAD'])
  } catch {
    /* 游离 HEAD 时忽略 */
  }
  try {
    remote = git(['config', '--get', 'remote.origin.url'])
  } catch {
    /* 没有 remote 时忽略 */
  }

  mkdirSync(dirname(outFile), { recursive: true })
  writeFileSync(outFile, JSON.stringify({ branch, remote, commits }, null, 2) + '\n')
  console.log(`[gen-git] ${commits.length} commits -> public/git-log.json`)
} catch (err) {
  console.warn(`[gen-git] skipped: ${err instanceof Error ? err.message : err}`)
}
