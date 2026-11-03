/** 终端里一段带样式的文本 */
export interface Seg {
  text: string
  /** 对应 css 里的 class，如 prompt-user / out / err */
  cls?: string
}

export interface LinkLine {
  name: string
  desc: string
  url: string
}

export type TermLine =
  | { id: number; type: 'text'; segs: Seg[] }
  | { id: number; type: 'banner'; text: string }
  | { id: number; type: 'link'; link: LinkLine }
