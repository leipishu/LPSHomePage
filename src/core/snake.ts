import { reactive } from 'vue'
import { cfg } from './config'
import { isTouchDevice } from './env'

export type SnakeMode = 'ai' | 'player' | 'paused' | 'gameover'

type Dir = [number, number]

interface Point {
  x: number
  y: number
}

export const snakeState = reactive({
  mode: 'ai' as SnakeMode,
  score: 0,
  high: 0,
})

let canvas: HTMLCanvasElement | null = null
let ctx: CanvasRenderingContext2D | null = null

let W = 0
let H = 0
let DPR = 1
let CELL = 30
let COLS = 0
let ROWS = 0

let body: Point[] = []
let dir: Dir = [1, 0]
let pending: Dir[] = []
let food: Point = { x: 0, y: 0 }

let canvasOpacity = 0.55
let maxLength = 60
let aiTick = 130
let playerTick = 95
let tick = 130

let accum = 0
let lastT = 0
let running = false
let rafId = 0

const colors = {
  body: '#7ee787',
  food: '#58a6ff',
  text: '#c9d1d9',
  dim: '#6e7681',
}

const DIRS: Dir[] = [
  [1, 0],
  [-1, 0],
  [0, 1],
  [0, -1],
]

const HIGH_SCORE_KEY = 'leipishu-snake-highscore'
const SWIPE_MIN = 24
const TAP_MAX_DIST = 12
const TAP_MAX_MS = 400

let touchStartX = 0
let touchStartY = 0
let touchStartTime = 0
let touchActive = false

const key = (x: number, y: number) => `${x},${y}`
const randInt = (n: number) => Math.floor(Math.random() * n)
const isPlayerMode = () => snakeState.mode !== 'ai'

/* ─────────── 最高分 ─────────── */

function loadHighScore(): number {
  try {
    return Number.parseInt(localStorage.getItem(HIGH_SCORE_KEY) ?? '0', 10) || 0
  } catch {
    return 0
  }
}

function saveHighScore(): void {
  try {
    localStorage.setItem(HIGH_SCORE_KEY, String(snakeState.high))
  } catch {
    /* 隐私模式下写不了，忽略 */
  }
}

/* ─────────── 寻路 ─────────── */

function bfs(sx: number, sy: number, gx: number, gy: number, blocked: Set<string>): Point[] | null {
  const cameFrom = new Map<string, string | null>()
  cameFrom.set(key(sx, sy), null)
  const queue: Point[] = [{ x: sx, y: sy }]

  while (queue.length) {
    const current = queue.shift()!
    if (current.x === gx && current.y === gy) {
      const path: Point[] = []
      let cursor: string | null = key(current.x, current.y)
      while (cursor !== null) {
        const [px, py] = cursor.split(',')
        path.unshift({ x: Number(px), y: Number(py) })
        cursor = cameFrom.get(cursor) ?? null
      }
      return path
    }

    for (const [dx, dy] of DIRS) {
      const nx = current.x + dx
      const ny = current.y + dy
      if (nx < 0 || ny < 0 || nx >= COLS || ny >= ROWS) continue
      const k = key(nx, ny)
      if (cameFrom.has(k) || blocked.has(k)) continue
      cameFrom.set(k, key(current.x, current.y))
      queue.push({ x: nx, y: ny })
    }
  }
  return null
}

function floodCount(sx: number, sy: number, blocked: Set<string>): number {
  const stack: Point[] = [{ x: sx, y: sy }]
  const seen = new Set<string>([key(sx, sy)])
  let count = 0

  while (stack.length) {
    const cell = stack.pop()!
    count++
    for (const [dx, dy] of DIRS) {
      const nx = cell.x + dx
      const ny = cell.y + dy
      if (nx < 0 || ny < 0 || nx >= COLS || ny >= ROWS) continue
      const k = key(nx, ny)
      if (seen.has(k) || blocked.has(k)) continue
      seen.add(k)
      stack.push({ x: nx, y: ny })
    }
  }
  return count
}

