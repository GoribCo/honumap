import { asset } from './url'

/** Rings of each country by ISO code, and of the areas under "disputed", in hundredths of a degree: scripts/build-borders.mjs. */
type Borders = Record<string, number[][]>
let borders: Promise<Borders> | undefined
const load = (): Promise<Borders> => (borders ??= fetch(asset('/borders.json')).then(async r => {
  if (!r.ok) throw new Error(String(r.status))
  const data: Borders = await r.json()
  // Each point is saved as the step from the one before
  for (const rings of Object.values(data)) for (const ring of rings) for (let i = 2; i < ring.length; i++) ring[i] += ring[i - 2]
  return data
}).catch(e => { borders = undefined; throw e }))

/** Whether the point is inside: a line to the east crosses the rings an odd number of times. */
function inside(rings: number[][], x: number, y: number) {
  let odd = false
  for (const r of rings) for (let i = 2; i < r.length; i += 2)
    if (r[i - 1] > y !== r[i + 1] > y && x < r[i - 2] + ((y - r[i - 1]) / (r[i + 1] - r[i - 1])) * (r[i] - r[i - 2])) odd = !odd
  return odd
}
/** From the point to the nearest border, in hundredths of a degree of latitude. */
function distance(rings: number[][], x: number, y: number) {
  const k = Math.cos((y / 100) * (Math.PI / 180))
  let best = Infinity
  for (const r of rings) for (let i = 2; i < r.length; i += 2) {
    const ax = (r[i - 2] - x) * k, ay = r[i - 1] - y, dx = (r[i] - r[i - 2]) * k, dy = r[i + 1] - r[i - 1]
    const t = Math.max(0, Math.min(1, -(ax * dx + ay * dy) / (dx * dx + dy * dy || 1)))
    best = Math.min(best, Math.hypot(ax + t * dx, ay + t * dy))
  }
  return best
}

/** The ISO code of the country at a place, 'disputed', or 'sea'. The coast is drawn roughly, so up to 10 km off it still counts as land. */
export async function countryAt([lng, lat]: [lng: number, lat: number]): Promise<string> {
  const all = Object.entries(await load()), x = lng * 100, y = lat * 100
  const hit = all.find(([, rings]) => inside(rings, x, y)) // "disputed" is the first
  if (hit) return hit[0]
  const [code, d] = all.map(([c, rings]): [string, number] => [c, distance(rings, x, y)]).reduce((a, b) => (b[1] < a[1] ? b : a))
  return d <= 9 ? code : 'sea'
}

/** The name of a country in the site language, from the browser itself. */
export const countryName = (code: string, lang: string) => {
  try { return new Intl.DisplayNames([lang, 'en'], { type: 'region', style: 'short' }).of(code) ?? code } catch { return code }
}
