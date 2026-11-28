/**
 * 短动态解析。
 *
 * 格式：新条目在最上面，条目之间用 `---` 分隔，每条首行是 `YYYY-MM-DD HH:mm`。
 * 这里只做纯解析，不依赖 Vite，构建脚本（生成 notes.xml）也用它。
 */

export interface RawNote {
  id: string
  date: string
  time: string
  body: string
  /** 写在日期行上的 #标签 */
  tags: string[]
}

const HEAD = /^(\d{4}-\d{2}-\d{2})(?:[ T](\d{1,2}:\d{2}))?/

export function parseNotes(raw: string): RawNote[] {
  const used = new Map<string, number>()

  return raw
    .split(/\r?\n\s*-{3,}\s*\r?\n/)
    .map((chunk) => chunk.trim())
    .filter(Boolean)
    .map((chunk) => {
      const lines = chunk.split(/\r?\n/)
      const match = HEAD.exec(lines[0].trim())
      if (!match) return null

      const date = match[1]
      const time = match[2] ?? '00:00'
      const body = lines.slice(1).join('\n').trim()
      if (!body) return null

      // 日期行后面可以跟 #标签，正文里的标签另外再扫
      const rest = lines[0].slice(match[0].length)
      const tags = [...rest.matchAll(/#([\p{L}\p{N}_-]+)/gu)].map((m) => m[1])

      const base = `${date}-${time.replace(':', '')}`
      const seen = used.get(base) ?? 0
      used.set(base, seen + 1)

      return {
        id: seen ? `${base}-${seen + 1}` : base,
        date,
        time,
        body,
        tags,
      }
    })
    .filter((note): note is RawNote => note !== null)
}
