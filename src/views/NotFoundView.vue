<script setup lang="ts">
import { href, navigate } from '@/core/router'
import { copy } from '@/core/site'

const text = copy()
const path = `${location.pathname}${location.search}`
</script>

<template>
  <div class="list-page notfound">
    <p class="notfound-code" aria-hidden="true">{{ text.notFound.code }}</p>

    <p class="notfound-req">
      <span class="notfound-method">GET</span>
      <code>{{ path }}</code>
      <span class="notfound-arrow" aria-hidden="true">→</span>
      <span class="notfound-status">404</span>
    </p>

    <h1>{{ text.notFound.title }}</h1>
    <p class="list-lede">{{ text.notFound.lede }}</p>

    <div class="notfound-actions">
      <a class="btn btn-solid" :href="href('/')" @click.prevent="navigate('/')">
        {{ text.notFound.home }}
      </a>
      <a class="btn btn-line" :href="href('/posts')" @click.prevent="navigate('/posts')">
        {{ text.posts.title }}
      </a>
    </div>
  </div>
</template>
