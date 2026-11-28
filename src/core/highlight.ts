import hljs from 'highlight.js/lib/core'
import bash from 'highlight.js/lib/languages/bash'
import css from 'highlight.js/lib/languages/css'
import groovy from 'highlight.js/lib/languages/groovy'
import java from 'highlight.js/lib/languages/java'
import javascript from 'highlight.js/lib/languages/javascript'
import json from 'highlight.js/lib/languages/json'
import markdown from 'highlight.js/lib/languages/markdown'
import typescript from 'highlight.js/lib/languages/typescript'
import xml from 'highlight.js/lib/languages/xml'

/**
 * 只注册站点用到的语言。全量引入会多出两百多 KB，
 * 而文章里出现的就这几种。
 */
hljs.registerLanguage('bash', bash)
hljs.registerLanguage('css', css)
hljs.registerLanguage('groovy', groovy)
hljs.registerLanguage('java', java)
hljs.registerLanguage('javascript', javascript)
hljs.registerLanguage('json', json)
hljs.registerLanguage('markdown', markdown)
hljs.registerLanguage('typescript', typescript)
hljs.registerLanguage('xml', xml)

/** 简写映射到 hljs 的语言名 */
const ALIASES: Record<string, string> = {
  js: 'javascript',
  jsx: 'javascript',
  ts: 'typescript',
  tsx: 'typescript',
  sh: 'bash',
  shell: 'bash',
  zsh: 'bash',
  html: 'xml',
  vue: 'xml',
  svg: 'xml',
  gradle: 'groovy',
  md: 'markdown',
  kt: 'java',
}

export function resolveLanguage(lang?: string): string | null {
  if (!lang) return null
  const key = lang.trim().toLowerCase()
  const name = ALIASES[key] ?? key
  return hljs.getLanguage(name) ? name : null
}

/** 高亮；语言不认识就原样转义，不猜 */
export function highlight(code: string, lang?: string): { html: string; language: string } {
  const name = resolveLanguage(lang)
  if (!name) {
    return { html: escapeHtml(code), language: 'text' }
  }
  return {
    html: hljs.highlight(code, { language: name, ignoreIllegals: true }).value,
    language: name,
  }
}

export function escapeHtml(input: string): string {
  return input
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
}
