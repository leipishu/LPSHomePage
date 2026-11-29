# [雷劈树 · leipishu](https://www.leipishu.com)

个人主页 + 博客。Vue 3 + TypeScript + Vite，没有 UI 框架，没有后端，没有统计脚本。

首屏是一枚会自己组装起来的标识，往下是技能、文章、GitHub 贡献和关于。

## 页面结构

```
首页  /            首屏 + 卡片墙（文章 / 动态 / 技能 / 代码记录）+ 关于
文章  /posts       搜索、按标签筛选、按年份分组
正文  /posts/:slug 侧栏信息卡 + 目录 + 上下篇 + 阅读进度
关于  /about       简介、链接、技能与贡献卡片
```

路由用 history 模式（`/posts?tag=Rust`），地址干净、可以直接分享。每条路由在构建期都有一份自己的静态 HTML，所以直接访问子路径不会 404，也不依赖托管方的 SPA 回退；只有真正不存在的地址才落到 `404.html`。结尾斜杠（`/posts/x/`）会被抹平，旧的 `#/posts/xxx` 链接会在首次加载时自动换成新地址。

## 特性

- **标识动效** —— 位图 logo 矢量化成两层（暖色 / 实心墨色）。三段动画轮播：点阵逐格亮起拼成形状、描边书写、印章落版；每段落定后暖色层压上，静止时保持完整状态
- **Markdown 博客** —— `src/content/posts/*.md`，自写 frontmatter 解析，`marked` 渲染
- **代码高亮** —— 构建期用 `highlight.js` 上色，支持 ts/js/css/html/java/groovy/bash/json/markdown；每块带语言标签和复制按钮
- **提示块** —— `> [!NOTE]` / `TIP` / `IMPORTANT` / `WARNING` / `CAUTION` 五种类型，渲染成带图标和颜色的块，可以在标记后面写标题；配色复用代码高亮的语义色，两套主题自动跟随
- **图片集** —— `/gallery` 相册索引，`/gallery/<相册>` 网格 + 看图器。看图器左侧看图、右侧是信息栏（标题、说明、拍摄时间、像素尺寸、文件名、下载），信息栏可以收起（按钮或 `I` 键），图区跟着放大，翻页按钮也跟着让位；左右键翻页、Esc 关闭。相册元数据是 `src/content/gallery/<相册>.json`，照片可以指向本地文件（`file`）或外链（`url`）；不写 `photos` 就自动收集 `src/assets/gallery/<相册>/`，文件名 `01-说明.jpg` 的破折号后面当标题
- **两档图片** —— 展示链路完全不碰图床：`scripts/gen-thumbs.py` 把每张图压成站内的 `public/img/thumb/<相册>/`（720px，约 25KB）和 `public/img/view/<相册>/`（1440px，约 90KB），网格只下缩略图，看图器只下预览图，原图留给「下载原图」。外链图床（GitHub + Cloudflare）单张 3MB 起，这套做法把首屏图片体积压到原来的 1% 左右
- **加载动效** —— 相册封面和缩略图未就绪时铺一层扫光，加载完淡入；看图器点开先用网格里已经缓存好的缩略图垫底（虚化），预览图到了再淡入，所以不会出现「图开了、缩略图还在转」
- **看图器动效** —— 打开时整体淡入、图轻微放大；翻页按方向横移一点，信息栏内容同时上浮；关闭反向淡出缩小
- **图片缓存** —— 看图器看过的预览图存进 Cache Storage（上限 120MB，超了按「最久没用」删），再次打开直接读本地、不发请求；鼠标在某格上停 140ms 就预取该图的预览版，翻页时顺带备好下一张
- **短动态** —— `/notes` 时间轴，只记琐碎事。数据在 `src/content/notes.md`，新条目加在最上面，`---` 分隔，首行是 `YYYY-MM-DD HH:mm`；日期行后面可以跟 `#标签`
- **标签页** —— `/tags` 是词云（字号跟文章数走），`/tags/<标签>` 单页列出该标签下的文章
- **相关文章** —— 按标签重叠度排序，自动排除上下篇
- **标题锚点** —— h2/h3 的 id 由标题文字生成，悬浮出现 `#` 可复制段落链接；目录跟随滚动高亮
- **文章封面** —— frontmatter 写 `cover: /covers/<slug>.jpg`；没写就用 slug 生成一个稳定的深色渐变 + 钢笔图标。文章页顶部是横穿整屏的横幅：封面放大做毛玻璃底，左侧标题/摘要/时间/阅读时长/字数/标签，右侧一张白框微倾的清晰封面
- **封面缓存** —— 进站就把所有封面取成 blob 存在内存里，站内跳转不重复请求；封面构建前压到 1280px / quality 78，七张合计不到 300KB
- **图片灯箱** —— 正文图片点击放大，Esc 或点击空白关闭
- **草稿** —— frontmatter 写 `draft: true`，构建时排除，开发时仍可见
- **RSS / sitemap / 静态 meta** —— 构建期生成 `feed.xml`（文章）、`notes.xml`（动态，单独一份，避免刷屏）、`sitemap.xml`、`robots.txt`，并给每条路由写一份带 OG、canonical、JSON-LD 的 HTML
- **搜索** —— 顶栏入口，按 `/` 或 `⌘K` 唤起弹层；标题、摘要、正文全文匹配，方向键 + 回车打开
- **标签筛选** —— 可同时选多个（并集，命中任意一个就列出），再点一次取消；状态写进 URL，可分享
- **文章侧栏** —— 阅读时长、标签、自动生成的目录（h2 / h3 加锚点），桌面端吸顶、窄屏移到标题下方
- **阅读体验** —— 顶部阅读进度条、上下篇导航、回到顶部
- **技能卡片** —— 图标卡片，悬浮展开长描述、关联仓库和按标签匹配的文章，内容在 `config.json`
- **GitHub 贡献图** —— 只取最近半年（26 周），运行时向接口拉最新数据，localStorage 缓存 10 分钟；接口不可用时退回构建期快照，两者都没有才显示提示
- **卡片墙** —— 首页正文区是一组 12 栏网格卡片：文章 7 栏、动态 5 栏、技能 5 栏、代码记录 7 栏，两行的竖缝错开；窄屏依次堆叠
- **两套配色** —— 深色 / 浅色，跟随系统，选择存 `localStorage`
- **浮岛顶栏** —— 滚动后收成一枚胶囊，圆角与按钮一致
- **页面转场与揭示** —— 路由切换淡入上移；文章行、侧栏、年份分组进入视口时依次浮现
- **首屏鼠标交互** —— 光标附近浮出一层更亮的网格，标识跟着轻微视差
- **字标** —— 首页标题不是文字，是把「雷劈树」渲染后矢量化的字形路径，斜切 + 一道劈痕 + 暖色套印错位，和标识同一套语言
- **自定义右键菜单** —— 复制链接、回到顶部、切换主题、查看源码；输入框和按住 Shift 时保留系统菜单
- **图标** —— Font Awesome Free 与 Simple Icons 内联成 SVG（`scripts/fetch-icons.mjs` 生成），不引 CDN、不用 emoji
- **无障碍** —— 键盘焦点可见、贡献图有 `aria-label`、揭示动画的初始态由 JS 添加（脚本不跑时内容照常可见）

