---
title: 把相册图片从图床搬回站内
date: 2026-11-29
tags: [前端, 复盘]
cover: /covers/gallery-image-loading.jpg
summary: 相册一百多张图挂在 GitHub 图床上，点开看图器时缩略图还在转圈。查下去发现瓶颈不是带宽而是请求次数，前后改了两版才对。
---

相册里躺着 136 张 Minecraft 截图，全放在 GitHub 仓库，前面套了自己的域名和 Cloudflare。这个组合有什么毛病我一直知道，只是没打算动，直到某天点开一张图：大图都渲染完了，网格里那张缩略图还在转圈。

盯了一会儿才反应过来，这两件事根本不是一个路径。看图器读的是 Cache Storage 里的 blob，命中就是零请求；网格里的「缩略图」是 `<img src>` 直连图床，每次老老实实下一张三兆多的原图。前者当然快，后者当然慢。我一直以为它们共用浏览器缓存。

## 一、如果图床在国内，这事根本不用做

七牛、又拍、阿里云 OSS 这类服务都能在 URL 后面挂参数，`?imageView2/1/w/720` 一句话就让 CDN 生成缩略图，源站只存一份原图，想要几个尺寸就有几个尺寸。在国内这是默认配置，在这里成了奢侈品。

GitHub 没有这个能力。raw 文件是死的，Cloudflare 也不会凭空帮你缩放——Image Resizing 要付费套餐，或者自己写 Worker 调 Images API。想在展示端用小图，只剩两条路：构建期自己做，或者每次下原图。

动手前先量了一遍，数字比预想的难看：

```bash
curl -s -o /dev/null \
  -w "size=%{size_download} total=%{time_total}s\n" \
  https://img.leipishu.com/2024-06-28_20.30.27.png

# size=3728947 total=15.98s
```

单张 3.6MB，单连接 230KB/s，一张十六秒。更要命的是延迟：从国内访问 Vercel，一次请求光等首字节就要 1.1 到 1.6 秒，跟文件大小几乎无关。这条后来咬了我一口。

顺手还发现那层 Cloudflare 其实没在干活：

```
CF-Cache-Status: BYPASS
Vary: Authorization, Accept-Encoding
```

GitHub 回了 `Vary: Authorization`，Cloudflare 见到这个头一律不缓存。所谓「CF 加速」实际只做了 DNS 和 TLS，每个请求照样回源到 GitHub 的 Fastly。

## 二、第一次改，方向就错了

第一版的做法现在看很标准：生成两档图，720px 给网格，1440px 给看图器。看图器点开先把缩略图铺上去、虚化一下垫底，预览图到了再淡入。听起来很稳，我当时还挺得意，觉得做到了「点开即有画面」。

上线之后自己用了一遍，感受是：没变快，而且打开先糊一下，等一两秒才清晰。

问题出在我把带宽当成了瓶颈。缩略图确实从 3.6MB 降到二十几 KB，但省下的是可变的那部分；网速正常时，一两兆的图一秒内就下完了，真正固定的开销始终是那一次多的首字节等待。多出来那一档 90KB 的图，代价不是 90KB，是又一轮往返。等于每打开一张图，都强制多等一次。

在延迟主导的场景里，多加一档「更清晰的中间图」，是负优化。

## 三、改成微信那套

第二版把中间档整个删掉，只留缩略图，另外给一个按需加载的入口。

看图器默认显示的就是网格里那张图。它已经在浏览器缓存里，打开即最终画面，零请求、零等待。想看真原图，点右侧的「加载原图」，这时才发请求，边下边在按钮里铺进度条，到货后原地替换。

取回来的原图进 Cache Storage，上限 80MB，超了按最久没用的删；「下载原图」复用同一份缓存，不会为同一张图下两次。没点过「加载原图」的照片，一个字节都不会多下。

核心就一段：

```ts
const res = await fetch(src, { mode: 'cors' })
const total = Number(res.headers.get('content-length')) || 0
const reader = res.body!.getReader()
const chunks: BlobPart[] = []
let received = 0

for (;;) {
  const { done, value } = await reader.read()
  if (done) break
  chunks.push(value)
  received += value.length
  onProgress(Math.min(1, received / total))
}

const blob = new Blob(chunks, { type: res.headers.get('content-type') ?? 'image/*' })
```

用 `ReadableStream` 而不是 `await res.blob()`，只为了那个百分比。三兆的图在慢网下要十几秒，没有任何反馈的按钮跟坏掉没区别。

## 四、清晰度怎么保证

720 这个数不是随手定的。网格三列，每格约 366 CSS px，两倍屏就是 732 设备像素，720 刚好覆盖，再大纯属浪费。看图器里图会撑到约 740 CSS px，720 的图被放大约 3%，肉眼看不出来。手机上是两列，单格不到 190 CSS px，看图器里也只铺到 370 px 上下，720 的图全程是缩小显示，跟原图看不出差别。所以默认画面是「够用」的，按钮是留给「想看清」的人的。

替换时不跳，靠的是画框：用 `aspect-ratio` 按原图比例算死，缩略图和原图塞进同一个框、`object-fit: contain`，换图时尺寸不变。尺寸信息则读清单里的原图宽高，不读 `naturalWidth`——后者读到的是缩放后的尺寸，信息栏会显示成 `720 × 371`，等于骗人。

压缩参数是 `--width 720 --quality 74`，实测平均 23KB，最大的一张 65KB，两个相册 142 张一共 3.2MB。相册页首屏只加载可视区那九张，两百来 KB。

## 五、踩过的坑

缓存头写了等于没写。`vercel.json` 里加了顶层 `headers`，规则是 `/img/*` 三十天。上线后 curl 一看，线上仍是 `cache-control: public, max-age=0, must-revalidate`——它和 legacy `routes` 同时存在时没按预期生效，图片每次访问都要重新验证，等于每次白等一轮。后来改成在 `routes` 里内联 `headers` 加 `continue: true`，这才是官方示例的写法。

中文文件名把下载卡住了。Python 的 `urllib` 拼请求行时按 ascii 编码，`01-街灯刚亮.jpg` 直接抛异常，六张图静默失败，脚本最后只报「失败 6 张」。得先 `quote` 一遍路径。

`img.leipishu.top` 是坏的。那个域名 301 跳到站点根，再 404。相册里六张图一直加载不出来，挂了多久没人知道——因为相册是我自己都不常翻的页面。文件其实都在 `img.leipishu.com` 上，改回来就好。

缩略图不会被放大。`max-width: 100%` 只缩不放，720 的图放进 1000px 的框里还是 720，清晰图到位时尺寸跳一下。这个问题靠肉眼看不出来，最后是把两张截图转成灰度、逐列算均值、比对图片边界才确认的。

顺带一个跟正文无关的：headless Chrome 的调试端口，从 node 里 `spawn` 起来的一直连不上，得用后台任务单独起一个进程才行。验证手段的坑也是坑。

## 六、还没解决的

站点本身的 TTFB 是 1.5 秒，这个是托管方到国内的距离问题，代码层面没辙。想再快，只能让 `www` 也过 Cloudflare 代理，或者换托管，那是另一个话题了。

图床仍然是 `BYPASS`，不过展示链路已经不碰它，现在只有「加载原图」和下载会用到，慢一点也就慢一点。

以后加新图记得跑 `pnpm gen:thumbs`。漏跑不会崩，清单里查不到会退回原图，开发时控制台会提示哪张缺了——功能永远可用，只是那一张回到十六秒。

回头看，收益不在带宽，在次数：打开一张图从「等两次」变成「等零次」。带宽那部分，其实早就够用了。