function decide(): void {
  const head = body[0]
  const tail = body[body.length - 1]

  const blocked = new Set<string>()
  for (let i = 0; i < body.length - 1; i++) blocked.add(key(body[i].x, body[i].y))

  const candidates = DIRS.filter(([dx, dy]) => !(dx === -dir[0] && dy === -dir[1]))
  const foodPath = bfs(head.x, head.y, food.x, food.y, blocked)
  const nextOnPath = foodPath && foodPath.length >= 2 ? foodPath[1] : null

  let bestDir: Dir | null = null
  let bestScore = Number.NEGATIVE_INFINITY

  for (const [dx, dy] of candidates) {
    const nx = head.x + dx
    const ny = head.y + dy
    if (nx < 0 || ny < 0 || nx >= COLS || ny >= ROWS) continue
    if (blocked.has(key(nx, ny))) continue

    const after = new Set(blocked)
    after.add(key(head.x, head.y))
    after.delete(key(tail.x, tail.y))

    const space = floodCount(nx, ny, after)
    let score = space
    if (nextOnPath && nextOnPath.x === nx && nextOnPath.y === ny) score += 100000
    if (space < body.length) score -= 50000

    if (score > bestScore) {
      bestScore = score
      bestDir = [dx, dy]
    }
  }

  if (bestDir) dir = bestDir
}

/* ─────────── 输入缓冲 ─────────── */

export function pushDir(next: Dir): void {
  if (next[0] === -dir[0] && next[1] === -dir[1]) return
  if (next[0] === dir[0] && next[1] === dir[1]) return
  if (pending.length < 2) pending.push(next)
}

function consumePending(): void {
  while (pending.length) {
    const next = pending.shift()!
    if (next[0] === -dir[0] && next[1] === -dir[1]) continue
    if (next[0] === dir[0] && next[1] === dir[1]) continue
    dir = next
    return
  }
}

/* ─────────── 规则 ─────────── */

function spawnFood(): void {
  const occupied = new Set(body.map((seg) => key(seg.x, seg.y)))
  const free: Point[] = []
  for (let y = 0; y < ROWS; y++) {
    for (let x = 0; x < COLS; x++) {
      if (!occupied.has(key(x, y))) free.push({ x, y })
    }
  }
  if (free.length) food = free[randInt(free.length)]
}

function reset(): void {
  const cx = Math.floor(COLS / 2)
  const cy = Math.floor(ROWS / 2)
  body = [
    { x: cx, y: cy },
    { x: cx - 1, y: cy },
    { x: cx - 2, y: cy },
  ]
  dir = [1, 0]
  pending = []
  spawnFood()
}

function gameOver(): void {
  snakeState.mode = 'gameover'
  if (snakeState.score > snakeState.high) {
    snakeState.high = snakeState.score
    saveHighScore()
  }
  notify()
}

function step(): void {
  if (snakeState.mode === 'paused' || snakeState.mode === 'gameover') return

  if (snakeState.mode === 'ai') decide()
  else consumePending()

  const head = body[0]
  const nx = head.x + dir[0]
  const ny = head.y + dir[1]

  if (nx < 0 || ny < 0 || nx >= COLS || ny >= ROWS) {
    if (isPlayerMode()) gameOver()
    else reset()
    return
  }

  const willEat = nx === food.x && ny === food.y
  const bodyEnd = willEat ? body.length : body.length - 1

  for (let i = 0; i < bodyEnd; i++) {
    if (body[i].x === nx && body[i].y === ny) {
      if (isPlayerMode()) gameOver()
      else reset()
      return
    }
  }

  body.unshift({ x: nx, y: ny })

  if (willEat) {
    if (isPlayerMode()) snakeState.score++
    const limit = isPlayerMode() ? 9999 : maxLength
    while (body.length > limit) body.pop()
    spawnFood()
  } else {
    body.pop()
  }
}

/* ─────────── 绘制 ─────────── */