## 技术栈

| | |
|---|---|
| 框架 | Vue 3（`<script setup>` + Composition API） |
| 语言 | TypeScript（strict，`vue-tsc` 全量检查） |
| 构建 | Vite 6 |
| 包管理 | pnpm 12（`pnpm-lock.yaml` 入库） |
| Markdown | `marked` |
| 代码高亮 | `highlight.js`（只注册用到的语言） |
| 样式 | 原生 CSS + CSS 变量，无预处理器 |
| 运行时依赖 | `vue`、`marked`、`highlight.js` |

## 目录

```
src/
├── main.ts
├── App.vue                 加载配置 → 主题 → 路由 → 视图
├── content/posts/*.md      ★ 文章
├── content/gallery/*.json  相册元数据（照片清单 / 说明 / 时间）
├── content/thumbs.json     缩略图清单（gen:thumbs 生成，要提交）
├── assets/gallery/         照片（按相册分目录）
├── core/
│   ├── site.ts             config.json 读取与类型
│   ├── posts.ts            glob + 目录 + 搜索 + 相关文章
│   ├── covers.ts           封面预加载与内存缓存
│   ├── frontmatter.ts      frontmatter 解析（构建脚本也用）
│   ├── gallery.ts          相册：JSON 元数据 + 本地/远程照片
│   ├── photo-cache.ts      看图器的 Cache Storage 缓存与预取
│   ├── notes.ts            短动态：解析 + 渲染
│   ├── note-parse.ts       动态的纯解析（构建脚本也用）
│   ├── markdown.ts         统一渲染（代码块 + 提示块 + 高亮）
│   ├── highlight.ts        highlight.js 语言注册与别名
│   ├── code-copy.ts        代码块复制按钮
│   ├── router.ts           history 路由（含查询参数）
│   ├── theme.ts            深/浅切换与持久化
│   ├── contributions.ts    贡献数据与按周分组
│   ├── reveal.ts           滚动揭示指令
│   ├── search.ts           搜索弹层开关
│   └── env.ts              设备探测、BASE_URL 拼接
├── components/
│   ├── SiteNav.vue / SiteFooter.vue
│   ├── LogoMark.vue        ★ 标识与三段组装动效
│   ├── Wordmark.vue        首页 SVG 字标（矢量字形）
│   ├── wordmark-paths.ts   字形路径（脚本生成）
│   ├── SearchDialog.vue    搜索弹层
│   ├── logo-paths.ts       矢量路径（脚本生成，勿手改）
│   ├── Icon.vue / icons.ts 内联图标（Font Awesome + Simple Icons）
│   ├── ContextMenu.vue     自定义右键菜单
│   ├── ContributionGraph.vue
│   ├── ImageLightbox.vue   正文图片放大
│   ├── PhotoViewer.vue     相册看图器（翻页 / 键盘）
│   ├── SkillGrid.vue       技能卡片 + 悬浮详情
│   ├── PostList.vue
│   └── BackToTop.vue
├── views/                  Home / Posts / Post / Notes / Gallery / Album / Tags / About / NotFound
└── styles/
    ├── tokens.css          两套配色令牌
    └── app.css             版式与正文排版
```

