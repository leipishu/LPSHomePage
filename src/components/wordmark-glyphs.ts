/**
 * 首页字标「雷劈树」的手绘字形。
 *
 * 不是字体，也不是描摹：每一笔都是按笔画骨架摆出来的粗块，不依赖访客装了什么字体。
 * 骨架比例参照黑体实测（笔画中心线与粗细），再统一加重。
 *
 * 造型语言照抄首页那枚大标识：粗块一笔拉出很长的针尖，
 * 尖头带一个折，像被劈开时甩出去的刀锋。
 *
 * 坐标：单字 1000×1000，y 向下；三个字横排，间距 90。
 * 每个字的字身高度统一到 890 再横向居中，保证三个字顶底齐平。
 * 所有笔画按 nonzero 并集叠在一起，重叠处自然融合，不需要做布尔运算。
 */

type Pt = [number, number]

interface Cap {
  /** flat 平切 · point 收成尖 · flare 外张成喇叭口 */
  cap?: 'flat' | 'point' | 'flare'
  /** 尖头/喇叭口的伸出长度 */
  ext?: number
  /** 喇叭口上下（左右）额外张开的量 */
  spread?: number
}

/** 全局加重系数：整体笔画再粗一档 */
const WEIGHT = 1.16

const CHAR_W = 1000
const GAP = 90
const CELL = CHAR_W + GAP
/** 字身高度与上沿：三个字统一到这里 */
const INK_H = 890
const INK_TOP = 55

/** 横画：y 是中线，t 是全粗 */
function hBar(x1: number, x2: number, y: number, t: number, l: Cap = {}, r: Cap = {}): Pt[] {
  const h = (t * WEIGHT) / 2
  const le = l.ext ?? 0
  const re = r.ext ?? 0
  const ls = l.spread ?? 0
  const rs = r.spread ?? 0
  const pts: Pt[] = []

  if (l.cap === 'point') pts.push([x1, y - h])
  else if (l.cap === 'flare') pts.push([x1 - le, y - h - ls])
  else pts.push([x1, y - h])

  pts.push([x2, y - h])

  if (r.cap === 'point') pts.push([x2 + re, y], [x2, y + h])
  else if (r.cap === 'flare') pts.push([x2 + re, y - h - rs], [x2 + re, y + h + rs])
  else pts.push([x2, y + h])

  pts.push([x1, y + h])

  if (l.cap === 'point') pts.push([x1 - le, y])
  else if (l.cap === 'flare') pts.push([x1 - le, y + h + ls])

  return pts
}

/** 竖画：x 是中线，t 是全粗 */
function vBar(y1: number, y2: number, x: number, t: number, top: Cap = {}, bottom: Cap = {}): Pt[] {
  const h = (t * WEIGHT) / 2
  const te = top.ext ?? 0
  const be = bottom.ext ?? 0
  const ts = top.spread ?? 0
  const bs = bottom.spread ?? 0
  const pts: Pt[] = []

  if (top.cap === 'point') pts.push([x - h, y1])
  else if (top.cap === 'flare') pts.push([x - h - ts, y1 - te])
  else pts.push([x - h, y1])

  pts.push([x - h, y2])

  if (bottom.cap === 'point') pts.push([x, y2 + be], [x + h, y2])
  else if (bottom.cap === 'flare') pts.push([x - h - bs, y2 + be], [x + h + bs, y2 + be])
  else pts.push([x + h, y2])

  pts.push([x + h, y1])

  if (top.cap === 'point') pts.push([x, y1 - te])
  else if (top.cap === 'flare') pts.push([x + h + ts, y1 - te])

  return pts
}

/** 斜画：a→b，两端可以给不同粗度，末端给 0 就是尖 */
function diag(a: Pt, b: Pt, t1: number, t2: number): Pt[] {
  const dx = b[0] - a[0]
  const dy = b[1] - a[1]
  const len = Math.hypot(dx, dy) || 1
  const nx = -dy / len
  const ny = dx / len
  const h1 = (t1 * WEIGHT) / 2
  const h2 = (t2 * WEIGHT) / 2
  return [
    [a[0] + nx * h1, a[1] + ny * h1],
    [b[0] + nx * h2, b[1] + ny * h2],
    [b[0] - nx * h2, b[1] - ny * h2],
    [a[0] - nx * h1, a[1] - ny * h1],
  ]
}

/** 带弧度的撇/捺：二次贝塞尔中心线，沿路收细到尖 */
function sweep(a: Pt, c: Pt, b: Pt, t1: number, t2: number, steps = 16): Pt[] {
  const left: Pt[] = []
  const right: Pt[] = []
  for (let i = 0; i <= steps; i++) {
    const t = i / steps
    const u = 1 - t
    const px = u * u * a[0] + 2 * u * t * c[0] + t * t * b[0]
    const py = u * u * a[1] + 2 * u * t * c[1] + t * t * b[1]
    const dx = 2 * u * (c[0] - a[0]) + 2 * t * (b[0] - c[0])
    const dy = 2 * u * (c[1] - a[1]) + 2 * t * (b[1] - c[1])
    const len = Math.hypot(dx, dy) || 1
    const nx = -dy / len
    const ny = dx / len
    const h = (t1 + (t2 - t1) * t) * WEIGHT / 2
    left.push([px + nx * h, py + ny * h])
    right.push([px - nx * h, py - ny * h])
  }
  return [...left, ...right.reverse()]
}

