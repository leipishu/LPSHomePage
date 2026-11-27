---
title: 用 CSS Grid 排一张贡献图
date: 2026-08-15
tags: [CSS, 前端]
summary: 7 行、53 列、按周分列、月份对齐——一张 GitHub 贡献图其实只需要一个 grid。
---

GitHub 的贡献图看起来像一堆小方块，其实结构很规整：**7 行（周一到周日）、若干列（每周一列）**。用 CSS Grid 的 `grid-auto-flow: column` 就能直接表达。

## 数据先切成周

后端给的是按日期排序的一维数组，第一步是把每七天切成一组，并且补齐开头：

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

## 网格只需要两行 CSS

```css
.cal-grid {
  display: grid;
  grid-auto-flow: column;
  grid-template-rows: repeat(7, 11px);
  gap: 3px;
}
```

`grid-auto-flow: column` 让子元素先填满一列再换列，正好对应"先排一周，再排下一周"。**不要**手动算 `grid-column` 和 `grid-row`，那只会让代码变长。

## 月份标签要对齐到列

月份标签是另一层网格，列宽必须和方块一致：

```html
<div class="cal-months" :style="{ gridTemplateColumns: `repeat(${weeks.length}, 11px)` }">
  <span v-for="m in months" :key="m.index" :style="{ gridColumn: m.index + 1 }">
    {{ m.label }}
  </span>
</div>
```

关键是 `gridColumn: index + 1`——把标签放到它所在的那一列，而不是用绝对定位去猜偏移量。宽度一变，绝对定位就全错了。

## 几个容易忽略的细节

| 问题 | 处理 |
| --- | --- |
| 窄屏放不下 53 列 | 外层 `overflow-x: auto`，内部用 `inline-flex` 保持真实宽度 |
| 空位被染成浅色 | 单独加 `is-empty` 类，把背景设成透明 |
| 悬停时格子跳动 | 用 `outline` + `transform: scale()`，不要改 `border` |
| 读屏软件读不了方块 | 容器加 `role="img"` 和一句 `aria-label` |

## 颜色分级的写法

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

整张图不到 60 行 CSS。真正花时间的不是排版，是想清楚"空位"和"跨月"这两件事怎么表示。