## 开发

包管理器是 pnpm（版本钉在 `package.json` 的 `packageManager` 字段，Vercel 按它装）。

```bash
pnpm install
pnpm dev           # http://localhost:5173
pnpm build         # 类型检查 + 打包到 dist/
pnpm preview       # 预览构建结果，路由与线上一致
```

`preview` 复刻了 `vercel.json` 的规则：命中 `dist` 里对应的静态页就返回那一份（标题、OG、canonical 都是这一页的），没命中返回 `404.html` 且状态码 404。所以 meta 和 404 都能在本地核对，不用等部署。

`dev` 和 `build` 之前会自动跑 `scripts/gen-contributions.mjs`，抓一份 GitHub 贡献数据写进 `public/contributions.json`。

**关于 `pnpm-workspace.yaml`**：pnpm 12 默认不执行依赖的安装脚本，`allowBuilds` 里逐项放行。目前只放行了 `esbuild`（Vite 打包依赖它校验平台二进制）。以后新增带 postinstall 的依赖，pnpm 会提示，把它加进这个文件即可；不写会导致构建时二进制缺失。

这份文件只是**兜底快照**——页面在浏览器里会直接向 `github-contributions-api.jogruber.de` 要最新数据（免密钥、开了 CORS），缓存 10 分钟，所以平时不用为了刷新贡献图重新构建。取数顺序是：

1. localStorage 缓存（10 分钟内直接用）
2. 实时接口
3. 构建期快照 `contributions.json`
4. 都没有 → 显示「贡献数据没取到」的提示

没网或接口挂了会写空快照，不影响构建。

## 写一篇新文章

在 `src/content/posts/` 新建 `.md`，文件名就是 URL：

```markdown
---
title: 标题
date: 2026-11-20
tags: [Rust, 工具]
summary: 一句话摘要，会出现在列表里。
---

正文用 Markdown 写。二级和三级标题会自动进目录。
```

`date` 决定排序，`tags` 决定筛选与列表右侧的标签。阅读时长按中文字数 / 340 + 英文词数 / 210 估算。

## 加一个相册

在 `src/content/gallery/` 新建 `<slug>.json`，照片放 `src/assets/gallery/<slug>/`：

```json
{
  "title": "相册标题",
  "date": "2026-11-28",
  "summary": "一句话，显示在标题下面",
  "body": "可选，Markdown，显示在网格上方",
  "photos": [
    {
      "file": "01-街灯刚亮.jpg",
      "caption": "街灯刚亮",
      "taken": "2026-11-28 15:35",
      "description": "看图器右侧显示的长说明"
    }
  ]
}
```

- 照片可以用 `file` 指向本地文件，也可以直接用 `url` 指向外链。外链靠 `fetch` 取回 blob 再触发下载（跨域时 `<a download>` 无效），取不回来就退回新标签打开
- 不写 `photos` 就自动收集整个目录，按文件名排序，`01-说明.jpg` 的破折号后面当标题
- `caption`、`taken`、`description` 都可以省略，信息栏会自动少显示几行
- 相册按 `date` 倒序排列

### 加完图要生成缩略图

网格和看图器显示的是本地 WebP，不是原图，所以每次增删照片后跑一次：

```bash
pnpm gen:thumbs          # 只补缺的，已有产物跳过
pnpm gen:thumbs --force  # 全部重做（改了压缩参数时用）
```