function roundRect(x: number, y: number, w: number, h: number, r: number): void {
  if (!ctx) return
  ctx.beginPath()
  ctx.moveTo(x + r, y)
  ctx.lineTo(x + w - r, y)
  ctx.quadraticCurveTo(x + w, y, x + w, y + r)
  ctx.lineTo(x + w, y + h - r)
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h)
  ctx.lineTo(x + r, y + h)
  ctx.quadraticCurveTo(x, y + h, x, y + h - r)
  ctx.lineTo(x, y + r)
  ctx.quadraticCurveTo(x, y, x + r, y)
  ctx.closePath()
}

function drawPill(
  text: string,
  rightX: number,
  y: number,
  style: { bg: string; border: string; color: string },
): number {
  if (!ctx) return 0
  ctx.font = 'bold 11px ui-monospace, "SF Mono", "JetBrains Mono", monospace'

  const textWidth = Math.ceil(ctx.measureText(text).width)
  const width = textWidth + 18
  const height = 20
  const x = rightX - width

  ctx.fillStyle = style.bg
  roundRect(x, y, width, height, 5)
  ctx.fill()

  ctx.strokeStyle = style.border
  ctx.lineWidth = 1
  roundRect(x + 0.5, y + 0.5, width - 1, height - 1, 5)
  ctx.stroke()

  ctx.fillStyle = style.color
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.fillText(text, x + width / 2, y + height / 2)

  ctx.textAlign = 'left'
  ctx.textBaseline = 'top'

  return width
}

function drawGrid(player: boolean): void {
  if (!ctx) return
  ctx.strokeStyle = player ? 'rgba(255,255,255,0.045)' : 'rgba(255,255,255,0.018)'
  ctx.lineWidth = 1

  for (let x = 0; x <= COLS; x++) {
    ctx.beginPath()
    ctx.moveTo(x * CELL + 0.5, 0)
    ctx.lineTo(x * CELL + 0.5, ROWS * CELL)
    ctx.stroke()
  }
  for (let y = 0; y <= ROWS; y++) {
    ctx.beginPath()
    ctx.moveTo(0, y * CELL + 0.5)
    ctx.lineTo(COLS * CELL, y * CELL + 0.5)
    ctx.stroke()
  }
}

function drawOverlay(title: string, subtitle: string, titleColor: string): void {
  if (!ctx) return
  ctx.fillStyle = 'rgba(0, 0, 0, 0.78)'
  ctx.fillRect(0, 0, W, H)

  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'

  ctx.font = `900 ${Math.min(W * 0.09, 88)}px ui-monospace, "SF Mono", monospace`
  ctx.fillStyle = titleColor
  ctx.shadowColor = titleColor
  ctx.shadowBlur = 36
  ctx.fillText(title, W / 2, H / 2 - 20)
  ctx.shadowBlur = 0

  ctx.font = '14px ui-monospace, "SF Mono", monospace'
  ctx.fillStyle = colors.text
  ctx.fillText(subtitle, W / 2, H / 2 + 50)

  if (isTouchDevice() && snakeState.mode === 'gameover') {
    ctx.font = '12px ui-monospace, "SF Mono", monospace'
    ctx.fillStyle = colors.dim
    ctx.globalAlpha = 0.7
    ctx.fillText('Tap anywhere to play again', W / 2, H / 2 + 78)
    ctx.globalAlpha = 1
  }

  ctx.textAlign = 'left'
  ctx.textBaseline = 'top'
}

