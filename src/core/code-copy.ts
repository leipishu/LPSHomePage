import { copy } from './site'

/**
 * 代码块的复制按钮。
 *
 * 用事件委托，不逐个绑定——文章里的代码块是渲染时生成的，
 * 组件挂载时还拿不到这些节点。
 */

let installed = false
let timer = 0

/** 剪贴板 API 在非 HTTPS 或旧浏览器上不可用，退回到选中 + 复制 */
async function copyText(text: string): Promise<void> {
  if (navigator.clipboard?.writeText) {
    try {
      await navigator.clipboard.writeText(text)
      return
    } catch {
      /* 落到下面的兜底 */
    }
  }

  const area = document.createElement('textarea')
  area.value = text
  area.setAttribute('readonly', '')
  area.style.position = 'fixed'
  area.style.top = '-1000px'
  document.body.appendChild(area)
  area.select()
  const ok = document.execCommand('copy')
  document.body.removeChild(area)
  if (!ok) throw new Error('copy failed')
}

function setState(button: HTMLElement, state: 'idle' | 'done'): void {
  button.dataset.state = state
  button.dataset.labeled = 'true'
  button.setAttribute('aria-label', state === 'done' ? copy().post.copied : copy().post.copyCode)
}

export function installCodeCopy(): void {
  if (installed) return
  installed = true

  // 代码块是 v-html 渲染的，出现时机不确定，用观察器补标签
  const observer = new MutationObserver(() => {
    if (document.querySelector('.code-copy[data-labeled="false"]')) labelCodeButtons()
  })
  observer.observe(document.body, { childList: true, subtree: true })

  document.addEventListener('click', (event) => {
    const button = (event.target as HTMLElement | null)?.closest<HTMLElement>('.code-copy')
    if (!button) return

    const block = button.closest('.code-block')
    const code = block?.querySelector('code')
    if (!code) return

    const text = code.textContent ?? ''
    void copyText(text)
      .then(() => {
        window.clearTimeout(timer)
        setState(button, 'done')
        timer = window.setTimeout(() => setState(button, 'idle'), 1500)
      })
      .catch(() => {
        /* 没有剪贴板权限就算了 */
      })
  })
}

/** 把按钮的无障碍标签补上（文案来自配置，渲染时还读不到） */
export function labelCodeButtons(root: ParentNode = document): void {
  root.querySelectorAll<HTMLElement>('.code-copy').forEach((button) => {
    if (button.dataset.state !== 'done') setState(button, 'idle')
  })
}
