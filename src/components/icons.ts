/* 社交图标：fill 型的直接画 path，线性图标显式 fill="none" */

const GITHUB =
  '<g transform="scale(1.5)"><path d="M8 0C3.58 0 0 3.58 0 8c0 3.54 2.29 6.53 5.47 7.59.4.07.55-.17.55-.38 0-.19-.01-.82-.01-1.49-2.01.37-2.53-.49-2.69-.94-.09-.23-.48-.94-.82-1.13-.28-.15-.68-.52-.01-.53.63-.01 1.08.58 1.23.82.72 1.21 1.87.87 2.33.66.07-.52.28-.87.51-1.07-1.78-.2-3.64-.89-3.64-3.95 0-.87.31-1.59.82-2.15-.08-.2-.36-1.02.08-2.12 0 0 .67-.21 2.2.82.64-.18 1.32-.27 2-.27.68 0 1.36.09 2 .27 1.53-1.04 2.2-.82 2.2-.82.44 1.1.16 1.92.08 2.12.51.56.82 1.27.82 2.15 0 3.07-1.87 3.75-3.65 3.95.29.25.54.73.54 1.48 0 1.07-.01 1.93-.01 2.2 0 .21.15.46.55.38A8.012 8.012 0 0 0 16 8c0-4.42-3.58-8-8-8z"/></g>'

const BILIBILI =
  '<path d="M6.2 8.2h11.6a2.2 2.2 0 0 1 2.2 2.2v6.4a2.2 2.2 0 0 1-2.2 2.2H6.2A2.2 2.2 0 0 1 4 16.8v-6.4a2.2 2.2 0 0 1 2.2-2.2Z" fill="none" stroke="currentColor" stroke-width="1.7"/>' +
  '<path d="m8.4 4.6 2.2 3M15.6 4.6l-2.2 3" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/>' +
  '<circle cx="9.6" cy="13.4" r="1.1"/>' +
  '<circle cx="14.4" cy="13.4" r="1.1"/>'

const MAIL =
  '<rect x="3" y="5.5" width="18" height="13" rx="2" fill="none" stroke="currentColor" stroke-width="1.7"/>' +
  '<path d="m3.8 7.2 8.2 5.6 8.2-5.6" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/>'

const RSS =
  '<circle cx="6" cy="18" r="1.7"/>' +
  '<path d="M4 11a9 9 0 0 1 9 9M4 4.4a15.6 15.6 0 0 1 15.6 15.6" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/>'

const LINK =
  '<path d="M10.5 13.5a4.5 4.5 0 0 0 6.4 0l2.1-2.1a4.5 4.5 0 0 0-6.4-6.4l-1.2 1.2" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/>' +
  '<path d="M13.5 10.5a4.5 4.5 0 0 0-6.4 0l-2.1 2.1a4.5 4.5 0 0 0 6.4 6.4l1.2-1.2" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/>'

const ICONS: Record<string, string> = {
  github: GITHUB,
  bilibili: BILIBILI,
  mail: MAIL,
  rss: RSS,
}

export function iconMarkup(id: string): string {
  return ICONS[id] ?? LINK
}