function drawHUD(): void {
  if (!ctx) return
  const pad = 26
  const touch = isTouchDevice()

  ctx.textBaseline = 'top'
  ctx.textAlign = 'left'

  ctx.font = 'bold 13px ui-monospace, "SF Mono", monospace'
  ctx.fillStyle = colors.body
  ctx.globalAlpha = 0.7
  ctx.fillText('SCORE', pad, pad)
  ctx.globalAlpha = 1

  ctx.font = '900 38px ui-monospace, "SF Mono", monospace'
  ctx.fillStyle = colors.body
  ctx.shadowColor = colors.body
  ctx.shadowBlur = 16
  ctx.fillText(String(snakeState.score), pad, pad + 18)
  ctx.shadowBlur = 0

  ctx.font = 'bold 13px ui-monospace, "SF Mono", monospace'
  ctx.fillStyle = colors.food
  ctx.globalAlpha = 0.7
  ctx.fillText('LENGTH', pad, pad + 76)
  ctx.globalAlpha = 1

  ctx.font = '900 24px ui-monospace, "SF Mono", monospace'
  ctx.fillStyle = colors.food
  ctx.shadowColor = colors.food
  ctx.shadowBlur = 12
  ctx.fillText(String(body.length), pad, pad + 94)
  ctx.shadowBlur = 0

  if (!touch) {
    const hints: { keys: string[]; label: string }[] = [
      { keys: ['WASD', '↑↓←→'], label: 'move' },
      { keys: ['SPACE'], label: 'pause' },
      { keys: ['R'], label: 'restart' },
      { keys: ['ESC'], label: 'exit' },
    ]

    const rowH = 26
    const rightX = W - pad
    const totalH = hints.length * rowH + 26
    let y = H - pad - totalH

    for (const row of hints) {
      let cursor = rightX
      const labelWidth = drawPill(row.label, cursor, y, {
        bg: 'rgba(255,255,255,0.035)',
        border: 'rgba(255,255,255,0.08)',
        color: colors.dim,
      })
      cursor -= labelWidth + 6

      for (let j = row.keys.length - 1; j >= 0; j--) {
        const keyWidth = drawPill(row.keys[j], cursor, y, {
          bg: 'rgba(255,255,255,0.075)',
          border: 'rgba(255,255,255,0.16)',
          color: colors.text,
        })
        cursor -= keyWidth + 6
      }
      y += rowH
    }

    ctx.textAlign = 'right'
    ctx.textBaseline = 'top'
    ctx.font = 'bold 12px ui-monospace, "SF Mono", monospace'
    ctx.fillStyle = colors.food
    ctx.globalAlpha = 0.85
    ctx.fillText(`BEST  ${snakeState.high}`, rightX, y + 4)
    ctx.globalAlpha = 1
  } else {
    ctx.textAlign = 'left'
    ctx.textBaseline = 'top'
    ctx.font = 'bold 12px ui-monospace, "SF Mono", monospace'
    ctx.fillStyle = colors.food
    ctx.globalAlpha = 0.85
    ctx.fillText(`BEST  ${snakeState.high}`, pad, pad + 138)
    ctx.globalAlpha = 1
  }

  if (snakeState.mode === 'paused') {
    drawOverlay('PAUSED', touch ? 'Tap to resume' : 'Press SPACE to resume', colors.body)
  } else if (snakeState.mode === 'gameover') {
    drawOverlay(
      'GAME OVER',
      touch
        ? `Score ${snakeState.score}  ·  Best ${snakeState.high}  ·  Tap to restart`
        : `Score ${snakeState.score}  ·  Best ${snakeState.high}  ·  Press R to restart`,
      '#ff5f57',
    )
  }

  ctx.textAlign = 'left'
  ctx.textBaseline = 'top'
}

function draw(): void {
  if (!ctx) return
  ctx.clearRect(0, 0, W, H)

  const player = isPlayerMode()

  if (player) {
    ctx.fillStyle = 'rgba(0, 0, 0, 0.92)'
    ctx.fillRect(0, 0, W, H)
  }

  drawGrid(player)

  const pulse = 0.5 + 0.5 * Math.sin(performance.now() / 500)
  ctx.fillStyle = colors.food
  ctx.globalAlpha = player ? 0.55 + pulse * 0.45 : 0.3 + pulse * 0.3
  ctx.beginPath()
  ctx.arc(
    food.x * CELL + CELL / 2,
    food.y * CELL + CELL / 2,
    CELL * 0.28 * (0.85 + pulse * 0.35),
    0,
    Math.PI * 2,
  )
  ctx.fill()
  ctx.globalAlpha = 1

  const n = body.length
  const headAlpha = player ? 1 : 0.55
  const tailAlpha = player ? 0.55 : 0.16

  for (let i = n - 1; i >= 0; i--) {
    const seg = body[i]
    const t = i / Math.max(1, n - 1)
    const inset = i === 0 ? 2 : 3

    ctx.fillStyle = colors.body
    ctx.globalAlpha = i === 0 ? headAlpha : headAlpha - (headAlpha - tailAlpha) * t

    roundRect(
      seg.x * CELL + inset,
      seg.y * CELL + inset,
      CELL - inset * 2,
      CELL - inset * 2,
      i === 0 ? 6 : 3,
    )
    ctx.fill()
  }
  ctx.globalAlpha = 1

  if (player) drawHUD()
}