/**
 * 刀锋：从笔画端面（a-b 两点确定的整条端边）长出去，一路收成针尖。
 * 起点宽度正好等于笔画粗细，所以接缝是齐的，不会出现断口。
 * ang 出射角（度，y 向下），len 长度，bend 让尖头在中段折一下。
 */
function blade(a: Pt, b: Pt, ang: number, len: number, bend = 0): Pt[] {
  const mid: Pt = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]
  const h = Math.hypot(b[0] - a[0], b[1] - a[1]) / 2
  const rad = (ang * Math.PI) / 180
  const ux = Math.cos(rad)
  const uy = Math.sin(rad)
  const nx = -uy
  const ny = ux
  // 判断 a 在法向的哪一侧，两条边各自往自己那侧收，避免边缘交叉
  const side = (a[0] - mid[0]) * nx + (a[1] - mid[1]) * ny >= 0 ? 1 : -1
  const c: Pt = [
    mid[0] + ux * len * 0.55 + nx * bend * len * 0.32 * side,
    mid[1] + uy * len * 0.55 + ny * bend * len * 0.32 * side,
  ]
  const tip: Pt = [mid[0] + ux * len, mid[1] + uy * len]
  const w = h * 0.44 * side
  return [a, [c[0] + nx * w, c[1] + ny * w], tip, [c[0] - nx * w, c[1] - ny * w], b]
}

interface Glyph {
  /** 构成字面的笔画 */
  strokes: Pt[][]
  /** 甩出去的刀锋，不参与字身高度归一 */
  bolts: Pt[][]
}

/* ── 雷 ───────────────────────────────────────────────────── */

function lei(): Glyph {
  return {
    strokes: [
      // 雨：一横偏窄，下面的冖更宽
      hBar(141, 862, 100, 76, { cap: 'flare', ext: 24, spread: 12 }, { cap: 'flat' }),
      hBar(60, 938, 228, 78, { cap: 'flare', ext: 26, spread: 13 }, { cap: 'point', ext: 40 }),
      vBar(199, 374, 102, 90, {}, { cap: 'point', ext: 28 }),
      vBar(199, 374, 898, 86, {}, { cap: 'point', ext: 28 }),
      vBar(140, 507, 500, 84, {}, { cap: 'point', ext: 34 }),
      // 内四点（短横）
      hBar(203, 394, 335, 66, { cap: 'flare', ext: 16, spread: 8 }, { cap: 'point', ext: 30 }),
      hBar(199, 394, 448, 66, { cap: 'flare', ext: 16, spread: 8 }, { cap: 'point', ext: 26 }),
      hBar(602, 792, 335, 66, { cap: 'flare', ext: 16, spread: 8 }, { cap: 'point', ext: 30 }),
      hBar(605, 796, 448, 66, { cap: 'flare', ext: 16, spread: 8 }, { cap: 'point', ext: 26 }),
      // 田
      hBar(157, 838, 558, 80, { cap: 'flare', ext: 24, spread: 12 }, { cap: 'point', ext: 36 }),
      hBar(237, 758, 712, 62),
      hBar(160, 832, 868, 80),
      vBar(527, 950, 198, 84, {}, { cap: 'point', ext: 26 }),
      vBar(527, 950, 796, 84, {}, { cap: 'point', ext: 26 }),
      vBar(527, 897, 500, 70, {}, { cap: 'point', ext: 26 }),
    ],
    bolts: [
      // 一横右端拉出长锋
      blade([862, 55.9], [862, 144.1], -26, 285, 0.1),
      // 田左下角劈出去
      blade([160, 821.6], [160, 914.4], 152, 240, -0.12),
    ],
  }
}

/* ── 劈 ───────────────────────────────────────────────────── */

