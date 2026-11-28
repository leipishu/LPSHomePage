<script setup lang="ts">
import { onUnmounted, ref, watch } from 'vue'

/**
 * 正文图片点击放大。
 * 用事件委托监听整页，文章内容是 v-html 渲染的，挂载时还拿不到那些节点。
 */

const src = ref('')
const alt = ref('')

function onClick(event: MouseEvent): void {
  const img = (event.target as HTMLElement | null)?.closest<HTMLImageElement>('.prose img')
  if (!img) return
  event.preventDefault()
  src.value = img.currentSrc || img.src
  alt.value = img.alt
}

function close(): void {
  src.value = ''
}

function onKey(event: KeyboardEvent): void {
  if (event.key === 'Escape' && src.value) close()
}

document.addEventListener('click', onClick)
document.addEventListener('keydown', onKey)

watch(src, (value) => {
  document.body.style.overflow = value ? 'hidden' : ''
})

onUnmounted(() => {
  document.removeEventListener('click', onClick)
  document.removeEventListener('keydown', onKey)
  document.body.style.overflow = ''
})
</script>

<template>
  <Teleport to="body">
    <Transition name="lightbox">
      <div v-if="src" class="lightbox" role="dialog" aria-modal="true" @click="close">
        <img :src="src" :alt="alt">
        <button class="lightbox-close" type="button" aria-label="关闭" @click.stop="close">
          <svg viewBox="0 0 384 512" width="16" height="16" aria-hidden="true">
            <path
              d="M342.6 150.6c12.5-12.5 12.5-32.8 0-45.3s-32.8-12.5-45.3 0L192 210.7 86.6 105.4c-12.5-12.5-32.8-12.5-45.3 0s-12.5 32.8 0 45.3L146.7 256 41.4 361.4c-12.5 12.5-12.5 32.8 0 45.3s32.8 12.5 45.3 0L192 301.3l105.4 105.4c12.5 12.5 32.8 12.5 45.3 0s12.5-32.8 0-45.3L237.3 256z"
              fill="currentColor"
            />
          </svg>
        </button>
      </div>
    </Transition>
  </Teleport>
</template>