/* ─────────── 主循环 ─────────── */

function loop(t: number): void {
  if (!running) return
  const dt = Math.min(100, t - lastT)
  lastT = t
  accum += dt

  while (accum >= tick) {
    accum -= tick
    step()
  }

  draw()
  rafId = requestAnimationFrame(loop)
}

function refreshColors(): void {
  const style = getComputedStyle(document.documentElement)
  colors.body = style.getPropertyValue('--accent').trim() || '#7ee787'
  colors.food = style.getPropertyValue('--link').trim() || '#58a6ff'
  colors.text = style.getPropertyValue('--fg').trim() || '#c9d1d9'
  colors.dim = style.getPropertyValue('--dim').trim() || '#6e7681'
}

function notify(): void {
  document.body.classList.toggle('playing', isPlayerMode())
  syncCanvasLayer()
}

/* ─────────── 尺寸 ─────────── */

function resize(): void {
  if (!canvas || !ctx) return
  DPR = Math.min(window.devicePixelRatio || 1, 2)
  W = window.innerWidth
  H = window.innerHeight
  CELL = W < 640 ? 20 : 30
  COLS = Math.floor(W / CELL)
  ROWS = Math.floor(H / CELL)

  canvas.width = COLS * CELL * DPR
  canvas.height = ROWS * CELL * DPR
  canvas.style.width = `${W}px`
  canvas.style.height = `${H}px`
  ctx.setTransform(DPR, 0, 0, DPR, 0, 0)

  reset()
}

/* ─────────── 对外 ─────────── */

export function startPlayer(force = false): void {
  if (!force && snakeState.mode !== 'ai') return
  snakeState.mode = 'player'
  snakeState.score = 0
  tick = playerTick
  accum = 0
  reset()
  notify()

  if (document.activeElement instanceof HTMLElement) document.activeElement.blur()
}

export function exitPlayer(): void {
  if (snakeState.mode === 'ai') return
  snakeState.mode = 'ai'
  tick = aiTick
  accum = 0
  reset()
  notify()
}

export function togglePause(): void {
  if (snakeState.mode === 'player') snakeState.mode = 'paused'
  else if (snakeState.mode === 'paused') snakeState.mode = 'player'
  else return
  notify()
}

export function restart(): void {
  if (snakeState.mode === 'ai') return
  startPlayer(true)
}

/* ─────────── 键盘 ─────────── */

function onKeyDown(e: KeyboardEvent): void {
  if (snakeState.mode === 'ai') return

  if (e.key === 'Escape') {
    e.preventDefault()
    exitPlayer()
    return
  }
  if (e.key === 'r' || e.key === 'R') {
    e.preventDefault()
    restart()
    return
  }
  if (e.key === ' ' || e.key === 'Spacebar') {
    e.preventDefault()
    togglePause()
    return
  }
  if (snakeState.mode !== 'player') return

  let next: Dir | null = null
  switch (e.key) {
    case 'ArrowUp':
    case 'w':
    case 'W':
      next = [0, -1]
      break
    case 'ArrowDown':
    case 's':
    case 'S':
      next = [0, 1]
      break
    case 'ArrowLeft':
    case 'a':
    case 'A':
      next = [-1, 0]
      break
    case 'ArrowRight':
    case 'd':
    case 'D':
      next = [1, 0]
      break
    default:
      break
  }

  if (next) {
    e.preventDefault()
    pushDir(next)
  }
}

