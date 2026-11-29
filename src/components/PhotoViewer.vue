<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref, watch } from 'vue'
import Icon from '@/components/Icon.vue'
import type { Photo } from '@/core/gallery'
import { loadOriginal, peekOriginal } from '@/core/photo-cache'

/**
 * 相册的看图器：左边是图，右边是信息（标题、说明、时间、尺寸、原图链接）。
 *
 * 显示的一直是缩略图——网格里已经下过一份，点开就是现成的，不用再发请求。
 * 想看真正的原图得自己点「加载原图」，取回来的存进 Cache Storage，
 * 下次打开同一张直接命中。这样既不会一进来就吞掉几兆流量，也不用为
 * 每张图多等一次往返。
 *
 * 左右键翻页、Esc 关闭、I 键开关信息栏。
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
    loadOriginal: string
    loadingOriginal: string
    originalLoaded: string
    loadFailed: string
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

/** 翻页方向，决定入场动画从哪边滑进来 */
const dir = ref<'next' | 'prev' | ''>('')

/** 原图尺寸直接读清单，不用等图加载 */
const dims = computed(() =>
  photo.value?.width ? `${photo.value.width} × ${photo.value.height}` : '',
)

/** 画框的宽高比，缩略图和原图都塞进同一个画框，换图不跳大小 */
const ratio = computed(() => {
  const p = photo.value
  if (!p?.width || !p.height) return 1.5
  return Math.round((p.width / p.height) * 1000) / 1000
})

/** 原图 blob 地址；空串表示还没加载，显示缩略图 */
const fullSrc = ref('')
/** 缩略图解码完了没，没完就先压个加载指示 */
const ready = ref(false)

/** 原图下载中 / 进度 / 失败 */
const busy = ref(false)
const progress = ref(0)
const failed = ref(false)

/** 下载按钮的状态 */
const downloading = ref(false)

let blobUrl = ''
/** 快速翻页时丢弃过期的异步结果 */
let token = 0

function release(): void {
  if (blobUrl) {
    URL.revokeObjectURL(blobUrl)
    blobUrl = ''
  }
  fullSrc.value = ''
}

watch(
  () => props.index,
  (value) => {
    if (value < 0) return
    const mine = ++token
    release()
    busy.value = false
    progress.value = 0
    failed.value = false
    downloading.value = false
    ready.value = false

    const target = props.photos[value]
    if (!target) return
    // 之前加载过的原图，缓存里就有，直接铺上去
    void peekOriginal(target.src).then((blob) => {
      if (!blob || mine !== token) return
      blobUrl = URL.createObjectURL(blob)
      fullSrc.value = blobUrl
      progress.value = 1
    })
  },
  { immediate: true },
)

/** 点「加载原图」才去图床取，边下边报进度 */
async function loadFull(): Promise<void> {
  const current = photo.value
  if (!current || busy.value || fullSrc.value) return

  const mine = token
  busy.value = true
  failed.value = false
  progress.value = 0

  const blob = await loadOriginal(current.src, (value) => {
    if (mine === token) progress.value = value
  })

  if (mine !== token) return
  busy.value = false
  if (!blob) {
    failed.value = true
    return
  }
  blobUrl = URL.createObjectURL(blob)
  fullSrc.value = blobUrl
}

const percent = computed(() => Math.round(progress.value * 100))

const buttonLabel = computed(() => {
  if (fullSrc.value) return props.labels.originalLoaded
  if (busy.value) return props.labels.loadingOriginal
  if (failed.value) return props.labels.loadFailed
  return props.labels.loadOriginal
})

function onLoad(): void {
  ready.value = true
}

function step(delta: number): void {
  dir.value = delta > 0 ? 'next' : 'prev'
  const next = (props.index + delta + props.photos.length) % props.photos.length
  emit('change', next)
}

/**
 * 远程图：`<a download>` 对跨域地址无效，只能先取回 blob 再造一个本地链接。
 * 已经点过「加载原图」的话，这里直接从缓存读，不会再下一次。
 */
async function onDownload(event: MouseEvent): Promise<void> {
  const current = photo.value
  if (!current.remote) return

  event.preventDefault()
  if (downloading.value) return
  downloading.value = true

  try {
    const blob = await loadOriginal(current.src)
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
    downloading.value = false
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
        release()
      }, 400)
    }
  },
  { immediate: true },
)

onMounted(() => document.addEventListener('keydown', onKey))
onUnmounted(() => {
  document.removeEventListener('keydown', onKey)
  document.body.style.overflow = ''
  release()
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
        <div class="viewer-stage" :style="{ '--ar': ratio }">
          <div v-if="!ready && !fullSrc" class="viewer-loader" aria-hidden="true">
            <i /><i /><i />
          </div>

          <div class="viewer-figure">
            <img
              :key="index"
              class="viewer-photo"
              :class="{
                'is-loaded': ready || !!fullSrc,
                'is-full': !!fullSrc,
                'is-next': dir === 'next',
                'is-prev': dir === 'prev',
              }"
              :src="fullSrc || photo.thumb"
              :alt="photo.caption"
              decoding="async"
              fetchpriority="high"
              @click.stop
              @load="onLoad"
            >
          </div>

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
                :class="{ 'is-busy': downloading }"
                :href="photo.src"
                :download="photo.remote ? undefined : photo.name"
                :aria-busy="downloading"
                @click="onDownload"
              >
                <Icon name="arrow-up-right-from-square" :size="11" />
                {{ downloading ? labels.downloading : labels.download }}
              </a>
            </div>

            <h2 v-if="photo.caption" class="viewer-title">{{ photo.caption }}</h2>

            <p v-if="photo.description" class="viewer-desc">{{ photo.description }}</p>

            <!-- 默认只给缩略图，原图按需加载 -->
            <button
              class="viewer-original"
              :class="{ 'is-busy': busy, 'is-done': !!fullSrc, 'is-failed': failed }"
              type="button"
              :disabled="busy || !!fullSrc"
              :aria-busy="busy"
              @click="loadFull"
            >
              <Icon :name="fullSrc ? 'check' : 'expand'" :size="12" />
              <span>{{ buttonLabel }}</span>
              <i
                v-if="busy"
                class="viewer-original-fill"
                :style="{ width: `${percent}%` }"
                aria-hidden="true"
              />
            </button>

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
