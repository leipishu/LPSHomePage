export type CommandGroup = 'shell' | 'files' | 'system' | 'web' | 'extra'

export interface Command {
  name: string
  desc: string
  group: CommandGroup
  /** 用法，显示在 man 里；不填则用命令名 */
  usage?: string
  aliases?: string[]
  /** 不在 help 里出现（彩蛋用） */
  hidden?: boolean
  run: (args: string[]) => void | Promise<void>
}
