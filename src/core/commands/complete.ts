import { commandNames, commandByName } from './registry'
import { completePath } from '@/core/vfs'

/** 命令名补全 */
export function completeCommand(partial: string): string[] {
  return commandNames()
    .filter((name) => name.startsWith(partial))
    .sort()
}

/** 参数补全：目前只对文件类命令生效 */
export function completeArgs(command: string, partial: string): string[] {
  const cmd = commandByName(command)
  if (!cmd) return []
  if (cmd.group !== 'files' || cmd.name === 'pwd') return []
  return completePath(partial)
}
