import type { Directive } from 'vue'
import { prefersReducedMotion } from './env'

interface RevealEl extends HTMLElement {
  _io?: IntersectionObserver
}

/**
 * 滚动进入视口时揭示。初始的隐藏状态由 JS 添加，
 * 所以脚本没跑或减少动态效果时，内容始终可见。
 */
export const vReveal: Directive<RevealEl, number | undefined> = {
  mounted(el, binding) {
    if (prefersReducedMotion()) return

    // 比视口高出一大截的块（比如长文章正文）不做入场动画。
    // 这类元素的最大可见比例永远到不了阈值，加了 reveal 就一直是透明的。
    if (el.getBoundingClientRect().height > window.innerHeight * 1.2) return

    el.classList.add('reveal')
    const delay = Number(binding.value ?? 0)
    if (delay) el.style.transitionDelay = `${delay}ms`

    const io = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (!entry.isIntersecting) continue
          el.classList.add('is-in')
          io.disconnect()
        }
      },
      { rootMargin: '0px 0px -8% 0px', threshold: 0 },
    )

    io.observe(el)
    el._io = io
  },
  unmounted(el) {
    el._io?.disconnect()
  },
}
