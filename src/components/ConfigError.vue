<script setup lang="ts">
defineProps<{ message: string }>()
</script>

<template>
  <div class="config-error">
    <div class="box">
      <h2>config.json 加载失败</h2>
      <p>错误信息：<code>{{ message }}</code></p>
      <p style="margin-top: 14px">常见原因：</p>
      <p>1. 直接双击打开了 <code>index.html</code>，file:// 协议下 fetch 会被浏览器拦掉</p>
      <p>2. 没有走 HTTP 服务器</p>
      <p style="margin-top: 14px">开发模式下运行：</p>
      <p><code>npm run dev</code></p>
      <p>生产构建后确认 <code>dist/config.json</code> 存在。</p>
    </div>
  </div>
</template>
