import { Marked } from 'marked'
import { ICONS } from '@/components/icons'
import { escapeHtml, highlight } from './highlight'

/**
 * 统一的 Markdown 渲染。
 *
 * 两处扩展：
 *   1. 代码块包成「语言标签 + 复制按钮 + 代码区」，高亮在构建时就做完；
 *   2. 引用块里的 `> [!TIP]` 识别成提示块，输出带图标和类型标签的结构。
 */

function icon(name: string, cls: string): string {
  const def = ICONS[name]
  if (!def) return ''
  return `<svg class="${cls}" viewBox="${def.viewBox}" width="14" height="14" aria-hidden="true" focusable="false"><path d="${def.d}" fill="currentColor"/></svg>`
}

/**
 * 提示块的类型表。
 *
 * 标签文字没走 config.json：Markdown 在模块加载时就渲染完了，
 * 而配置是运行时 fetch 的，那会儿还没拿到；构建期生成的静态 HTML
 * 也需要这些文字。所以只能写在这里。
 */
const CALLOUTS: Record<string, { label: string; icon: string }> = {
  note: { label: '注意', icon: 'circle-info' },
  tip: { label: '提示', icon: 'lightbulb' },
  important: { label: '重要', icon: 'circle-exclamation' },
  warning: { label: '警告', icon: 'triangle-exclamation' },
  caution: { label: '危险', icon: 'fire' },
}

/** 匹配引用块首段：`[!TYPE]` 后面可以跟标题，换行之后才是正文 */
const CALLOUT = /^\s*<p>\s*\[!(NOTE|TIP|IMPORTANT|WARNING|CAUTION)\]([^\n<]*)(?:\n([\s\S]*?))?<\/p>/

const md = new Marked({ gfm: true, breaks: false })

md.use({
  renderer: {
    blockquote(token) {
      const inner = md.parser(token.tokens)
      const match = CALLOUT.exec(inner)
      if (!match) return `<blockquote>${inner}</blockquote>`

      const type = match[1].toLowerCase()
      const def = CALLOUTS[type]
      const rest = inner.slice(match[0].length)

      // 只有正文另起一行时，行尾那段才当标题；否则它本身就是正文
      const hasBody = Boolean(match[3])
      const title = hasBody ? match[2].trim() : ''
      const first = hasBody ? match[3].trim() : match[2].trim()
      const body = `${first ? `<p>${first}</p>` : ''}${rest}`

      return [
        `<aside class="callout" data-type="${type}" role="note">`,
        '<p class="callout-head">',
        icon(def.icon, 'callout-icon'),
        `<span class="callout-label">${def.label}</span>`,
        title ? `<span class="callout-title">${title}</span>` : '',
        '</p>',
        `<div class="callout-body">${body}</div>`,
        '</aside>',
      ].join('')
    },

    code({ text, lang }) {
      const { html, language } = highlight(text, lang)
      // 没写语言或认不出来时，不显示标签，只留复制按钮
      const label = language === 'text' ? '' : language
      return [
        `<div class="code-block" data-lang="${escapeHtml(label)}">`,
        '<div class="code-head">',
        `<span class="code-lang">${escapeHtml(label)}</span>`,
        '<button class="code-copy" type="button" data-state="idle" data-labeled="false">',
        icon('copy', 'code-icon'),
        icon('check', 'code-icon'),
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
