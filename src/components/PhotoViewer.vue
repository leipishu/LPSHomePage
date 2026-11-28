<script setup lang="ts">
import { computed, onMounted, onUnmounted } from 'vue'
import Icon from '@/components/Icon.vue'
import type { Photo } from '@/core/gallery'

/** 相册的看图器：左右切换、Esc 关闭、底部显示说明和序号。 */

const props = defineProps<{
  photos: Photo[]
  index: number
  labels: { close: string; prev: string; next: string }
}>()

const emit = defineEmits<{ close: []; change: [index: number] }>()

const photo = computed(() => props.photos[props.index])
const many = computed(() => props.photos.length > 1)

function step(delta: number): void {
  const next = (props.index + delta + props.photos.length) % props.photos.length
  emit('change', next)
}

function onKey(event: KeyboardEvent): void {
  if (event.key === 'Escape') emit('close')
  else if (event.key === 'ArrowRight' && many.value) step(1)
  else if (event.key === 'ArrowLeft' && many.value) step(-1)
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
      <div class="viewer" role="dialog" aria-modal="true" @click="emit('close')">
        <button
          class="viewer-close"
          type="button"
          :aria-label="labels.close"
          @click.stop="emit('close')"
        >
          <Icon name="xmark" :size="15" />
        </button>

        <button
          v-if="many"
          class="viewer-nav is-prev"
          type="button"
          :aria-label="labels.prev"
          @click.stop="step(-1)"
        >
          <Icon name="chevron-left" :size="18" />
        </button>

        <figure class="viewer-stage" @click.stop>
          <img :src="photo.src" :alt="photo.caption">
        </figure>

        <button
          v-if="many"
          class="viewer-nav is-next"
          type="button"
          :aria-label="labels.next"
          @click.stop="step(1)"
        >
          <Icon name="chevron-right" :size="18" />
        </button>

        <p class="viewer-caption">
          <span v-if="photo.caption">{{ photo.caption }}</span>
          <span class="viewer-count">
            {{ index + 1 }} / {{ photos.length }}
          </span>
        </p>
      </div>
    </Transition>
  </Teleport>
</template>
