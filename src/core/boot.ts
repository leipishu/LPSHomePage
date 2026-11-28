/** 内容渲染完成后收起首屏加载指示 */
export function hideBoot(): void {
  const el = document.getElementById('boot')
  if (!el) return
  el.classList.add('is-done')
  window.setTimeout(() => el.remove(), 320)
}
