<script setup lang="ts">
import { cfg } from '@/core/config'
import { asset } from '@/core/asset'
import { iconMarkup } from './icons'

const profile = cfg().profile
const banner = cfg().banner.join('\n')
const social = cfg().social
</script>

<template>
  <div class="hero">
    <img class="avatar" :src="asset(profile.avatar)" :alt="profile.username" draggable="false">
    <pre class="banner">{{ banner }}</pre>
    <div class="hero-sign">{{ profile.signature }}</div>
    <div v-if="social.length" class="social-row">
      <a
        v-for="item in social"
        :key="item.id"
        class="social-link"
        :href="item.url"
        :title="item.label"
        :aria-label="item.label"
        target="_blank"
        rel="noopener noreferrer"
      >
        <svg viewBox="0 0 24 24" aria-hidden="true" v-html="iconMarkup(item.id)" />
      </a>
    </div>
  </div>
</template>
