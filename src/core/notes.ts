import { toPlain } from './frontmatter'
import { renderMarkdown } from './markdown'
import { parseNotes } from './note-parse'

export interface Note {
  id: string
  date: string
  time: string
  html: string
  text: string
  tags: string[]
}

const modules = import.meta.glob('../content/notes.md', {
  query: '?raw',
  import: 'default',
  eager: true,
}) as Record<string, string>

const TAG = /(?:^|\s)#([\p{L}\p{N}_-]+)/gu

const notes: Note[] = parseNotes(Object.values(modules)[0] ?? '')
  .map((note) => ({
    id: note.id,
    date: note.date,
    time: note.time,
    html: renderMarkdown(note.body),
    text: toPlain(note.body),
    tags: [...new Set([...note.tags, ...[...note.body.matchAll(TAG)].map((m) => m[1])])],
  }))
  // 文件里本来就是新的在上，这里再排一次，防止手滑
  .sort((a, b) => (a.date === b.date ? (a.time < b.time ? 1 : -1) : a.date < b.date ? 1 : -1))

export function allNotes(): Note[] {
  return notes
}

export function shortClock(time: string): string {
  return time
}

/** 时间轴左侧的日期，省略年份 */
export function shortDay(date: string): string {
  const [, m, d] = date.split('-')
  return `${Number(m)}.${Number(d)}`
}
