import { cfg } from '@/core/config'
import { term } from '@/core/term'
import { cwdPath } from '@/core/vfs'
import { commandCount } from './registry'
import type { Command } from './types'

const startedAt = Date.now()

function pad2(n: number): string {
  return String(n).padStart(2, '0')
}

function uptimeString(): string {
  const total = Math.floor((Date.now() - startedAt) / 1000)
  const h = Math.floor(total / 3600)
  const m = Math.floor((total % 3600) / 60)
  const s = total % 60
  return `${pad2(h)}:${pad2(m)}:${pad2(s)}`
}

function neofetch(): void {
  const c = cfg()
  const n = c.neofetch
  const theme = document.documentElement.getAttribute('data-theme') ?? '-'

  term.segs([
    { text: c.profile.username, cls: 'brand' },
    { text: '@', cls: 'prompt-sym' },
    { text: 'localhost', cls: 'prompt-path' },
  ])
  term.text('─'.repeat(32), 'dim')

  term.field('OS', n.os, 11)
  term.field('Host', n.host, 11)
  term.field('Kernel', n.kernel, 11)
  term.field('Shell', n.shell, 11)
  term.field('Terminal', n.terminal, 11)
  term.field('Theme', theme, 11)
  term.field('Resolution', `${window.innerWidth}x${window.innerHeight}`, 11)
  term.field('Uptime', uptimeString(), 11)
  term.field('Commands', String(commandCount()), 11)
  term.field('Links', String(c.links.length), 11)
}

function uname(args: string[]): void {
  const n = cfg().neofetch
  if (!args.includes('-a')) {
    term.text('LEIPISHU')
    return
  }
  term.text(
    `LEIPISHU ${n.host} ${n.kernel} #1 SMP PREEMPT_DYNAMIC ${new Date().toDateString()} x86_64 GNU/Linux`,
  )
}

function uptime(): void {
  const now = new Date()
  const clock = `${pad2(now.getHours())}:${pad2(now.getMinutes())}:${pad2(now.getSeconds())}`
  const mins = Math.floor((Date.now() - startedAt) / 60000)
  const load = [0.14, 0.09, 0.05].map((v) => v.toFixed(2)).join(', ')
  term.text(`${clock} up ${mins} min, 1 user, load average: ${load}`)
}

function ps(): void {
  const rows = [
    ['1', 'pts/0', '00:00:00', 'bash'],
    ['42', 'pts/0', '00:00:01', 'node vite'],
    ['87', 'pts/0', '00:00:00', 'vue-tsc --watch'],
    ['121', 'pts/0', '00:00:03', 'snake --autopilot'],
    ['205', 'pts/0', '00:00:00', 'ps'],
  ]

  term.text('  PID TTY          TIME CMD', 'dim')
  for (const [pid, tty, time, cmd] of rows) {
    term.segs([
      { text: pid.padStart(5), cls: 'dim' },
      { text: ` ${tty.padEnd(9)}`, cls: 'out' },
      { text: `${time.padStart(8)} `, cls: 'dim' },
      { text: cmd, cls: 'out' },
    ])
  }
}

function df(): void {
  const lines = [
    ['Filesystem', 'Size', 'Used', 'Avail', 'Use%', 'Mounted on'],
    ['/dev/sda1', '20G', '7.2G', '12G', '38%', '/'],
    ['tmpfs', '2.0G', '0', '2.0G', '0%', '/dev/shm'],
    ['/dev/sda2', '96G', '61G', '35G', '64%', '/home'],
  ]
  const widths = [14, 6, 6, 6, 6]

  term.text(lines[0].map((cell, i) => cell.padEnd(widths[i] ?? 0)).join(''), 'dim')
  for (const row of lines.slice(1)) {
    term.text(row.map((cell, i) => cell.padEnd(widths[i] ?? 0)).join(''))
  }
}

function free(): void {
  const lines = [
    '              total        used        free      shared  buff/cache   available',
    'Mem:           7.7G        2.1G        3.2G         64M        2.4G        5.1G',
    'Swap:          2.0G          0B        2.0G',
  ]
  term.text(lines[0], 'dim')
  lines.slice(1).forEach((line) => term.text(line))
}

function env(): void {
  const c = cfg()
  const theme = document.documentElement.getAttribute('data-theme') ?? '-'
  const vars: [string, string][] = [
    ['USER', c.profile.username.toLowerCase()],
    ['HOME', '/home/leipishu'],
    ['PWD', cwdPath()],
    ['SHELL', c.neofetch.shell],
    ['TERM', 'xterm-256color'],
    ['THEME', theme],
    ['LANG', 'en_US.UTF-8'],
    ['EDITOR', 'vim'],
  ]
  vars.forEach(([key, value]) => term.text(`${key}=${value}`))
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => window.setTimeout(resolve, ms))
}

function pseudoRandom(seed: string, index: number): number {
  let h = index * 2654435761
  for (const ch of seed) h = (h * 31 + ch.charCodeAt(0)) >>> 0
  return h
}

async function ping(args: string[]): Promise<void> {
  const host = args[0]
  if (!host) {
    term.text('usage: ping <host>', 'err')
    return
  }

  const ip = `${pseudoRandom(host, 1) % 223}.${pseudoRandom(host, 2) % 255}.${pseudoRandom(host, 3) % 255}.${pseudoRandom(host, 4) % 255}`
  term.text(`PING ${host} (${ip}) 56(84) bytes of data.`)

  const times: number[] = []
  for (let seq = 1; seq <= 4; seq++) {
    await sleep(seq === 1 ? 120 : 420)
    const ttl = 48 + (pseudoRandom(host, seq) % 12)
    const time = 18 + (pseudoRandom(host, seq + 8) % 60) + Number((Math.random() * 0.9).toFixed(1))
    times.push(time)
    term.segs([
      { text: `64 bytes from ${ip}: `, cls: 'out' },
      { text: `icmp_seq=${seq} ttl=${ttl} time=${time.toFixed(1)} ms`, cls: 'ok' },
    ])
  }

  const min = Math.min(...times)
  const max = Math.max(...times)
  const avg = times.reduce((a, b) => a + b, 0) / times.length
  const mdev = Math.sqrt(times.reduce((a, b) => a + (b - avg) ** 2, 0) / times.length)

  term.blank()
  term.text(`--- ${host} ping statistics ---`)
  term.text('4 packets transmitted, 4 received, 0% packet loss, time 3003ms')
  term.text(`rtt min/avg/max/mdev = ${min.toFixed(1)}/${avg.toFixed(1)}/${max.toFixed(1)}/${mdev.toFixed(1)} ms`, 'dim')
}

export const systemCommands: Command[] = [
  { name: 'neofetch', group: 'system', desc: 'Display system information', aliases: ['info'], run: neofetch },
  { name: 'uname', group: 'system', desc: 'Print system information', usage: 'uname [-a]', run: uname },
  { name: 'uptime', group: 'system', desc: 'Show how long the page has been up', run: uptime },
  { name: 'ps', group: 'system', desc: 'List running processes', run: ps },
  { name: 'df', group: 'system', desc: 'Show disk usage', usage: 'df [-h]', run: df },
  { name: 'free', group: 'system', desc: 'Show memory usage', usage: 'free [-h]', run: free },
  { name: 'env', group: 'system', desc: 'Print environment variables', run: env },
  { name: 'ping', group: 'system', desc: 'Ping a host (simulated)', usage: 'ping <host>', run: ping },
]
