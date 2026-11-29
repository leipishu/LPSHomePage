/**
 * 把 assets-src/logo-source.jpg 矢量化成两层 SVG 路径：
 *   1. 暖色层（黄→橙），在下面
 *   2. 墨色层，实心整体
 *
 * 笔锋里的白色高光与白底同色，靠颜色分不开。这里用几何判断：
 * 从画面边缘做一次洪水填充，凡是被墨色包住、填充到不了的区域都算进墨色，
 * 于是墨色层是一个没有孔的实心剪影，而不是一堆被白线切开的碎片。
 *
 * 输出到 src/components/logo-paths.ts。墨色层的子路径在运行时拆，用于组装动画。
 *
 * 只在换 logo 时手动跑：
 *   pnpm add -D potrace jimp
 *   node scripts/trace-logo.mjs
 */
import { mkdir, writeFile } from 'node:fs/promises'
import { dirname } from 'node:path'
import Jimp from 'jimp'
import potrace from 'potrace'

const SRC = 'assets-src/logo-source.jpg'
const OUT = 'src/components/logo-paths.ts'
const TARGET_W = 720

const raw = await Jimp.read(SRC)
const RW = raw.bitmap.width
const RH = raw.bitmap.height

const at = (x, y) => Jimp.intToRGBA(raw.getPixelColor(x, y))
const isInk = (p) => Math.max(p.r, p.g, p.b) < 72
const isWarm = (p) => p.r > 140 && p.r - p.b > 55 && p.g > 70 && p.g < 235

// 裁到主体，右侧的手写签名不参与（只取左边 73%）
const LIMIT = Math.round(RW * 0.73)
let minX = RW
let minY = RH
let maxX = 0
let maxY = 0
for (let y = 0; y < RH; y += 2) {
  for (let x = 0; x < LIMIT; x += 2) {
    const p = at(x, y)
    if (isInk(p) || isWarm(p)) {
      if (x < minX) minX = x
      if (y < minY) minY = y
      if (x > maxX) maxX = x
      if (y > maxY) maxY = y
    }
  }
}

const pad = 8
const cropX = Math.max(0, minX - pad)
const cropY = Math.max(0, minY - pad)
const cropW = Math.min(RW - cropX, maxX - minX + pad * 2)
const cropH = Math.min(RH - cropY, maxY - minY + pad * 2)

const img = raw.clone().crop(cropX, cropY, cropW, cropH).resize(TARGET_W, Jimp.AUTO)
const W = img.bitmap.width
const H = img.bitmap.height
console.log(`裁剪 原点(${cropX}, ${cropY}) 尺寸 ${cropW}x${cropH} → ${W}x${H}`)

// 逐像素分类
const ink = new Uint8Array(W * H)
const warm = new Uint8Array(W * H)
for (let y = 0; y < H; y += 1) {
  for (let x = 0; x < W; x += 1) {
    const p = Jimp.intToRGBA(img.getPixelColor(x, y))
    const i = y * W + x
    if (isInk(p)) ink[i] = 1
    else if (isWarm(p)) warm[i] = 1
  }
}

// 从四边洪水填充「外部」，到不了的空白才是被墨色包住的部分
const outside = new Uint8Array(W * H)
const stack = []
const push = (x, y) => {
  const i = y * W + x
  if (outside[i] || ink[i]) return
  outside[i] = 1
  stack.push(i)
}
for (let x = 0; x < W; x += 1) {
  push(x, 0)
  push(x, H - 1)
}
for (let y = 0; y < H; y += 1) {
  push(0, y)
  push(W - 1, y)
}
while (stack.length) {
  const i = stack.pop()
  const x = i % W
  const y = (i - x) / W
  if (x > 0) push(x - 1, y)
  if (x < W - 1) push(x + 1, y)
  if (y > 0) push(x, y - 1)
  if (y < H - 1) push(x, y + 1)
}

