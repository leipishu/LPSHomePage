import type { InjectionKey } from 'vue'
import type { WindowController } from './useWindow'

export const windowKey: InjectionKey<WindowController> = Symbol('terminal-window')
