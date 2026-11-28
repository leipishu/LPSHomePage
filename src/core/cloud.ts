/**
 * 词云布局。
 *
 * 思路和 d3-cloud 一致：按大小从大到小逐个摆，每个词沿阿基米德螺旋向外找位置，
 * 逐个候选点做碰撞检测，第一个放得下的位置就落子。区别是用矩形包围盒代替
 * 像素蒙版——标签只有十来个，矩形碰撞已经够用，也不用拉 canvas 光栅化。
 *
 * 结果完全确定：同样的输入永远得到同样的排布。
 */

export interface CloudInput {
  key: string
  /** 横排时的宽高 */
  width: number
  height: number
  /** 权重，越大越先摆 */
  weight: number
}

export type CloudPlaced<T extends CloudInput = CloudInput> = T & {
  x: number
  y: number
  /** 竖排 */
  vertical: boolean
}

interface Box {
  x: number
  y: number
  w: number
  h: number
}

function overlaps(a: Box, b: Box, pad: number): boolean {
  return (
    a.x < b.x + b.w + pad &&
    a.x + a.w + pad > b.x &&
    a.y < b.y + b.h + pad &&
    a.y + a.h + pad > b.y
  )
}

/**
 * @param width  容器宽
 * @param height 容器高
 * @param pad    词间距
 */
export function layoutCloud<T extends CloudInput>(
  items: T[],
  width: number,
  height: number,
  pad = 6,
  /** 竖排比例：每隔几个词强制竖一个，0 表示全横排 */
  verticalEvery = 3,
): CloudPlaced<T>[] {
  const placed: CloudPlaced<T>[] = []
  const boxes: Box[] = []
  if (!items.length || width <= 0 || height <= 0) return placed

  // 大的先摆，小的去填空隙
  const queue = [...items].sort((a, b) => b.weight - a.weight || a.key.localeCompare(b.key))

  const cx = width / 2
  const cy = height / 2
  // 螺旋按容器宽高比拉伸，但要设上限：不设的话在宽容器里会摊成一条横带
  const stretch = Math.min(Math.max(width / height, 1), 1.55)
  const step = 0.34

  queue.forEach((item, index) => {
    let best: CloudPlaced<T> | null = null

    // 最大的那个横排定调，其余按比例掺竖排，中文竖着读才不别扭
    const preferVertical =
      verticalEvery > 0 && index > 0 && index % verticalEvery === 1
    const order = preferVertical ? [true, false] : [false, true]

    for (const vertical of order) {
      if (best) break
      const w = vertical ? item.height : item.width
      const h = vertical ? item.width : item.height

      // 放得下才值得搜
      if (w > width || h > height) continue

      for (let t = 0; t < 2600; t += step) {
        const radius = t * 7
        const angle = t
        const x = cx + Math.cos(angle) * radius * stretch - w / 2
        const y = cy + Math.sin(angle) * radius * (2 - stretch) - h / 2

        if (x < 0 || y < 0 || x + w > width || y + h > height) continue

        const box: Box = { x, y, w, h }
        if (boxes.some((other) => overlaps(box, other, pad))) continue

        best = { ...item, x, y, vertical }
        break
      }
    }

    if (!best) {
      // 实在放不下就贴着右下角塞，至少不会消失
      best = {
        ...item,
        x: Math.max(0, width - item.width),
        y: Math.max(0, height - item.height),
        vertical: false,
      }
    }

    placed.push(best)
    boxes.push({
      x: best.x,
      y: best.y,
      w: best.vertical ? best.height : best.width,
      h: best.vertical ? best.width : best.height,
    })
  })

  return placed
}
