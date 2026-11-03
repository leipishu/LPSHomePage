import { extraCommands } from './extra'
import { fsCommands } from './fs'
import { gitCommands } from './git'
import { registerAll } from './registry'
import { shellCommands } from './shell'
import { systemCommands } from './system'
import { webCommands } from './web'

export {
  aliasEntries,
  allCommands,
  commandByName,
  commandCount,
  commandNames,
  execute,
  parse,
  tokenize,
} from './registry'

export type { Command, CommandGroup } from './types'

/** 在 config 加载完之后调用一次 */
export function initCommands(): void {
  registerAll([
    ...shellCommands,
    ...fsCommands,
    ...systemCommands,
    ...webCommands,
    ...gitCommands,
    ...extraCommands,
  ])
}
