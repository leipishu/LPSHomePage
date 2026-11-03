# [LEIPISHU Terminal Homepage](https://home.leipishu.com)

终端风格的个人主页。Vue 3 + TypeScript + Vite，没有 UI 框架，没有后端，也没有统计脚本。

页面本身就是一个可用的 shell：输入命令、切换主题、翻虚拟文件系统，背景还有一条自己会找路的贪吃蛇。

## 特性

- **可交互终端** —— 命令注册表、历史记录、Tab 补全（命令名 + 路径）、`Ctrl+L` 清屏、`Ctrl+C` 取消、粘性滚动
- **41 条命令** —— 文件系统、系统信息、网络、Git、彩蛋，`man` 有手册页
- **虚拟文件系统** —— `cd` / `ls` / `cat` / `tree` / `grep` / `find` 都是真的，内容由 `config.json` 生成
- **8 套配色** —— CSS 变量切换，选择存 localStorage，首屏前就应用，不会闪
- **背景贪吃蛇** —— BFS + 洪水填充自动寻路，也可以切玩家模式手动玩，支持触屏滑动和虚拟方向键
- **可拖拽 / 缩放的终端窗口** —— 8 方向缩放，双击标题栏归位，拖出视口有提示
- **主题化光标** —— 箭头 / 指针 / 文本 / 拖拽 / 8 向缩放全部用主题色 SVG 重画
- **右键菜单** —— 上下文感知：链接、终端、游戏中三种菜单，支持键盘导航
- **配置驱动** —— 除样式外的内容都在 `public/config.json`，运行时 fetch，改完刷新即可

## 技术栈

| | |
|---|---|
| 框架 | Vue 3（`<script setup>` + Composition API） |
| 语言 | TypeScript（strict，`vue-tsc` 全量检查） |
| 构建 | Vite 6 |
| 样式 | 原生 CSS + CSS 变量，无预处理器 |
| 依赖 | 运行时只有 `vue` |

## 目录结构

```
leipishu-terminal/
├── index.html                入口，含首屏主题预置脚本
├── vite.config.ts
├── tsconfig.json
├── scripts/
│   └── gen-git.mjs           导出 git log → public/git-log.json
├── public/
│   ├── config.json           ★ 所有可配置内容，运行时读取
│   ├── favicon.ico
│   └── assets/leipishu.jpg   头像
└── src/
    ├── main.ts
    ├── App.vue               启动流程：加载配置 → 主题 → 开场动画
    ├── types/
    │   ├── config.ts         config.json 的类型定义
    │   └── term.ts           终端行的数据结构
    ├── core/
    │   ├── config.ts         fetch + 单例
    │   ├── term.ts           输出缓冲区（text / segs / banner / link）
    │   ├── prompt.ts         提示符
    │   ├── history.ts        命令历史
    │   ├── intro.ts          开场动画
    │   ├── vfs.ts            虚拟文件系统 + 路径解析 + 补全
    │   ├── snake.ts          背景贪吃蛇（AI / 玩家 / 绘制 / HUD）
    │   ├── matrix.ts         数字雨开关
    │   ├── env.ts            设备探测、sleep
    │   ├── asset.ts          BASE_URL 拼接
    │   └── commands/
    │       ├── index.ts      汇总注册
    │       ├── registry.ts   注册表、别名、解析、执行
    │       ├── complete.ts   Tab 补全
    │       ├── shell.ts      help / man / theme / echo ...
    │       ├── fs.ts         ls / cd / cat / grep / find ...
    │       ├── system.ts     neofetch / ps / df / ping ...
    │       ├── web.ts        links / contact / open / weather
    │       ├── git.ts        git log / status / branch / remote
    │       └── extra.ts      game / matrix / coffee / rm
    ├── composables/
    │   ├── useTheme.ts       主题切换与持久化
    │   ├── useWindow.ts      拖拽 / 8 向缩放 / 最小化 / 归位 / 离屏检测
    │   ├── useTerminalGrid.ts 测量 cols×rows
    │   ├── useThemedCursor.ts SVG 光标
    │   ├── useContextMenu.ts 菜单状态机
    │   └── windowKey.ts      provide/inject key
    ├── components/           App / Hero / ThemeBar / Terminal* / Snake / Dpad ...
    └── styles/
        ├── themes.css        8 套配色变量
        └── app.css           布局、终端、组件样式
```

## 开发

```bash
npm install
npm run dev        # http://localhost:5173
npm run build      # 类型检查 + 打包到 dist/
npm run preview    # 预览构建结果
npm run gen:git    # 手动导出提交记录（dev / build 前会自动跑）
```

> `config.json` 是通过 `fetch` 读取的，直接双击 `index.html`（`file://`）会被浏览器拦掉，页面会显示错误提示。

`dev` 和 `build` 之前会先跑 `scripts/gen-git.mjs`，把 `git log` 的结果写进 `public/git-log.json`（最近 40 条），所以终端里的 `git log` 永远是最新的真实提交，不用手抄 hash。没有 git 环境时脚本会跳过，前端退回 `config.json` 里的 `git` 快照。

## 配置

