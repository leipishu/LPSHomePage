<script setup lang="ts">
import { onMounted, onUnmounted, ref } from 'vue'
import Icon from './Icon.vue'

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
    <button v-if="show" class="back-to-top" type="button" aria-label="回到顶部" @click="toTop">
      <Icon name="arrow-up" :size="14" />
    </button>
  </Transition>
</template>
