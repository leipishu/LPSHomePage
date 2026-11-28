---
title: 给 Markdown 加一套提示块
date: 2026-11-28
tags: [前端, 工程]
cover: /covers/markdown-callouts.jpg
summary: 用 marked 的 blockquote 渲染器接管 GitHub 那套语法，配色直接借代码高亮的令牌。
---

文章里总要插几句"这里容易踩坑"或者"这条别照抄"。之前只能写成普通引用，跟真正的引文混在一起，读者分不出轻重。

GitHub 那套写法正好解决这个：类型写在引用块第一行，渲染成一个带颜色和图标的小块。

## marked 拿到的是什么

先看解析结果，用 15.0.12 实测：

```js
md.parse('> [!TIP]\n> 这是一段提示。\n>\n> 第二段')
```

得到的是：

```html
<blockquote>
<p>[!TIP]
这是一段提示。</p>
<p>第二段</p>
</blockquote>
```

关键在中间那个换行：标记和正文在同一个 `<p>` 里，用 `\n` 分开。浏览器把换行当空格，所以不处理的话，页面上会原样显示 `[!TIP] 这是一段提示。`。

## 接管 blockquote

marked 允许替换渲染器。`blockquote` 拿到的是子节点的 token 数组，得自己再渲染一遍：

```ts
md.use({
  renderer: {
    blockquote(token) {
      const inner = md.parser(token.tokens)
    },
  },
})
```

`md.parser` 是个函数，不是 `md.parser.parse`。第一次写成后者，类型检查直接报 `Property 'parse' does not exist`。

接着从 HTML 里把标记摘出来：

```ts
const CALLOUT =
  /^\s*<p>\s*\[!(NOTE|TIP|IMPORTANT|WARNING|CAUTION)\]([^\n<]*)(?:\n([\s\S]*?))?<\/p>/
```

三段捕获分别是类型、行尾剩余部分、换行之后的正文。摘掉标记后要把首段重新包回 `<p>`，再拼上后面的段落，否则第二段会跟第一段黏在一起。

输出用 `<aside class="callout" role="note">`，不用 `div` 套 `div`：读屏软件遇到 `role="note"` 会把它当补充说明念，而不是当成正文的一部分。

## 行尾那段算标题还是正文

`> [!TIP] 用缓存` 这种写法里，`用缓存` 是标题还是正文？两种都说得通。

判断依据是有没有第二行：有换行时，行尾那段当标题，换行之后是正文；只有一行时，那段就是正文。两种写法都不会丢内容。

> [!TIP] 缓存优先
> 同一份数据算三次，不如算一次存起来。标题和正文分开写，读起来更清楚。

## 颜色借代码高亮的

最省事的做法是给每种类型配一套色值，但站里已经有一套语义色——代码高亮的 `--syn-*` 令牌，深浅两套主题都调过对比度。五种类型直接映射过去：

| 类型 | 颜色来源 | 用在哪 |
| --- | --- | --- |
| NOTE | `--syn-title` | 补充说明，不影响主线 |
| TIP | `--syn-string` | 更省事的做法 |
| IMPORTANT | `--syn-attr` | 不看会出问题 |
| WARNING | `--syn-number` | 有副作用，动手前先备份 |
| CAUTION | `--syn-meta` | 不可逆操作 |

换主题时提示块跟着变，不用维护第二套配色。

```css
.callout {
  --callout: var(--syn-title);
  border-left: 2px solid var(--callout);
  background: color-mix(in srgb, var(--callout) 6%, transparent);
}

.callout[data-type='tip'] {
  --callout: var(--syn-string);
}
```

底色只给了 6%，剩下的交给左边那条 2px 的竖线。整块要是也染成饱和色，一页里出现三次就会很吵。

## 五种类型长这样

> [!NOTE]
> 补充说明，不影响主线。读的时候可以跳过。

> [!TIP]
> 更省事的做法。看到这里值得停一下。

> [!IMPORTANT]
> 不看会出问题。比如构建前要清 `dist/`。

> [!WARNING]
> 有副作用。动手前先备份。

> [!CAUTION]
> 不可逆操作。删了就没了。

## 标签文字为什么没走配置

站里的界面文案都在 `config.json`，改文案不用碰组件。提示块是例外。

Markdown 在模块加载时就渲染完了，而配置是运行时 `fetch` 的，那会儿还没拿到。构建期还要给每条路由生成静态 HTML，里面同样得有这些文字。两边都要求标签在解析时就是确定的，所以只能写在渲染器旁边。

代价是改标签要动代码，收益是少一层异步依赖。五个词，认了。

## 怎么用

正文里三行：

```md
> [!WARNING]
> 删除前先导出。
```

动态页面用的是同一个渲染器，那边也能写。

最后一句：提示块的作用是让读者**跳过**或者**停下**。五种类型已经够细了，满屏都是彩色块的时候，它们就全都失效了。
