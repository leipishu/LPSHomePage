import { reactive } from 'vue'
import type { LinkLine, Seg, TermLine } from '@/types/term'

interface TermState {
  lines: TermLine[]
  /** 开场动画结束后才允许输入 */
  ready: boolean
}

export const termState = reactive<TermState>({
  lines: [],
  ready: false,
})

let seq = 0

function push(line: TermLine): void {
  termState.lines.push(line)
}

function text(content: string, cls = 'out'): void {
  push({ id: ++seq, type: 'text', segs: [{ text: content, cls }] })
}

function segs(parts: Seg[]): void {
  push({ id: ++seq, type: 'text', segs: parts })
}

function blank(): void {
  text('\u00a0')
}

function banner(content: string): void {
  push({ id: ++seq, type: 'banner', text: content })
}

function link(item: LinkLine): void {
  push({ id: ++seq, type: 'link', link: item })
}

/** 回显一条用户敲下的命令（不含执行） */
function echo(promptSegs: Seg[], cmd: string): void {
  segs([...promptSegs, { text: cmd, cls: 'cmd' }])
}

function error(message: string): void {
  text(`error: ${message}`, 'err')
}

function clear(): void {
  termState.lines.length = 0
}

/** 两列对齐输出，label 走 prompt-path 配色，和 neofetch 保持一致 */
function field(label: string, value: string, width = 10): void {
  segs([
    { text: label.padEnd(width), cls: 'prompt-path' },
    { text: value, cls: 'out' },
  ])
}

export const term = {
  lines: termState.lines,
  text,
  segs,
  blank,
  banner,
  link,
  echo,
  error,
  clear,
  field,
}
