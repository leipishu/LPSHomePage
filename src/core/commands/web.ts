import { cfg } from '@/core/config'
import { term } from '@/core/term'
import type { Command } from './types'

function links(): void {
  const c = cfg()
  term.text(`total ${c.links.length}`, 'dim')
  c.links.forEach((item) => term.link(item))
}

function contact(): void {
  cfg().contact.forEach((item) => term.field(item.label, item.value, 10))
}

function about(): void {
  cfg().about.lines.forEach((line) => term.text(line))
}

function open(args: string[]): void {
  const name = args[0]?.toLowerCase()
  if (!name) {
    const names = [...cfg().links.map((item) => item.name), ...cfg().social.map((item) => item.id)]
    term.text(`usage: open <${names.join('|')}>`, 'err')
    return
  }

  const target =
    cfg().links.find((item) => item.name.toLowerCase() === name) ??
    cfg().social.find((item) => item.id.toLowerCase() === name)

  if (!target) {
    term.text(`open: no entry named "${name}"`, 'err')
    return
  }

  term.text(`opening ${target.url}`, 'dim')
  window.open(target.url, '_blank', 'noopener')
}

interface WttrCondition {
  temp_C: string
  FeelsLikeC: string
  humidity: string
  windspeedKmph: string
  weatherDesc?: { value: string }[]
}

interface WttrResponse {
  current_condition?: WttrCondition[]
  nearest_area?: {
    areaName?: { value: string }[]
    country?: { value: string }[]
  }[]
}

async function weather(args: string[]): Promise<void> {
  const city = args.join(' ').trim()
  term.text(`Fetching weather${city ? ` for ${city}` : ''} ...`, 'dim')

  let data: WttrResponse
  try {
    const res = await fetch(`https://wttr.in/${encodeURIComponent(city)}?format=j1`, { cache: 'no-cache' })
    if (!res.ok) throw new Error(`HTTP ${res.status}`)
    data = (await res.json()) as WttrResponse
  } catch (err) {
    term.text(`weather: ${err instanceof Error ? err.message : String(err)}`, 'err')
    term.text('weather: wttr.in is unreachable, no cached data.', 'dim')
    return
  }

  const cur = data.current_condition?.[0]
  const area = data.nearest_area?.[0]
  if (!cur || !area) {
    term.text('weather: unexpected response', 'err')
    return
  }

  const place = `${area.areaName?.[0]?.value ?? ''}, ${area.country?.[0]?.value ?? ''}`
  term.blank()
  term.field('Location', place, 10)
  term.field('Temp', `${cur.temp_C}°C (feels ${cur.FeelsLikeC}°C)`, 10)
  term.field('Weather', cur.weatherDesc?.[0]?.value ?? '-', 10)
  term.field('Humidity', `${cur.humidity}%`, 10)
  term.field('Wind', `${cur.windspeedKmph} km/h`, 10)
  term.blank()
}

export const webCommands: Command[] = [
  { name: 'links', group: 'web', desc: 'List all links', run: links },
  { name: 'contact', group: 'web', desc: 'Show contact info', run: contact },
  { name: 'about', group: 'web', desc: 'About this page', run: about },
  { name: 'open', group: 'web', desc: 'Open a link by name', usage: 'open <name>', run: open },
  { name: 'weather', group: 'web', desc: 'Show weather: weather [city]', aliases: ['w'], run: weather },
]