/* ─────────── 触摸 ─────────── */

function onTouchStart(e: TouchEvent): void {
  if (!isPlayerMode() || e.touches.length !== 1) return
  const touch = e.touches[0]
  touchStartX = touch.clientX
  touchStartY = touch.clientY
  touchStartTime = Date.now()
  touchActive = true
}

function onTouchMove(e: TouchEvent): void {
  if (!isPlayerMode()) return
  if (e.cancelable) e.preventDefault()
}

function onTouchEnd(e: TouchEvent): void {
  if (!isPlayerMode() || !touchActive) return
  touchActive = false
  if (!e.changedTouches.length) return

  const touch = e.changedTouches[0]
  const dx = touch.clientX - touchStartX
  const dy = touch.clientY - touchStartY
  const distance = Math.hypot(dx, dy)
  const elapsed = Date.now() - touchStartTime

  if (distance < TAP_MAX_DIST && elapsed < TAP_MAX_MS) {
    if (snakeState.mode === 'gameover') restart()
    else togglePause()
    return
  }

  if (Math.abs(dx) < SWIPE_MIN && Math.abs(dy) < SWIPE_MIN) return
  if (Math.abs(dx) > Math.abs(dy)) pushDir(dx > 0 ? [1, 0] : [-1, 0])
  else pushDir(dy > 0 ? [0, 1] : [0, -1])
}

/* ─────────── 挂载 ─────────── */

let resizeTimer = 0
let mounted = false

export function mountSnake(el: HTMLCanvasElement): void {
  const sc = cfg().snake
  if (!sc.enabled) return
  if (mounted) return

  canvas = el
  const context = canvas.getContext('2d')
  if (!context) return
  ctx = context
  mounted = true

  canvasOpacity = sc.opacity ?? 0.55
  aiTick = sc.speed || 130
  maxLength = sc.maxLength || 60
  playerTick = sc.player?.speed || 95
  tick = aiTick

  canvas.style.opacity = String(canvasOpacity)
  canvas.style.pointerEvents = 'none'

  snakeState.high = loadHighScore()

  refreshColors()
  new MutationObserver(refreshColors).observe(document.documentElement, {
    attributes: true,
    attributeFilter: ['data-theme'],
  })

  resize()
  running = true
  lastT = performance.now()
  rafId = requestAnimationFrame(loop)

  document.addEventListener('keydown', onKeyDown)
  canvas.addEventListener('touchstart', onTouchStart, { passive: true })
  canvas.addEventListener('touchmove', onTouchMove, { passive: false })
  canvas.addEventListener('touchend', onTouchEnd, { passive: true })
  canvas.addEventListener('touchcancel', () => { touchActive = false }, { passive: true })

  window.addEventListener('resize', () => {
    window.clearTimeout(resizeTimer)
    resizeTimer = window.setTimeout(resize, 200)
  })

  document.addEventListener('visibilitychange', () => {
    if (document.hidden) {
      running = false
      cancelAnimationFrame(rafId)
      if (snakeState.mode === 'player') {
        snakeState.mode = 'paused'
        notify()
      }
      return
    }
    if (!running) {
      running = true
      lastT = performance.now()
      rafId = requestAnimationFrame(loop)
    }
  })
}

/** 玩家模式下把画布提到最上层，平时只是背景 */
export function syncCanvasLayer(): void {
  if (!canvas) return
  if (isPlayerMode()) {
    canvas.style.opacity = '1'
    canvas.style.zIndex = '100'
    canvas.style.pointerEvents = 'auto'
    canvas.style.touchAction = 'none'
  } else {
    canvas.style.opacity = String(canvasOpacity)
    canvas.style.zIndex = ''
    canvas.style.pointerEvents = 'none'
    canvas.style.touchAction = ''
  }
}
