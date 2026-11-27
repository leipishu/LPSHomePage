/**
 * 把「雷劈树」三个字渲染成位图再矢量化，得到不依赖字体的字形路径。
 * 输出 src/components/wordmark-paths.ts。
 *
 * 换字体或改字时手动跑：
 *   npm i -D potrace jimp
 *   node scripts/trace-wordmark.mjs
 */
import { writeFile } from 'node:fs/promises'
import Jimp from 'jimp'
import potrace from 'potrace'

const SRC = 'assets-src/word.png'
const OUT = 'src/components/wordmark-paths.ts'

const raw = await Jimp.read(SRC)

// 裁到墨迹外接框
let minX = raw.bitmap.width
let minY = raw.bitmap.height
let maxX = 0
let maxY = 0
raw.scan(0, 0, raw.bitmap.width, raw.bitmap.height, function (x, y, idx) {
  const v = this.bitmap.data[idx]
  if (v > 128) return
  if (x < minX) minX = x
  if (y < minY) minY = y
  if (x > maxX) maxX = x
  if (y > maxY) maxY = y
})

const pad = 4
const img = raw
  .clone()
  .crop(Math.max(0, minX - pad), Math.max(0, minY - pad), maxX - minX + pad * 2, maxY - minY + pad * 2)

const W = img.bitmap.width
const H = img.bitmap.height
console.log(`字形 ${W}x${H}`)

const buffer = await new Promise((resolve, reject) => {
  img.getBuffer(Jimp.MIME_PNG, (err, buf) => (err ? reject(err) : resolve(buf)))
})

const svg = await new Promise((resolve, reject) => {
  potrace.trace(
    buffer,
    {
      threshold: 128,
      turdSize: 2,
      alphaMax: 1.0,
      optCurve: true,
      optTolerance: 0.5,
      color: '#000000',
      background: 'transparent',
    },
    (err, out) => (err ? reject(err) : resolve(out)),
  )
})

const d = [...svg.matchAll(/<path[^>]*\sd="([^"]+)"[^>]*\/?>/g)]
  .map((m) => m[1])
  .join(' ')
  .replace(/-?\d+\.\d{2,}/g, (m) => String(Math.round(Number(m) * 10) / 10))
  .replace(/\s+/g, ' ')
  .trim()

const ts = `// 由 scripts/trace-wordmark.mjs 生成，请勿手改。
export const WORDMARK_VIEWBOX = '0 0 ${W} ${H}'

export const WORDMARK_PATH = '${d}'
`

await writeFile(OUT, ts, 'utf8')
console.log(`写入 ${OUT}（${(ts.length / 1024).toFixed(1)} KB）`)
