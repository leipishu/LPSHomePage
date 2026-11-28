---
title: 用 WAAPI 编排一段循环动效
date: 2026-11-27
tags: [前端, 动效]
cover: /covers/web-animation.jpg
summary: 三段动画轮流播放，每段要串行、要能打断、要尊重系统的减少动效设置。
---

首屏标识的入场是一段循环：点阵生成、描边书写、印章落版，三段轮播，每段落定后停一秒。

## 为什么不用 CSS 关键帧

第一版是 CSS `@keyframes`，每条路径配一组 `animation-delay`。要做「A 段结束后 B 段才开始」，只能靠 `delay` 硬凑时间轴，改一个时长要重算一串。而且中途想取消，得去清内联样式。

Web Animations API 把动画变成对象，可以 `await`、可以 `cancel()`：

```ts
const anim = el.animate(
  [{ opacity: 0, transform: 'scale(0.1)' }, { opacity: 1, transform: 'scale(1)' }],
  { duration: 240, delay: 120, easing: 'cubic-bezier(0.16, 1, 0.3, 1)', fill: 'both' },
)
await anim.finished
```

`fill: 'both'` 表示动画结束后保持最后一帧，这对「先隐藏、再显示」的场景是必须的。

## 串行用 await，循环用 while

```ts
const PHASES = [phaseDots, phaseDraw, phaseStamp]

async function loop() {
  let i = 0
  while (alive) {
    const phase = PHASES[i++ % PHASES.length]
    try {
      await phase()
    } catch {
      return            // 组件卸载时动画被 cancel，finished 会 reject
    }
    await wait(HOLD)
    clear()             // 清掉上一轮，避免样式堆积
  }
}
```

`alive` 是一个布尔标志，`onUnmounted` 里置 false。这样卸载之后循环不会继续跑。

## 坑：动画值优先于内联样式

第一段开始时要把所有元素隐藏：

```ts
function hideAll() {
  ink.value.style.opacity = '0'
  dots.value.querySelectorAll('rect').forEach((n) => (n.style.opacity = '0'))
}
```

但上一轮的动画还挂着 `fill: 'both'`，浏览器会认为动画里那一帧的 `opacity: 1` 优先级更高，**内联样式不生效**。表现是「该隐藏的时候没隐藏」，第二段动画一开始就看见完整的图。

解法是隐藏之前先取消：

```ts
function clear() {
  anims.forEach((a) => {
    try { a.cancel() } catch { /* 已经结束 */ }
  })
  anims = []
}
```

每次 `animate()` 的返回值都 push 进 `anims`，`clear()` 统一取消。`cancel()` 对已结束的动画可能抛错，包一层 try。

## 点阵的波次

点阵是 267 个 `<rect>`，每个单独做动画，延迟按对角排序：

```ts
const delay = Math.round((x + y) / PITCH) * 9   // PITCH = 24
```

`x + y` 相同的位置构成一条从左上到右下的对角线，所以点亮顺序是斜着扫过去的。格子间距是 24px，除以它得到「第几圈」，乘 9ms 就是延迟。

实测最远的一格延迟约 630ms，加上单格 240ms 的时长，整段约 870ms。太快会糊成一片，太慢会显得卡。

267 个元素同时做动画听起来很重，但只动 `opacity` 和 `transform`，都在合成层上，实测不掉帧。

## 尊重系统设置

`prefers-reduced-motion` 打开时，直接给最终状态，不启动循环：

```ts
onMounted(() => {
  if (prefersReducedMotion()) {
    showAll()
    return
  }
  void loop()
})
```

CSS 那边也要配套——把关键帧动画关掉，同时保证元素是可见的。否则「关掉动画」会把内容一起关没。

## 一个细节：hover 不要再动

标识的 hover 效果最早是让暖色层持续平移，结果看起来像「后面的颜色在乱变」。现在只留 `transform: scale(1.02)` 和一层光晕，安静很多。

动效的原则和写文案差不多：能少一处就少一处。
