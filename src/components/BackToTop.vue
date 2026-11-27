<script setup lang="ts">
import { onMounted, onUnmounted, ref } from 'vue'
import Icon from './Icon.vue'
import { copy } from '@/core/site'

const text = copy()

const show = ref(false)

function onScroll(): void {
  show.value = window.scrollY > 720
}

onMounted(() => {
  onScroll()
  window.addEventListener('scroll', onScroll, { passive: true })
})

onUnmounted(() => window.removeEventListener('scroll', onScroll))

function toTop(): void {
  window.scrollTo({ top: 0, behavior: 'smooth' })
}
</script>

<template>
  <Transition name="btt">
    <button v-if="show" class="back-to-top" type="button" :aria-label="text.actions.backTop" @click="toTop">
      <Icon name="arrow-up" :size="14" />
    </button>
  </Transition>
</template>
