<script setup lang="ts">
import { computed } from 'vue'
import { ICONS, type IconName } from './icons'

const props = withDefaults(defineProps<{ name: IconName; size?: number }>(), {
  size: 16,
})

const def = computed(() => ICONS[props.name])
</script>

<template>
  <svg
    class="icon"
    :viewBox="def.viewBox"
    :width="size"
    :height="size"
    aria-hidden="true"
    focusable="false"
  >
    <path :d="def.d" fill="currentColor" />
  </svg>
</template>
