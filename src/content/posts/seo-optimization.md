---
title: 给博客补一遍 SEO
date: 2026-11-28
tags: [SEO, 工程]
cover: /covers/seo-optimization.jpg
summary: 站点原来比我以为的完整，缺的是软 404、分享图和结构化数据这三块。记一遍怎么量的、改了什么、以及没敢动的部分。
---

这次没动设计，只补「机器能不能读懂」的那一层。动手之前先量了一遍，结果和预想有出入：基础比记忆里好，问题比想象中少，但每一条都挺要命。

## 一、先量一遍再动手

判断依据不能是自己记得什么，得看线上实际吐出来的 HTML。用 `curl` 拉一份文章页，只看 `<head>`：

```bash
curl -s https://home.leipishu.com/posts/build-notes | head -30
```

拉下来才确认，构建期的那个插件已经在干活了——每条路由一份独立 HTML，`title`、`description`、`canonical` 都是按页面注入的，不是 SPA 运行时改的。这一点很关键：Twitter、微信、Slack 的预览卡片只认静态 HTML，运行时改 meta 它们看不到。

| 项 | 状态 |
| --- | --- |
| 每路由独立 HTML | 有，24 份 |
| title / description / canonical | 有 |
| sitemap / robots / RSS | 有 |
| OG / Twitter 卡片 | 有文字，没图 |
| 结构化数据 | 只有 `BlogPosting` |
| 未知路径 | 返回 200 |

表格里后三行就是要修的东西。

## 二、软 404

`curl -o /dev/null -w "%{http_code}" https://home.leipishu.com/nope` 返回 **200**。

原因在部署配置：`vercel.json` 里一条 catch-all 的 `rewrites`，把没匹配到的路径全部重写到 `index.html`。文件系统里确实没有 `/nope`，但重写规则把它变成了首页的一份副本，状态码自然是 200。

这个问题的坏处不在于用户，而在于搜索引擎：无效地址被当成有效页面收录，白占抓取配额，还可能和真实页面抢排名。

`rewrites` 改不了状态码，只能换成 `routes`：

```json
"routes": [
  { "handle": "filesystem" },
  { "src": "/.*", "dest": "/404.html", "status": 404 }
]
```

`handle: filesystem` 先让 Vercel 去找真实文件，找不到才落到 404。同时构建时生成一份 `404.html`，带 `noindex`、去掉 canonical——404 页面本来就不该被索引，留着 canonical 反而在告诉爬虫「这个地址是有效的」。

改完部署，`/nope` 从 200 变成 404，文章页和中文标签页仍然 200。

有个坑：`routes` 和 `rewrites` 不能共存。改的时候是整块替换，不是加一条。

## 三、分享卡片和描述

分享卡片缺的是图。`twitter:card` 当时是 `summary`，也就是纯文字卡片。七张封面本来就在仓库里，补上就行：

```html
<meta property="og:image" content="https://home.leipishu.com/covers/build-notes.jpg">
<meta property="og:image:width" content="1280">
<meta property="og:image:height" content="672">
<meta property="og:image:alt" content="建站心得">
<meta name="twitter:card" content="summary_large_image">
```

宽高不是可选项。没有尺寸，抓取方要等图片下载完才知道比例，很多平台干脆先显示一个占位框。封面统一是 1280×672，和 OG 推荐的 1.91:1 基本一致，直接写死就行。

文章页用自己的封面，其他页面拿最新一篇的封面兜底——总比没有强。

描述的问题更隐蔽。`/posts` 的 description 原本是「共 7 篇」，`/tags` 是「按标签浏览文章」。这种描述对机器和人都没信息量，等于把摘要位浪费了。

改成把真实标签写进去：

> 雷劈树的全部文章，共 7 篇，涉及 前端、工程、复盘、CSS 等主题：Minecraft 模组开发、前端工程与工具实践。

标签按篇数排序取前四个，篇数变化时描述跟着变，不需要手动维护。

顺手把列表封面的 `alt` 补了。原来写的是 `alt=""`——从无障碍角度看，缩略图紧挨着标题，留空是对的，避免读屏重复念一遍标题。但从图片搜索的角度，空 alt 等于放弃这一块流量。权衡之后改成「文章标题 + 封面」。

## 四、结构化数据

原来只有一个 `BlogPosting`，信息够用但漏了两样。

第一样是 `BreadcrumbList`。搜索结果里标题下面那行层级路径就是它：

```json
{
  "@type": "BreadcrumbList",
  "itemListElement": [
    { "@type": "ListItem", "position": 1, "name": "首页", "item": "https://home.leipishu.com/" },
    { "@type": "ListItem", "position": 2, "name": "文章", "item": "https://home.leipishu.com/posts" },
    { "@type": "ListItem", "position": 3, "name": "建站心得", "item": "https://home.leipishu.com/posts/build-notes" }
  ]
}
```

第二样是 `WebSite` 加 `SearchAction`。这是首页才放的，作用是告诉搜索引擎「这个站有站内搜索，入口是这个 URL 模板」：

```json
{
  "@type": "WebSite",
  "potentialAction": {
    "@type": "SearchAction",
    "target": { "@type": "EntryPoint", "urlTemplate": "https://home.leipishu.com/posts?q={search_term_string}" },
    "query-input": "required name=search_term_string"
  }
}
```

`urlTemplate` 必须和站内搜索的真实参数对上。我的搜索页读的是 `?q=`，所以模板里就是 `q`。写错了搜索引擎也发现不了，只会静默失效。

多个类型要放在同一个脚本里，用 `@graph` 包起来，`@context` 只写一次：

```json
{ "@context": "https://schema.org", "@graph": [ ... ] }
```

顺带把 `Person` 补全了，`sameAs` 指向 GitHub、Bilibili、Modrinth 这些账号。搜索引擎靠它把散落在各个平台的同一个人串起来。

## 五、没做的部分

页面正文仍然是空的。构建出来的 HTML 里 `<div id="app"></div>` 就是这样，内容全靠 JS 渲染。

Google 能执行 JS，但有渲染队列，慢的时候几天到几周；百度基本拿不到；微信、Telegram 的预览也拿不到正文。

这块没做，因为要选方案：只预渲染正文（爬虫能读到，但首屏会闪一下），还是改造成 SSR 加 hydration（无闪烁，但要处理 `localStorage`、`matchMedia` 这些浏览器 API）。前者半天能跑通，后者要动入口。等想清楚再动。

## 六、期望

补完这些，顺手把主域从 `home.leipishu.com` 换成了 `www.leipishu.com`。

换域名跟这些 meta 标签没关系：子域名是独立站点，权重不和根域共享。挂在 `home` 下面怎么优化，也只是在自己那一亩三分地里打转。换到 www 之后，根域和 www 指向同一处，外链和品牌搜索才算归到一起。

但这仍然是个新站。上面这些改动能保证「该被收录的被收录、该显示图的地方有图」，指望它们带来流量跃升不现实。

真正的杠杆还是内容和更新频率。SEO 是让已有的内容不被浪费，不是替代内容本身。
