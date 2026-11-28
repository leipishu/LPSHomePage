<script setup lang="ts">
import { computed, nextTick, ref, watch } from 'vue'
import {
  contributions,
  contributionsFailed,
  monthLabels,
  toWeeks,
} from '@/core/contributions'
import { fill, site } from '@/core/site'

const profile = site().profile
const text = site().copy.contrib
/** 首页卡片里只放最近半年，图更密也更好读 */
const HALF_YEAR_WEEKS = 26
const allWeeks = computed(() => toWeeks(contributions.value?.days ?? []))
const weeks = computed(() => allWeeks.value.slice(-HALF_YEAR_WEEKS))
const months = computed(() => monthLabels(weeks.value))
const total = computed(() =>
  weeks.value.reduce(
    (sum, week) => sum + week.days.reduce((n, day) => n + (day?.count ?? 0), 0),
    0,
  ),
)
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
        <template v-if="weeks.length">{{ fill(text.summary, { n: total }) }}</template>
        <template v-else>{{ text.label }}</template>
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

        <div class="cal-grid" role="img" :aria-label="fill(text.aria, { n: total })">
          <template v-for="(week, wi) in weeks" :key="wi">
            <span
              v-for="(day, di) in week.days"
              :key="`${wi}-${di}`"
              class="cal-cell"
              :class="{ 'is-empty': !day }"
              :data-level="day?.level ?? 0"
              :title="day ? fill(text.day, { date: day.date, n: day.count }) : ''"
            />
          </template>
        </div>
      </div>
    </div>

    <p v-else-if="failed" class="cal-fallback">
      {{ text.failed }}
      <a :href="`https://github.com/${profile.github}`" target="_blank" rel="noopener noreferrer">{{ profile.github }}</a>
      {{ text.failedTail }}
    </p>

    <div class="cal-foot">
      <span>{{ text.publicOnly }}</span>
      <span class="cal-legend">
        {{ text.less }}
        <span class="cal-cell" data-level="0" />
        <span class="cal-cell" data-level="1" />
        <span class="cal-cell" data-level="2" />
        <span class="cal-cell" data-level="3" />
        <span class="cal-cell" data-level="4" />
        {{ text.more }}
      </span>
    </div>
  </div>
</template>
