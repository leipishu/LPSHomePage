<script setup lang="ts">
import { computed } from 'vue'
import { BRAND_ICONS } from './brand-icons'
import { ICONS, type IconName } from './icons'

const props = withDefaults(defineProps<{ name: IconName; size?: number }>(), {
  size: 16,
})

const def = computed(() => ICONS[props.name])
/** 有官方多色版本就优先用它 */
const brand = computed(() => BRAND_ICONS[props.name])
</script>

<template>
  <svg
    v-if="brand"
    class="icon icon-brand"
    :viewBox="brand.viewBox"
    :width="size"
    :height="size"
    aria-hidden="true"
    focusable="false"
    v-html="brand.body"
  />
  <svg
    v-else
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