`public/config.json`，构建时原样复制到 `dist/`。**部署后改 `dist/config.json` 再刷新即可生效，不需要重新构建。**

| 字段 | 作用 |
|---|---|
| `profile` | 用户名、签名、头像、页面标题、窗口标题、提示符、仓库地址 |
| `social` | Hero 区社交图标（`github` / `bilibili` / `mail` / `rss`） |
| `banner` | ASCII 大字，一行一条 |
| `snake` | 贪吃蛇：开关、透明度、AI 速度、长度上限、玩家速度 |
| `links` | `links` 命令、开场动画、`open` 命令共用的链接表 |
| `themes` | 主题列表（id 必须与 `themes.css` 里的选择器一致） |
| `defaultTheme` | 首次访问使用的主题 |
| `storageKey` | localStorage 里存主题的 key |
| `features` | 功能开关，见下 |
| `statusBar` | 状态栏左侧字段 |
| `footer` | 页脚许可证信息 |
| `intro` | 开场动画：延迟与逐行内容 |
| `text` | UI 文案（命令反馈、欢迎语、彩蛋台词） |
| `aliases` | 命令别名，值可以带参数，如 `"ll": "ls -l"` |
| `commands` | 可选，覆盖 `help` 里显示的命令描述 |
| `about` / `contact` / `neofetch` | 对应命令的输出内容 |
| `git` | `git log` 的兜底数据（分支、远端、提交快照）；正常情况下读构建期自动导出的 `git-log.json` |

### 功能开关

```json
"features": {
  "cursorGlow": true,
  "themedCursor": true,
  "contextMenu": true,
  "windowDrag": true
}
```

| 字段 | 关闭后 |
|---|---|
| `cursorGlow` | 背景不再跟随鼠标发光 |
| `themedCursor` | 光标回到系统默认 |
| `contextMenu` | 右键恢复浏览器原生菜单 |
| `windowDrag` | 终端固定，Reset 按钮与菜单项一并隐藏 |

`true` 或省略即启用，`false` 关闭。

## 命令

`help` 按分组列出，`man <命令>` 查看用法，`which <命令>` 查看路径。

### shell

| 命令 | 说明 |
|---|---|
| `help` (`?` `h`) | 列出命令 |
| `man <cmd>` | 手册页 |
| `which <cmd>` | 命令位置 |
| `history` (`hist`) | 本次会话的历史 |
| `clear` (`cls`) | 清屏 |
| `echo <text>` | 回显 |
| `date` | 当前时间 |
| `whoami` | 用户名 |
| `signature` (`sig`) | 签名 |
| `banner` | 重打 ASCII 大字 |
| `welcome` | 重打欢迎信息 |
| `theme [name\|next\|list]` | 列出 / 切换主题 |
| `license` | MIT 协议 |

### files

| 命令 | 说明 |
|---|---|
| `ls [-l] [-a] [path]` (`ll` `la`) | 列目录 |
| `cd [path]` | 切目录，支持 `~` `..` 和绝对路径 |
| `pwd` | 当前路径 |
| `cat <file...>` | 打印文件 |
| `head [-n N] <file>` | 前 N 行 |
| `tree [-a] [path]` | 目录树 |
| `grep [-n] [-i] <pattern> <file...>` | 文件内搜索，命中高亮 |
| `find <name>` | 按文件名查找 |

### system

| 命令 | 说明 |
|---|---|
| `neofetch` (`info`) | 系统信息（主题、分辨率、运行时长、命令数） |
| `uname [-a]` | 系统标识 |
| `uptime` | 页面已运行时长 |
| `ps` | 进程列表 |
| `df [-h]` | 磁盘占用 |
| `free [-h]` | 内存占用 |
| `env` | 环境变量 |
| `ping <host>` | 模拟 ping，四包 + 统计 |

### web

| 命令 | 说明 |
|---|---|
| `links` | 链接列表（可点击） |
| `contact` | 联系方式 |
| `about` | 关于本页 |
| `open <name>` | 按名字打开链接 |
| `weather [city]` (`w`) | 实时天气，数据来自 wttr.in |

### extra

| 命令 | 说明 |
|---|---|
| `game` (`play` `snake`) | 进入贪吃蛇玩家模式 |
| `matrix` (`neo`) | 数字雨，约 5 秒 |
| `git <log\|status\|branch\|remote>` | 这个页面的提交历史 |

`help` 里不列出的：`sudo`、`exit`、`coffee`、`rm`。

## 快捷键

| 按键 | 作用 |
|---|---|
| `↑` / `↓` | 翻历史 |
| `Tab` | 补全命令名；`cd` / `ls` / `cat` 等命令补全路径 |
| `Ctrl+L` | 清屏 |
| `Ctrl+C` | 放弃当前输入 |
| `Ctrl+U` | 清空当前行 |
| `Shift+右键` | 放行浏览器原生菜单（调试用） |

## 虚拟文件系统

```
/
├── home/leipishu/          ← 登录后的家目录
│   ├── README.md
│   ├── about.txt
│   ├── contact.txt
│   ├── links.txt
│   ├── .signature
│   ├── .bashrc
│   ├── projects/
│   │   ├── terminal.md
│   │   ├── mc-server.md
│   │   └── mods.md
│   └── logs/access.log
├── etc/
│   ├── motd
│   ├── hostname
│   └── os-release
└── var/log/site.log
```

