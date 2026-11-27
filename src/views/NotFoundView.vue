<script setup lang="ts">
import { navigate } from '@/core/router'
</script>

<template>
  <div class="list-page notfound">
    <p class="notfound-code">404</p>
    <h1>这一页不在了</h1>
    <p class="list-lede">
      链接可能过期，或者地址打错了。
      <button class="link-btn" type="button" @click="navigate('/')">回首页</button>
      看看别的。
    </p>
  </div>
</template>
