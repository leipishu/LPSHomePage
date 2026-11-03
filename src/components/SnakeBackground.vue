<script setup lang="ts">
import { onMounted, ref, watch } from 'vue'
import { mountSnake, snakeState, syncCanvasLayer } from '@/core/snake'

const el = ref<HTMLCanvasElement | null>(null)

onMounted(() => {
  if (el.value) mountSnake(el.value)
})

watch(
  () => snakeState.mode,
  () => syncCanvasLayer(),
)
</script>

<template>
  <canvas ref="el" id="snake-bg" aria-hidden="true" />
</template>