function pi(): Glyph {
  return {
    strokes: [
      // 辟·尸：一横、长竖、中横，撇从横右端扫向左下
      hBar(110, 456, 124, 72, { cap: 'flare', ext: 22, spread: 11 }, { cap: 'flat' }),
      vBar(124, 459, 150, 84, {}, { cap: 'point', ext: 26 }),
      hBar(112, 454, 276, 70, { cap: 'point', ext: 20 }, { cap: 'point', ext: 26 }),
      sweep([440, 170], [300, 330], [36, 500], 76, 8),
      // 辟·口
      hBar(177, 463, 392, 72, { cap: 'flare', ext: 18, spread: 9 }, { cap: 'flare', ext: 18, spread: 9 }),
      hBar(177, 463, 548, 72, { cap: 'flare', ext: 18, spread: 9 }, { cap: 'point', ext: 20 }),
      vBar(392, 548, 210, 70),
      vBar(392, 548, 427, 72),
      // 辟·辛
      vBar(38, 100, 705, 80, {}, { cap: 'point', ext: 20 }),
      hBar(520, 909, 144, 76, { cap: 'flare', ext: 22, spread: 11 }, { cap: 'flat' }),
      diag([606, 184], [606, 291], 74, 40),
      diag([808, 184], [808, 291], 80, 42),
      hBar(496, 937, 335, 76, { cap: 'flare', ext: 22, spread: 11 }, { cap: 'point', ext: 44 }),
      hBar(523, 909, 480, 74, {}, { cap: 'point', ext: 40 }),
      vBar(114, 628, 712, 80, {}, { cap: 'point', ext: 34 }),
      // 刀
      hBar(90, 887.4, 673, 80, { cap: 'flare', ext: 24, spread: 12 }, { cap: 'flat' }),
      vBar(626.6, 905, 834, 92),
      blade([780.6, 905], [887.4, 905], 166, 180, -0.26),
      sweep([480, 720], [300, 840], [58, 962], 84, 10),
    ],
    bolts: [
      // 辛一横右端拉锋
      blade([909, 99.9], [909, 188.1], -24, 260, 0.1),
      // 刀一横右端拉锋
      blade([887.4, 626.6], [887.4, 719.4], -13, 245, 0.1),
    ],
  }
}

/* ── 树 ───────────────────────────────────────────────────── */

function shu(): Glyph {
  return {
    strokes: [
      // 木：竖贯穿上下
      hBar(59, 331, 288, 78, { cap: 'flare', ext: 22, spread: 11 }, { cap: 'flat' }),
      vBar(58, 948, 206, 84, {}, { cap: 'point', ext: 30 }),
      sweep([206, 330], [150, 520], [85, 715], 80, 10),
      sweep([206, 330], [300, 470], [390, 600], 80, 10),
      // 又
      hBar(344, 597, 214, 86, { cap: 'flare', ext: 22, spread: 11 }, { cap: 'point', ext: 26 }),
      sweep([580, 230], [470, 480], [350, 740], 86, 10),
      sweep([560, 250], [620, 470], [660, 730], 86, 10),
      // 寸：竖比横高出一大截，钩在底
      hBar(621, 944, 292, 78, { cap: 'flare', ext: 24, spread: 12 }, { cap: 'flat' }),
      vBar(58, 934, 823, 84, {}, { cap: 'point', ext: 30 }),
      sweep([823, 900], [770, 935], [712, 930], 80, 24),
      diag([726, 552], [753, 636], 70, 36),
    ],
    bolts: [
      // 木横右端拉锋
      blade([331, 242.8], [331, 333.2], -28, 260, 0.1),
      // 寸横右端拉锋
      blade([944, 246.8], [944, 337.2], -17, 230, 0.1),
    ],
  }
}

const GLYPHS = [lei, pi, shu]

function bounds(polys: Pt[][]): { x1: number; y1: number; x2: number; y2: number } {
  let x1 = Infinity
  let y1 = Infinity
  let x2 = -Infinity
  let y2 = -Infinity
  for (const poly of polys) {
    for (const [x, y] of poly) {
      if (x < x1) x1 = x
      if (y < y1) y1 = y
      if (x > x2) x2 = x
      if (y > y2) y2 = y
    }
  }
  return { x1, y1, x2, y2 }
}

/** 统一绕向：按顺时针（y 向下时面积为正）输出，保证 nonzero 下重叠即并集 */
function toPath(poly: Pt[], dx = 0, dy = 0): string {
  let area = 0
  for (let i = 0; i < poly.length; i++) {
    const [x1, y1] = poly[i]
    const [x2, y2] = poly[(i + 1) % poly.length]
    area += x1 * y2 - x2 * y1
  }
  const pts = area < 0 ? [...poly].reverse() : poly
  const round = (n: number) => Math.round(n * 10) / 10
  return (
    pts.map(([x, y], i) => `${i ? 'L' : 'M'}${round(x + dx)} ${round(y + dy)}`).join(' ') + ' Z'
  )
}

export const WORDMARK_VIEWBOX = `0 0 ${GLYPHS.length * CHAR_W + (GLYPHS.length - 1) * GAP} 1000`

export const WORDMARK_PATHS: string[] = (() => {
  const glyphs = GLYPHS.map((make) => make())
  const boxes = glyphs.map((g) => bounds(g.strokes))
  // 三个字共用一个缩放比例，只对齐基线与字宽中心，避免各自缩放造成大小不一
  const maxH = Math.max(...boxes.map((b) => b.y2 - b.y1))
  const scale = INK_H / maxH
  const baseline = INK_TOP + INK_H

  return glyphs.flatMap((glyph, i) => {
    const b = boxes[i]
    const tx = i * CELL + (CHAR_W - (b.x2 - b.x1) * scale) / 2 - b.x1 * scale
    const ty = baseline - b.y2 * scale
    const place = (poly: Pt[]): Pt[] => poly.map(([x, y]) => [x * scale + tx, y * scale + ty])
    return [...glyph.strokes, ...glyph.bolts].map((poly) => toPath(place(poly)))
  })
})()
