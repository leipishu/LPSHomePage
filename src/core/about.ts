import { renderMarkdown } from './markdown'

/**
 * 关于页正文来自 src/content/about.md。
 * 想改介绍直接编辑那个文件，不用碰组件。
 */
const modules = import.meta.glob('../content/about.md', {
  query: '?raw',
  import: 'default',
  eager: true,
}) as Record<string, string>

export function aboutHtml(): string {
  const raw = Object.values(modules)[0]
  if (!raw) return ''
  return renderMarkdown(raw)
}