文件内容写在 `src/core/vfs.ts` 里，`about.txt` / `contact.txt` / `links.txt` 由 `config.json` 生成。加一个文件就是往对应目录的 `children` 里加一条：

```ts
'notes.md': file(['# notes', '', 'whatever'])
```

## 主题

配色都在 `src/styles/themes.css`，一套主题就是一段 CSS 变量：

```css
html[data-theme='yourtheme'] {
  --bg: #000; --panel: rgba(...); --panel-bar: rgba(...);
  --border: ...; --fg: ...; --cmd: ...;
  --accent: ...; --link: ...; --link-hi: ...;
  --muted: ...; --dim: ...;
  --glow: ...; --glow2: ...; --hover-bg: ...;
  --scan-opacity: 0.4;
  --shadow: 0 0 90px rgba(...);
}
```

再去 `config.json` 的 `themes` 加一条 `{ "id": "yourtheme", "name": "Your Theme", "swatch": "..." }`。下拉菜单、`theme` 命令、贪吃蛇、光标、选中文字都会自动跟上。

首屏主题在 `index.html` 的内联脚本里应用，用的是 `storageKey` 的默认值 `leipishu-theme`；改 `storageKey` 时记得同步改那一行。

## 加一条命令

在对应的分组文件里加一个对象，注册表会自动收录：

```ts
{
  name: 'hello',
  group: 'shell',
  desc: 'Say hello',
  usage: 'hello <name>',
  aliases: ['hi'],
  run: (args) => term.text(`hello, ${args[0] ?? 'world'}`),
}
```

输出用 `term`：

| 方法 | 用途 |
|---|---|
| `term.text(str, cls?)` | 一行纯文本 |
| `term.segs([{ text, cls }])` | 一行多段样式 |
| `term.field(label, value)` | 两列对齐（neofetch 那种） |
| `term.link({ name, desc, url })` | 可点击的链接行 |
| `term.banner(str)` | ASCII 大字 |
| `term.blank()` | 空行 |

`cls` 对应 CSS 里的 `.out` / `.ok` / `.warn` / `.err` / `.dim` / `.hi` / `.prompt-path` / `.brand` / `.sign`。

异步命令直接 `async`，输出会落在输入框上方。

## 交互

### 终端窗口

- 按住标题栏拖动，双击归位
- 四角与四边共 8 个缩放手柄，最小 280×180
- 拖出视口后底部出现提示，点 Reset 或双击标题栏回来
- 黄点或 Minimize 按钮折叠成标题栏，再点展开

### 右键菜单

| 位置 | 菜单项 |
|---|---|
| 任意 | Copy / Paste / Select All / Cycle Theme / Minimize / About / Close |
| 链接上 | 顶部显示 URL，追加 Open Link / Copy Link Address |
| 终端内 | 追加 Play Snake / Clear Screen |
| 游戏中 | 只显示 Exit Game |

`↑↓` 移动、`Enter` 执行、`Esc` 关闭。

### 光标与光晕

光标按元素类型切换形态（箭头 / 四角聚焦 / I-beam / 方块 + 环），颜色取自当前主题；切换主题立即重绘。鼠标光晕跟随指针，触屏自动关闭。

## 贪吃蛇

默认是 AI 模式，作为背景层，透明度 0.55。AI 每步先 BFS 找食物，再用洪水填充评估每个候选方向的可活动空间，空间不够就绕开自己。

点 Play 或输入 `game` 进入玩家模式：

| 按键 | 作用 |
|---|---|
| `WASD` / 方向键 | 移动 |
| `Space` | 暂停 / 继续 |
| `R` | 重开 |
| `Esc` | 退出 |

触屏：屏幕滑动转向，轻点暂停 / 重开，右下角虚拟方向键。最高分存在 `localStorage` 的 `leipishu-snake-highscore`。

## 部署

Vite 静态站点，`npm run build` 后把 `dist/` 丢给任意静态托管即可。

**Vercel**：仓库里的 `vercel.json` 已经写好 `framework: vite`、`buildCommand: npm run build`、`outputDirectory: dist`，导入仓库直接部署即可。**如果这个项目在 Vercel 上是迁移前就存在的**，Dashboard 里的 Framework Preset 还停在 `Other`（Build 为空、Output 为 `.`），会被 `vercel.json` 覆盖，不用手动改；想手动改也可以，把 Preset 选成 Vite 即可。

> Vercel 是浅克隆，`git log` 只有一条记录，`scripts/gen-git.mjs` 会自动把 `config.json` 里的历史快照接在后面，`git log` 依旧是完整的一串。

**GitHub Pages / Netlify / Nginx**：同上。部署在子路径时，在 `vite.config.ts` 里加 `base: '/repo-name/'`。

## 浏览器

Chrome / Edge / Firefox / Safari 16+。用到了 ES2022、CSS 变量、`backdrop-filter`、SVG data URI 光标、`ResizeObserver`。不支持 IE。

## License

MIT
