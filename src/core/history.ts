const entries: string[] = []

export const history = {
  push(cmd: string): void {
    const value = cmd.trim()
    if (!value) return
    // 连续重复的不记，和 bash HISTCONTROL=ignoredups 一个意思
    if (entries[entries.length - 1] === value) return
    entries.push(value)
  },
  all(): string[] {
    return entries.slice()
  },
  at(index: number): string {
    return entries[index] ?? ''
  },
  size(): number {
    return entries.length
  },
}
