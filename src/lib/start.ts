import zones from '@/assets/zones.json'
import { defaultLang, getItems } from './content'
import { colOf, covers, rowOf } from './grid'
import { getGrid } from './hereGrid'

/** What the map starts with for a visitor without a link: by the language of the browser, else by its time zone.
 *  Served as /start.json; the choice is made in the browser (MapApp), so nothing about the visitor leaves the device. */
export interface Start { codes: Record<string, string>; zones: Record<string, string> }

export function getStart(): Start {
  const languages = getItems(defaultLang()).filter(i => i.category === 'languages')
  const grid = getGrid()
  /** The language of daily life around a place: the one that covers most of the land within about 50 km,
   *  then the official language of the country, then a wider ring, for cities near a border or at the sea. */
  const at = (lat: number, lng: number) => {
    for (const [d, part] of [[2, 'main'], [2, 'weak'], [4, 'main'], [8, 'main']] as const) {
      const count = (id: string) => { let n = 0; for (let r = -d; r <= d; r++) for (let c = -d; c <= d; c++) if (covers(grid[id]?.[part], rowOf(lat) + r, colOf(lng) + c)) n++; return n }
      const best = languages.map(l => ({ id: l.id, n: count(l.id) })).filter(x => x.n).sort((a, b) => b.n - a.n)[0]
      if (best) return best.id
    }
    return ''
  }
  return {
    codes: Object.fromEntries(languages.flatMap(l => l.codes.map(c => [c, l.id]))),
    zones: Object.fromEntries(Object.entries(zones as Record<string, number[]>).map(([z, [lat, lng]]) => [z, at(lat, lng)]).filter(([, id]) => id)),
  }
}
