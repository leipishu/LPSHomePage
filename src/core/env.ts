export function isTouchDevice(): boolean {
  if (window.matchMedia('(hover: none) and (pointer: coarse)').matches) return true
  if (navigator.maxTouchPoints > 0) return true
  return 'ontouchstart' in window
}

export function hasFinePointer(): boolean {
  return window.matchMedia('(any-pointer: fine)').matches
}

export function prefersReducedMotion(): boolean {
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches
}

export function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => window.setTimeout(resolve, ms))
}

export function randomBetween(a: number, b: number): number {
  return a + Math.random() * (b - a)
}
