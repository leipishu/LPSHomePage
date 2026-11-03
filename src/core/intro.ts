import { cfg } from './config'
import { prefersReducedMotion, randomBetween, sleep } from './env'
import { promptSegs } from './prompt'
import { term } from './term'
import type { Seg } from '@/types/term'

function applyVars(text: string): string {
  const c = cfg()
  return text
    .replace(/\{linksCount\}/g, String(c.links.length))
    .replace(/\{username\}/g, c.profile.username)
}

function placeholderSeg(name: string, cls: string): Seg {
  const c = cfg()
  if (name === 'username') return { text: c.profile.username, cls }
  if (name === 'signature') return { text: c.profile.signature, cls }
  return { text: '', cls }
}

/** 开场动画：一行一行往外打，像真的在登录一台机器 */
export async function playIntro(): Promise<void> {
  const intro = cfg().intro
  if (!intro.enabled) return

  const instant = prefersReducedMotion()
  if (!instant) await sleep(intro.startDelay ?? 500)

  for (const step of intro.lines) {
    switch (step.type) {
      case 'blank':
        term.blank()
        break
      case 'output':
        term.text(applyVars(step.text))
        break
      case 'command':
        term.segs([...promptSegs(), { text: step.text, cls: 'cmd' }])
        break
      case 'placeholder':
        term.segs([placeholderSeg(step.placeholder, step.cls ?? 'out')])
        break
      case 'links':
        cfg().links.forEach((item) => term.link(item))
        break
      default:
        break
    }

    if (!instant) {
      const range = step.type === 'command' ? intro.commandDelay : intro.lineDelay
      await sleep(randomBetween(range[0], range[1]))
    }
  }
}
