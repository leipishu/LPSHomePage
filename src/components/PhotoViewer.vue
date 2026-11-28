<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref, watch } from 'vue'
import Icon from '@/components/Icon.vue'
import type { Photo } from '@/core/gallery'
import { loadPhotoBlob, photoSrc, prefetchPhoto } from '@/core/photo-cache'

/**
 * 相册的看图器：左边是图，右边是信息（标题、说明、时间、尺寸、原图链接）。
 * 信息栏可以收起，图区跟着放大；左右键翻页、Esc 关闭、I 键开关信息栏。
 */

const props = defineProps<{
  photos: Photo[]
  /** -1 表示已关闭，关闭时保留上一张，让退场动画有内容可播 */
  index: number
  open: boolean
  labels: {
    close: string
    prev: string
    next: string
    taken: string
    size: string
    file: string
    download: string
    downloading: string
    info: string
    hideInfo: string
  }
}>()

const emit = defineEmits<{ close: []; change: [index: number] }>()

/** 关闭时 index 变成 -1，记住最后一张 */
const lastIndex = ref(Math.max(0, props.index))

watch(
  () => props.index,
  (value) => {
    if (value >= 0) lastIndex.value = value
  },
)

const photo = computed(() => {
  const i = props.index >= 0 ? props.index : lastIndex.value
  return props.photos[i]
})
const many = computed(() => props.photos.length > 1)

/** 信息栏默认展开 */
const info = ref(true)

/** 大图加载状态，切张时重置 */
const loading = ref(true)

/** 翻页方向，决定入场动画从哪边滑进来 */
const dir = ref<'next' | 'prev' | ''>('')

/** 图片实际像素尺寸，加载完才知道 */
const dims = ref('')

/** 实际交给 <img> 的地址：命中缓存是 blob URL，否则是原地址 */
const shownSrc = ref('')
/** 上一个 blob URL，等新图渲染完再释放 */
let lastUrl = ''
let pendingRevoke = ''
/** 快速翻页时丢弃过期的解析结果 */
let token = 0

/** 远程图下载中，按钮换成「下载中…」 */
const busy = ref(false)

function onLoad(event: Event): void {
  const img = event.target as HTMLImageElement
  loading.value = false
  if (img.naturalWidth) dims.value = `${img.naturalWidth} × ${img.naturalHeight}`

  if (pendingRevoke) {
    URL.revokeObjectURL(pendingRevoke)
    pendingRevoke = ''
  }

  // 图已经进 HTTP 缓存，搬进 Cache Storage 不产生第二次请求；
  // 顺手把下一张也备好，翻页不用等。
  const list = props.photos
  if (list.length < 2) {
    void prefetchPhoto(photo.value.src)
    return
  }
  void prefetchPhoto(photo.value.src)
  const connection = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection
  if (!connection?.saveData) {
    void prefetchPhoto(list[(props.index + 1) % list.length].src)
  }
}

/** 解析出可用的图片地址；命中缓存几乎瞬间返回 */
async function show(src: string): Promise<void> {
  const mine = ++token
  const url = await photoSrc(src)

  if (mine !== token) {
    if (url.startsWith('blob:')) URL.revokeObjectURL(url)
    return
  }

  if (lastUrl.startsWith('blob:')) pendingRevoke = lastUrl
  lastUrl = url
  shownSrc.value = url
}

watch(
  () => props.index,
  (value) => {
    if (value < 0) return
    loading.value = true
    dims.value = ''
    busy.value = false
    shownSrc.value = ''
    const target = props.photos[value]
    if (target) void show(target.src)
  },
  { immediate: true },
)

function step(delta: number): void {
  dir.value = delta > 0 ? 'next' : 'prev'
  const next = (props.index + delta + props.photos.length) % props.photos.length
  emit('change', next)
}

/**
 * 远程图：`<a download>` 对跨域地址无效，只能先取回 blob 再造一个本地链接。
 * 取不回来（CORS 或网络问题）就退回新标签打开。
 */
async function onDownload(event: MouseEvent): Promise<void> {
  const current = photo.value
  if (!current.remote) return

  event.preventDefault()
  if (busy.value) return
  busy.value = true

  try {
    const blob = await loadPhotoBlob(current.src)
    if (!blob) throw new Error('no blob')
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = current.name || 'photo'
    document.body.appendChild(link)
    link.click()
    link.remove()
    window.setTimeout(() => URL.revokeObjectURL(url), 30000)
  } catch {
    window.open(current.src, '_blank', 'noopener')
  } finally {
    busy.value = false
  }
}

function onKey(event: KeyboardEvent): void {
  if (!props.open) return
  if (event.key === 'Escape') emit('close')
  else if (event.key === 'ArrowRight' && many.value) step(1)
  else if (event.key === 'ArrowLeft' && many.value) step(-1)
  else if (event.key === 'i' || event.key === 'I') info.value = !info.value
}

watch(
  () => props.open,
  (value) => {
    document.body.style.overflow = value ? 'hidden' : ''
    // 关掉时清掉方向，下次打开只播放大动画，不再带翻页的横移
    if (!value) {
      dir.value = ''
      // 等退场动画放完再释放，否则图会先变白
      const at = token
      window.setTimeout(() => {
        if (token !== at) return
        if (lastUrl.startsWith('blob:')) URL.revokeObjectURL(lastUrl)
        lastUrl = ''
        shownSrc.value = ''
      }, 400)
    }
  },
  { immediate: true },
)

onMounted(() => document.addEventListener('keydown', onKey))
onUnmounted(() => {
  document.removeEventListener('keydown', onKey)
  document.body.style.overflow = ''
})
</script>

<template>
  <Teleport to="body">
    <Transition name="viewer" appear>
      <div
        v-if="open"
        class="viewer"
        :class="{ 'is-collapsed': !info }"
        role="dialog"
        aria-modal="true"
        @click="emit('close')"
      >
        <div class="viewer-stage">
          <div v-if="loading" class="viewer-loader" aria-hidden="true">
            <i /><i /><i />
          </div>
          <img
            v-if="shownSrc"
            :key="shownSrc"
            :src="shownSrc"
            :alt="photo.caption"
            :class="{
              'is-loaded': !loading,
              'is-next': dir === 'next',
              'is-prev': dir === 'prev',
            }"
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
          <div :key="photo.src" class="viewer-body">
            <div class="viewer-head">
              <p class="viewer-kicker">{{ index + 1 }} / {{ photos.length }}</p>

              <a
                class="viewer-download"
                :class="{ 'is-busy': busy }"
                :href="photo.src"
                :download="photo.remote ? undefined : photo.name"
                :aria-busy="busy"
                @click="onDownload"
              >
                <Icon name="arrow-up-right-from-square" :size="11" />
                {{ busy ? labels.downloading : labels.download }}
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
          </div>
        </aside>

        <div class="viewer-tools">
          <button
            class="viewer-tool"
            type="button"
            :class="{ 'is-on': info }"
            :aria-pressed="info"
            :title="info ? labels.hideInfo : labels.info"
            :aria-label="info ? labels.hideInfo : labels.info"
            @click.stop="info = !info"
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
