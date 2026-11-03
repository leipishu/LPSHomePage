import { reactive } from 'vue'

export const matrixState = reactive({ active: false })

export function startMatrix(): void {
  if (matrixState.active) return
  matrixState.active = true
}

export function stopMatrix(): void {
  matrixState.active = false
}