- 产物在 `public/img/thumb/`（720px）和 `public/img/view/`（1440px），`src/content/thumbs.json` 是清单（原图地址 → 两档路径 + 原图像素尺寸），都要提交进仓库
- 原图下载后缓存在 `.cache/photos/`（已 gitignore），重跑不会重复下载；`--clean` 跑完就删
- 参数可调：`--thumb 720 --view 1440 --quality 74 --jobs 12`
- 漏跑也不会崩：清单里查不到就退回原图，`pnpm dev` 时控制台会提示哪张缺了

## 配置

**界面上所有文案都在 `public/config.json` 里**，组件不写死任何文本。构建后也能直接改，不用重新打包。

| 字段 | 作用 |
|---|---|
| `profile` | 名字、handle、个性签名、头像、职位、首屏一句话、首页用的短介绍、GitHub 用户名、仓库地址 |
| `copy` | 全部界面文案：导航、按钮、各页标题与说明、空状态、右键菜单、搜索弹层、贡献图、页脚 |
| `social` | 关于页与首页的链接列表 |
| `skills` | 技能分组，每组 `{ group, icon, items }`；每项可带 `icon`、`detail`、`projects`（仓库名）、`tags`（关联文章） |
| `repos` | 仓库清单 `{ name, url, desc, lang }`，技能卡片按名字引用 |

`copy` 里带 `{n}`、`{date}`、`{year}`、`{name}` 的地方是占位符，渲染时替换，比如：

```json
"allPosts": "全部 {n} 篇",
"minutes": "约 {n} 分钟",
"rights": "© {year} {name}"
```

**关于页正文是独立的 Markdown 文件**：`src/content/about.md`，支持标题、列表、粗体、链接、代码块，样式沿用文章正文。改介绍只动这个文件即可。

## 换 logo

源图放在 `assets-src/logo-source.jpg`。脚本会裁到主体、按颜色分成墨色与暖色两层，再用洪水填充把笔锋里的白色高光并进墨色，同时让墨色避开被包住的暖色区域——这样中间那块黄色能从下面透出来，敞开的缺口也照常保留，并按固定步长采样出点阵，最后输出 `src/components/logo-paths.ts`：

```bash
pnpm add -D potrace jimp
node scripts/trace-logo.mjs
pnpm remove potrace jimp   # 产物已生成，依赖可以不留在项目里
```

注意掩膜必须用纯白底：potrace 会把中灰也判成前景，整块吞掉。

## 换图标

图标从 Font Awesome Free 拉取并内联，不引 CDN：

```bash
node scripts/fetch-icons.mjs   # 编辑脚本里的 SOLID / BRANDS 列表
```

## 配色

`src/styles/tokens.css` 里只有两段：`html[data-theme='dark']` 和 `html[data-theme='light']`。换色只改变量，图形与排版一行都不用动。

强调色取自标识里的黄：深色模式 `#ffd21f`，浅色模式降到 `#9a6400` 保证对比度。标识的墨色取自 `currentColor`，所以深色下是浅色笔锋、浅色下是深色笔锋。

## 部署

Vite 静态站点，`pnpm build` 后把 `dist/` 交给静态托管。构建期会为每条路由写一份 `index.html`，标题、描述、OG、canonical、JSON-LD 都在里面——直接打开 `/posts/<slug>` 拿到的是这一篇的静态页，不是空壳。

`vercel.json` 已写好 `framework: vite`、`outputDirectory: dist`、`installCommand: pnpm install --frozen-lockfile`、`buildCommand: pnpm build`，路由规则是「先按文件系统找，找不到返回 `404.html` 并给 404」。换托管方时补同样的规则：不存在的地址要真返回 404，不要一律回退 `index.html`，否则无效地址会被当成有效页收进索引。

`pnpm-lock.yaml` 必须入库——Vercel 靠它识别 pnpm 并跑 `--frozen-lockfile`，缺了会退回 npm 装依赖。改了 `package.json` 记得提交新锁文件，否则部署会因锁文件不同步直接失败。

地址结尾的斜杠会在首次加载时抹掉（`/posts/x/` → `/posts/x`），外部链接、复制粘贴、目录索引都能正常打开。

部署在子路径时，在 `vite.config.ts` 里加 `base: '/repo-name/'`。

## 致谢

图标来自 [Font Awesome Free](https://fontawesome.com/license/free)（CC BY 4.0）和 [Simple Icons](https://simpleicons.org)（CC0）；技术标志（Rust、Python、TypeScript、Vite、Vue）走后者，Java 用 Font Awesome 的品牌图标，Minecraft 是手绘的等轴立方体。

## 浏览器

Chrome / Edge / Firefox / Safari 16+。用到了 ES2022、CSS 变量、`backdrop-filter`、`IntersectionObserver`、`ResizeObserver`、`color-mix()`、`transform-box`。不支持 IE。

## License

MIT
