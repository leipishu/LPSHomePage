---
title: 做一张 GitHub 贡献图
date: 2026-11-27
tags: [CSS, 前端]
cover: /covers/contribution-graph.jpg
summary: 数据从哪来、怎么切成周、网格怎么写——以及那个把格子横着拉开 6px 的坑。
---

站点上有一张贡献图，7 行 26 列。看起来是个纯 CSS 的活，实际一半时间花在数据来源和尺寸上。

## 数据从哪来

GitHub 的贡献图没有公开的 REST 接口。官方能拿到的方式是 GraphQL，需要 token，静态站点没有地方安全地存它。所以用了一个社区维护的接口：

```
https://github-contributions-api.jogruber.de/v4/{user}?y=last
```

免密钥，响应头带 `Access-Control-Allow-Origin: *`，浏览器可以直接请求。限流 10 次 / 10 秒，个人站点够用。

最初这份数据是构建时抓的，写进 `public/contributions.json`。问题很直接：只在构建时更新，不重新部署就一直是旧图。现在改成三层：

1. `localStorage` 缓存，10 分钟内直接用
2. 过期就请求接口，拿到后覆盖缓存
3. 接口失败退回构建期快照，两者都没有才显示提示

缓存命中时先渲染再静默刷新，打开页面既快又是新的。

```ts
const cache = readCache()
if (cache) {
  state.value = cache.data
  if (Date.now() - cache.at < FRESH) return   // 还新鲜，不打扰接口
}

try {
  const data = await fetchLive(user)
  state.value = data
  writeCache(data)
} catch {
  if (!state.value) state.value = await fetchSnapshot()
}
```

## 先切成周

接口给的是按日期排序的一维数组，第一步是把每七天切成一组，并补齐开头：

```ts
function toWeeks(days) {
  const weeks = []
  let week = []
  // 第一天不一定是周日，前面用空位对齐
  const lead = new Date(days[0].date).getDay()
  for (let i = 0; i < lead; i++) week.push(null)

  for (const day of days) {
    week.push(day)
    if (week.length === 7) {
      weeks.push(week)
      week = []
    }
  }
  if (week.length) {
    while (week.length < 7) week.push(null)
    weeks.push(week)
  }
  return weeks
}
```

## 网格只有几行，但少一行就歪

```css
.cal-grid {
  display: grid;
  grid-auto-flow: column;
  grid-template-rows: repeat(7, var(--cal-cell));
  grid-auto-columns: var(--cal-cell);   /* 少这行，格子会被拉开 */
  gap: 2px;
}
```

`grid-auto-flow: column` 让子元素先填满一列再换列，正好对应「先排一周，再排下一周」。不要手动算 `grid-column` 和 `grid-row`，那只会让代码变长。

第三行是关键。我最初只写了 `grid-template-rows`，列交给 `auto`。容器比内容宽时，auto 轨道会被平分拉伸——实测每一列变成 17.5px，而格子只有 11px。结果是横向空隙 6.5px、纵向 2px，整张图看着「横着散开」，可 CSS 里只有一句 `gap: 2px`，怎么查都对不上。

补上 `grid-auto-columns` 之后横竖才真的一样。

## 尺寸与居中

格子尺寸抽成一个变量，列宽和行高都读它，改一处就等比缩放：

```css
.cal-scroll {
  --cal-cell: 15px;
  overflow-x: auto;
}

.cal-inner {
  width: fit-content;
  margin-inline: auto;
}
```

`width: fit-content` 加 `margin-inline: auto` 的效果是：放得下就居中，放不下就横向滚动。这里原来写的是 `min-width: 100%`，想让图占满宽度，结果 `fit-content` 被撑成满宽，图永远贴左。

## 月份标签要对齐到列

月份标签是另一层网格，列宽必须和方块一致：

```html
<div class="cal-months" :style="{ gridTemplateColumns: `repeat(${weeks.length}, var(--cal-cell))` }">
  <span v-for="m in months" :key="m.index" :style="{ gridColumn: m.index + 1 }">
    {{ m.label }}
  </span>
</div>
```

关键是 `gridColumn: index + 1`——把标签放到它所在的那一列，而不是用绝对定位猜偏移。宽度一变，绝对定位就全错了。

## 几个容易漏的细节

| 问题 | 处理 |
| --- | --- |
| 窄屏放不下 26 列 | 外层 `overflow-x: auto`，内层保持真实宽度 |
| 打开时停在最左边的空白月份 | 数据是异步来的，`watch` + `nextTick` 之后再设 `scrollLeft` |
| 空位被染成浅色 | 单独加 `is-empty` 类，背景设成透明 |
| 悬停时格子跳动 | 用 `outline` + `transform: scale()`，不要改 `border` |
| 读屏软件读不了方块 | 容器加 `role="img"` 和一句 `aria-label` |

第二条值得单说：数据是 `fetch` 来的，`onMounted` 执行时 `v-if` 还没渲染出滚动容器，`scrollLeft` 设了个空。改成监听数据，渲染完成后再滚。

## 颜色分级

五个等级用属性选择器就够了，不用写五个类：

```css
.cal-cell { background: var(--cal-0); }
.cal-cell[data-level='1'] { background: var(--cal-1); }
.cal-cell[data-level='2'] { background: var(--cal-2); }
.cal-cell[data-level='3'] { background: var(--cal-3); }
.cal-cell[data-level='4'] { background: var(--cal-4); }
```

换主题时只改变量，图形部分一行都不用动。

---

整张图不到 60 行 CSS。真正花时间的不是排版，是想清楚「空位」和「跨月」怎么表示，以及数据该在什么时候进来。
