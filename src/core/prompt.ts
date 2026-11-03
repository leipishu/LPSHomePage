import { cfg } from './config'
import { promptCwd } from './vfs'
import type { Seg } from '@/types/term'

/** 提示符：user:path$ */
export function promptSegs(): Seg[] {
  const p = cfg().profile
  return [
    { text: p.promptUser, cls: 'prompt-user' },
    { text: ':', cls: 'prompt-sym' },
    { text: promptCwd.value, cls: 'prompt-path' },
    { text: '$ ', cls: 'prompt-sym' },
  ]
}
