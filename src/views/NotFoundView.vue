<script setup lang="ts">
import { navigate } from '@/core/router'
import { copy } from '@/core/site'

const text = copy()
</script>

<template>
  <div class="list-page notfound">
    <p class="notfound-code">{{ text.notFound.code }}</p>
    <h1>{{ text.notFound.title }}</h1>
    <p class="list-lede">
      {{ text.notFound.lede }}
      <button class="link-btn" type="button" @click="navigate('/')">{{ text.notFound.home }}</button>
    </p>
  </div>
</template>