// 墨色层只覆盖「墨色本身 + 笔锋里的白色高光」。
// 被包住的暖色区域要排除掉，让下面那层黄透出来——原图里这些地方本来就是黄的。
const hole = new Uint8Array(W * H)

// 实心剪影 = 没被外部填充到、且不是暖色的像素
const solid = new Uint8Array(W * H)
let solidCount = 0
let holeCount = 0
for (let i = 0; i < W * H; i += 1) {
  if (hole[i]) holeCount += 1
  if (!outside[i] && !warm[i]) {
    solid[i] = 1
    solidCount += 1
  }
}
console.log(`实心剪影像素 ${solidCount}`)

function maskFrom(grid, turd) {
  // 必须用纯白底：potrace 把中灰也判成前景，会整块吞掉
  const out = new Jimp(W, H, 0xffffffff)
  for (let y = 0; y < H; y += 1) {
    for (let x = 0; x < W; x += 1) {
      if (grid[y * W + x]) out.setPixelColor(0x000000ff, x, y)
    }
  }
  return { image: out, turd }
}

function trace({ image, turd }) {
  return new Promise((resolve, reject) => {
    image.getBuffer(Jimp.MIME_PNG, (err, buffer) => {
      if (err) return reject(err)
      potrace.trace(
        buffer,
        {
          threshold: 128,
          turdSize: turd,
          alphaMax: 1.2,
          optCurve: true,
          optTolerance: 0.6,
          color: '#000000',
          background: 'transparent',
        },
        (error, svg) => (error ? reject(error) : resolve(svg)),
      )
    })
  })
}

const pathsOf = (svg) => [...svg.matchAll(/<path[^>]*\sd="([^"]+)"[^>]*\/?>/g)].map((m) => m[1])
const tidy = (d) =>
  d
    .replace(/-?\d+\.\d{2,}/g, (m) => String(Math.round(Number(m) * 10) / 10))
    .replace(/\s+/g, ' ')
    .trim()
const splitSub = (d) => tidy(d).split(/(?=M\s)/).filter(Boolean)

const [warmSvg, solidSvg] = await Promise.all([trace(maskFrom(warm, 5)), trace(maskFrom(solid, 5))])

// 点阵：按固定步长采样，格子中心落在形状里的才要
const PITCH = 24
const DOT = 10
const dots = []
for (let y = PITCH / 2; y < H; y += PITCH) {
  for (let x = PITCH / 2; x < W; x += PITCH) {
    const xi = Math.round(x)
    const yi = Math.round(y)
    if (solid[yi * W + xi]) dots.push([xi - DOT / 2, yi - DOT / 2])
  }
}
console.log(`点阵 ${dots.length} 个`)

const warmD = pathsOf(warmSvg).map(tidy).join(' ')
const inkD = pathsOf(solidSvg).map(tidy).join(' ')

console.log(`暖色 ${warmD.length} / 墨色 ${inkD.length} 字符`)
console.log(`墨色子路径 ${splitSub(inkD).length} 条（运行时再拆，不重复存储）`)

const svg = `// 由 scripts/trace-logo.mjs 生成，请勿手改。
export const LOGO_VIEWBOX = '0 0 ${W} ${H}'

/** 暖色层（黄到橙） */
export const LOGO_WARM = '${warmD}'

/** 墨色层 */
export const LOGO_INK = '${inkD}'

/** 点阵：每个点是一个 DOT×DOT 的方块左上角，用于逐点生成的动效 */
export const LOGO_DOT = ${DOT}

export const LOGO_PITCH = ${PITCH}

export const LOGO_DOTS: number[] = [${dots.map(([x, y]) => `${x},${y}`).join(',')}]
`

await mkdir(dirname(OUT), { recursive: true })
await writeFile(OUT, svg, 'utf8')
console.log(`写入 ${OUT}（${(svg.length / 1024).toFixed(1)} KB）`)
