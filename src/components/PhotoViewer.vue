<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref, watch } from 'vue'
import Icon from '@/components/Icon.vue'
import type { Photo } from '@/core/gallery'

/**
 * 相册的看图器：左边是图，右边是信息（标题、说明、时间、尺寸、原图链接）。
 * 信息栏可以收起，图区跟着放大；左右键翻页、Esc 关闭、I 键开关信息栏。
 */

const props = defineProps<{
  photos: Photo[]
  index: number
  labels: {
    close: string
    prev: string
    next: string
    taken: string
    size: string
    file: string
    download: string
    open: string
    info: string
    hideInfo: string
  }
}>()

const emit = defineEmits<{ close: []; change: [index: number] }>()

const photo = computed(() => props.photos[props.index])
const many = computed(() => props.photos.length > 1)

/** 信息栏默认展开 */
const open = ref(true)

/** 大图加载状态，切张时重置 */
const loading = ref(true)

/** 图片实际像素尺寸，加载完才知道 */
const dims = ref('')

function onLoad(event: Event): void {
  const img = event.target as HTMLImageElement
  loading.value = false
  if (img.naturalWidth) dims.value = `${img.naturalWidth} × ${img.naturalHeight}`
}

watch(
  () => props.index,
  () => {
    loading.value = true
    dims.value = ''
  },
)

function step(delta: number): void {
  const next = (props.index + delta + props.photos.length) % props.photos.length
  emit('change', next)
}

function onKey(event: KeyboardEvent): void {
  if (event.key === 'Escape') emit('close')
  else if (event.key === 'ArrowRight' && many.value) step(1)
  else if (event.key === 'ArrowLeft' && many.value) step(-1)
  else if (event.key === 'i' || event.key === 'I') open.value = !open.value
}

onMounted(() => {
  document.addEventListener('keydown', onKey)
  document.body.style.overflow = 'hidden'
})

onUnmounted(() => {
  document.removeEventListener('keydown', onKey)
  document.body.style.overflow = ''
})
</script>

<template>
  <Teleport to="body">
    <Transition name="lightbox" appear>
      <div
        class="viewer"
        :class="{ 'is-collapsed': !open }"
        role="dialog"
        aria-modal="true"
        @click="emit('close')"
      >
        <div class="viewer-stage">
          <div v-if="loading" class="viewer-spinner" aria-hidden="true" />
          <img
            :src="photo.src"
            :alt="photo.caption"
            :class="{ 'is-loaded': !loading }"
            @click.stop
            @load="onLoad"
          >

          <button
            v-if="many"
            class="viewer-nav is-prev"
            type="button"
            :aria-label="labels.prev"
            @click.stop="step(-1)"
          >
            <Icon name="chevron-left" :size="18" />
          </button>

          <button
            v-if="many"
            class="viewer-nav is-next"
            type="button"
            :aria-label="labels.next"
            @click.stop="step(1)"
          >
            <Icon name="chevron-right" :size="18" />
          </button>
        </div>

        <aside class="viewer-info" @click.stop>
          <div class="viewer-head">
            <p class="viewer-kicker">{{ index + 1 }} / {{ photos.length }}</p>

            <a
              class="viewer-download"
              :href="photo.src"
              :download="photo.remote ? undefined : photo.name"
              :target="photo.remote ? '_blank' : undefined"
              rel="noopener noreferrer"
            >
              <Icon name="arrow-up-right-from-square" :size="11" />
              {{ photo.remote ? labels.open : labels.download }}
            </a>
          </div>

          <h2 v-if="photo.caption" class="viewer-title">{{ photo.caption }}</h2>

          <p v-if="photo.description" class="viewer-desc">{{ photo.description }}</p>

          <dl class="viewer-meta">
            <div v-if="photo.taken">
              <dt>{{ labels.taken }}</dt>
              <dd>{{ photo.taken }}</dd>
            </div>
            <div v-if="dims">
              <dt>{{ labels.size }}</dt>
              <dd>{{ dims }}</dd>
            </div>
            <div v-if="photo.name">
              <dt>{{ labels.file }}</dt>
              <dd>{{ photo.name }}</dd>
            </div>
          </dl>
        </aside>

        <div class="viewer-tools">
          <button
            class="viewer-tool"
            type="button"
            :class="{ 'is-on': open }"
            :aria-pressed="open"
            :title="open ? labels.hideInfo : labels.info"
            :aria-label="open ? labels.hideInfo : labels.info"
            @click.stop="open = !open"
          >
            <Icon name="list-ul" :size="15" />
          </button>

          <button
            class="viewer-tool"
            type="button"
            :title="labels.close"
            :aria-label="labels.close"
            @click.stop="emit('close')"
          >
            <Icon name="xmark" :size="15" />
          </button>
        </div>
      </div>
    </Transition>
  </Teleport>
</template>
