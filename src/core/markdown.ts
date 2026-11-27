import { Marked } from 'marked'
import { ICONS } from '@/components/icons'
import { escapeHtml, highlight } from './highlight'

/**
 * 统一的 Markdown 渲染。
 *
 * 代码块包成「语言标签 + 复制按钮 + 代码区」的结构，
 * 高亮在构建时就做完，运行时不跑解析器。
 */

function icon(name: 'copy' | 'check'): string {
  const def = ICONS[name]
  return `<svg class="code-icon" viewBox="${def.viewBox}" width="14" height="14" aria-hidden="true" focusable="false"><path d="${def.d}" fill="currentColor"/></svg>`
}

const md = new Marked({ gfm: true, breaks: false })

md.use({
  renderer: {
    code({ text, lang }) {
      const { html, language } = highlight(text, lang)
      // 没写语言或认不出来时，不显示标签，只留复制按钮
      const label = language === 'text' ? '' : language
      return [
        `<div class="code-block" data-lang="${escapeHtml(label)}">`,
        '<div class="code-head">',
        `<span class="code-lang">${escapeHtml(label)}</span>`,
        '<button class="code-copy" type="button" data-state="idle" data-labeled="false">',
        icon('copy'),
        icon('check'),
        '</button>',
        '</div>',
        `<pre class="code-pre"><code class="hljs">${html}</code></pre>`,
        '</div>',
      ].join('')
    },
  },
})

export function renderMarkdown(src: string): string {
  return md.parse(src) as string
}
