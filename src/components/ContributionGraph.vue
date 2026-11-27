<script setup lang="ts">
import { computed, nextTick, ref, watch } from 'vue'
import {
  contributions,
  contributionsFailed,
  monthLabels,
  toWeeks,
} from '@/core/contributions'
import { site } from '@/core/site'

const profile = site().profile
const weeks = computed(() => toWeeks(contributions.value?.days ?? []))
const months = computed(() => monthLabels(weeks.value))
const total = computed(() => contributions.value?.total ?? 0)
const failed = computed(() => contributionsFailed())
const scroller = ref<HTMLElement | null>(null)

// 窄屏默认滚到最右，先看到最近的活动（数据是异步来的，等渲染完再滚）
watch(
  weeks,
  async (list) => {
    if (!list.length) return
    await nextTick()
    const el = scroller.value
    if (el) el.scrollLeft = el.scrollWidth
  },
  { immediate: true },
)
</script>

<template>
  <div class="cal">
    <div class="cal-head">
      <p class="cal-total">
        <template v-if="weeks.length">
          过去一年在 GitHub 上有 <strong>{{ total }}</strong> 次贡献
        </template>
        <template v-else>GitHub 贡献</template>
      </p>
      <a
        class="more"
        :href="`https://github.com/${profile.github}`"
        target="_blank"
        rel="noopener noreferrer"
      >
        @{{ profile.github }}
      </a>
    </div>

    <div v-if="weeks.length" ref="scroller" class="cal-scroll">
      <div class="cal-inner">
        <div
          class="cal-months"
          :style="{ gridTemplateColumns: `repeat(${weeks.length}, var(--cal-cell))` }"
          aria-hidden="true"
        >
          <span
            v-for="m in months"
            :key="m.index"
            class="cal-month"
            :style="{ gridColumn: m.index + 1 }"
          >
            {{ m.label }}
          </span>
        </div>

        <div class="cal-grid" role="img" :aria-label="`过去一年 GitHub 贡献 ${total} 次`">
          <template v-for="(week, wi) in weeks" :key="wi">
            <span
              v-for="(day, di) in week.days"
              :key="`${wi}-${di}`"
              class="cal-cell"
              :class="{ 'is-empty': !day }"
              :data-level="day?.level ?? 0"
              :title="day ? `${day.date} · ${day.count} 次` : ''"
            />
          </template>
        </div>
      </div>
    </div>

    <p v-else-if="failed" class="cal-fallback">
      贡献数据没取到，可以直接去
      <a :href="`https://github.com/${profile.github}`" target="_blank" rel="noopener noreferrer">GitHub</a>
      看。
    </p>

    <div class="cal-foot">
      <span>只统计公开仓库</span>
      <span class="cal-legend">
        少
        <span class="cal-cell" data-level="0" />
        <span class="cal-cell" data-level="1" />
        <span class="cal-cell" data-level="2" />
        <span class="cal-cell" data-level="3" />
        <span class="cal-cell" data-level="4" />
        多
      </span>
    </div>
  </div>
</template>
