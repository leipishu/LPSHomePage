---
title: 把界面文案抽进配置文件
date: 2026-11-27
tags: [前端, 工程]
cover: /covers/config-driven.jpg
summary: 改一句话要翻十个组件，是内容站最常见的摩擦。这次把它一次性解决掉。
---

站点做完之后我发现一个问题：改一句「共 N 篇」，要翻三个文件；改页脚版权，要去翻组件。文本散在模板里，改起来比改代码还累。

## 结构

`public/config.json` 里加一个 `copy` 段，按页面分区：

```json
{
  "copy": {
    "nav": { "home": "首页", "posts": "文章", "about": "关于" },
    "posts": {
      "title": "文章",
      "lede": "共 {n} 篇",
      "found": "找到 {n} 篇",
      "empty": "没有同时包含这些标签的文章，减少一个试试。"
    },
    "post": { "minutes": "约 {n} 分钟", "newer": "更新", "older": "更早" },
    "footer": { "rights": "© {year} {name}" }
  }
}
```

组件里只读，不写：

```ts
const text = site().copy
```

```html
<p class="list-lede">{{ fill(text.posts.lede, { n: total }) }}</p>
```

## 占位符

带数字的文案不能写死，否则得为每种情况准备一句。用一个极简的替换函数：

```ts
export function fill(template: string, vars: Record<string, string | number>): string {
  return template.replace(/\{(\w+)\}/g, (whole, key) =>
    key in vars ? String(vars[key]) : whole,
  )
}
```

找不到的占位符原样保留，方便发现拼错。`{year}` 这种每年会变的值也走这里，不用等到明年再改。

## 关于页改成 Markdown

长文放在 JSON 字符串里很难受——换行要转义，段落之间没法加标题。改成独立的文件：

```ts
const modules = import.meta.glob('../content/about.md', {
  query: '?raw',
  import: 'default',
  eager: true,
}) as Record<string, string>

export function aboutHtml(): string {
  const raw = Object.values(modules)[0]
  return raw ? (marked.parse(raw) as string) : ''
}
```

`eager: true` 让它在构建时就把内容打进包里，运行时不发请求。样式直接复用文章正文的 `.prose`，不用另写一套。

## 代价

**类型要手写。** `config.json` 是运行时加载的，TypeScript 不知道里面有什么，`CopyConfig` 接口得自己维护。改结构时忘了改类型，要等到运行时才发现是 `undefined`。

**JSON 不支持注释。** 想说明某个字段的用途，只能写在 README 里，或者用字段名本身表达。

**改错文案不会有编译期报错。** 少一个逗号，整个配置读不出来，页面直接进错误态。所以 `loadSite` 要捕获并给出明确提示，而不是白屏。

这三点都是静态配置的固有成本。换来的是：改文案不用碰代码，也不用重新理解组件结构。

## 顺带一个原则

**组件不存文本，文本不存组件。**

这条规则听起来像教条，但它解决的是真实问题：内容站会持续改文案，而改文案的人不一定想看 `v-if` 和 `v-for`。把文本收在一处，改的人只需要打开一个文件。
