import type * as GeoJSON from 'geojson'
import fs from 'fs'
import path from 'path'
import { parse } from 'yaml'
import type { Bounds, Category, Dict, ItemPage, OwnAd, Page, Source, Text } from './types'
import config from '@/config'

// Every loader of content/. Runs at build time only.
const dir = path.join(process.cwd(), 'content')
const shapes = path.join(process.cwd(), 'public/shapes')
/** Drafts (`draft: true`) show up in `npm run dev` only. */
const drafts = process.env.NODE_ENV !== 'production'
const cache = new Map<string, unknown>()
const load = <T>(file: string): T => {
  if (drafts) return parse(fs.readFileSync(path.join(dir, file), 'utf-8')) ?? {}
  if (!cache.has(file)) cache.set(file, parse(fs.readFileSync(path.join(dir, file), 'utf-8')) ?? {})
  return cache.get(file) as T
}

interface RawItem {
  name: Text; local_name?: string; group?: string; draft?: boolean; description: Text; note?: Text; search?: string[]
  shape: ({ tier: string; source?: string; gbif?: { taxon: number } } & Record<string, unknown>)[]
  places?: { name: Text; at: [number, number] }[]
  facts?: { label: Text; value: Text }[]
}
interface RawSite { name: string; tagline: Text; description: Text; languages: Text; start: string[]; max_shown: number; email?: string }

const rawSite = () => load<RawSite>('site.yaml')
export const getLanguages = () => Object.entries(rawSite().languages).map(([code, name]) => ({ code, name }))
export const defaultLang = () => getLanguages()[0].code
/** The text in `lang`, else in the first site language. */
const tr = (v: Text | undefined, lang: string) => v?.[lang] || v?.[defaultLang()] || ''

export function getSite(lang: string) {
  const s = rawSite()
  return { name: s.name, tagline: tr(s.tagline, lang), description: tr(s.description, lang), start: s.start ?? [], max: Math.min(5, s.max_shown ?? 5), email: s.email ?? '' }
}
export const getDict = (lang: string): Dict => Object.fromEntries(Object.entries(load<Record<string, Text>>('ui.yaml')).map(([k, v]) => [k, tr(v, lang)]))

const rawCategories = () => load<Record<string, { name: Text; groups?: Record<string, Text> }>>('categories.yaml')

export const readShape = (id: string) => JSON.parse(fs.readFileSync(path.join(shapes, `${id}.geojson`), 'utf-8')) as GeoJSON.FeatureCollection<GeoJSON.Polygon | GeoJSON.MultiPolygon, { tier: string }>

const boundsCache = new Map<string, Bounds>()
function boundsOf(id: string): Bounds {
  const known = boundsCache.get(id)
  if (known) return known
  const b: Bounds = [180, 90, -180, -90]
  for (const f of readShape(id).features)
    for (const poly of f.geometry.type === 'Polygon' ? [f.geometry.coordinates] : f.geometry.coordinates)
      for (const [x, y] of poly[0]) { b[0] = Math.min(b[0], x); b[1] = Math.min(b[1], y); b[2] = Math.max(b[2], x); b[3] = Math.max(b[3], y) }
  boundsCache.set(id, b)
  return b
}

const paragraphs = (s: string) => s.trim().split(/\n\s*\n/).map(p => p.replace(/\s*\n\s*/g, ' '))

export function getSources(): (Source & { id: string })[] {
  return Object.entries(load<Record<string, { name: string; url: string; license: string; license_url: string }>>('sources.yaml'))
    .map(([id, s]) => ({ id, name: s.name, url: s.url, license: s.license, licenseUrl: s.license_url }))
}

/** Every item in the order of categories.yaml, then by name. */
export function getItems(lang: string): ItemPage[] {
  const sources = getSources()
  return Object.keys(rawCategories()).flatMap(category => {
    const folder = path.join(dir, 'items', category)
    if (!fs.existsSync(folder)) return []
    return fs.readdirSync(folder).filter(f => f.endsWith('.yaml')).flatMap((f): ItemPage[] => {
      const id = f.slice(0, -5)
      const raw = load<RawItem>(`items/${category}/${f}`)
      if (raw.draft && !drafts) return []
      const description = paragraphs(tr(raw.description, lang))
      return [{
        id, category, group: raw.group ?? '', name: tr(raw.name, lang), localName: raw.local_name ?? '',
        intro: description[0], description, note: tr(raw.note, lang),
        facts: (raw.facts ?? []).map(x => ({ label: tr(x.label, lang), value: tr(x.value, lang) })),
        tiers: raw.shape.map(s => s.tier),
        places: (raw.places ?? []).map(p => ({ name: tr(p.name, lang), at: p.at })),
        bounds: boundsOf(id),
        words: [...Object.values(raw.name), raw.local_name ?? '', ...(raw.search ?? [])].join(' '),
        url: `/${lang}/${category}/${id}/`,
        sources: raw.shape.flatMap(s => {
          const key = s.source ?? ['atlas', 'official', 'gbif', 'regions', 'url', 'file'].find(k => k in s)
          const source = sources.find(x => x.id === key)
          if (!source) return []
          // The records themselves, so that everybody who made them can be found and credited
          return [s.gbif ? { ...source, url: `https://www.gbif.org/occurrence/search?taxon_key=${s.gbif.taxon}&license=CC0_1_0&license=CC_BY_4_0` } : source]
        }),
        date: fs.statSync(path.join(folder, f)).mtime.toISOString().slice(0, 10),
      }]
    }).sort((a, b) => a.name.localeCompare(b.name, lang))
  })
}

/** Categories that have something to show. */
export function getCategories(lang: string): Category[] {
  const items = getItems(lang)
  return Object.entries(rawCategories()).map(([id, c]) => ({
    id, name: tr(c.name, lang), count: items.filter(i => i.category === id).length,
    groups: Object.entries(c.groups ?? {}).map(([g, name]) => ({ id: g, name: tr(name, lang) })).filter(g => items.some(i => i.category === id && i.group === g.id)),
  })).filter(c => c.count)
}

export const adsOn = Boolean(config.ads.client)

/** The site's own ads. Their first and last day are checked again in the browser, because the pages are built once. */
export function getAds(lang: string): OwnAd[] {
  return Object.entries(load<Record<string, { draft?: boolean; title: Text; text?: Text; button?: Text; image: string; link: string; categories?: string[]; from?: string; until?: string }>>('ads.yaml'))
    .filter(([, a]) => !a.draft)
    .map(([id, a]) => ({ id, title: tr(a.title, lang), text: tr(a.text, lang), button: tr(a.button, lang), image: a.image, link: a.link, categories: a.categories ?? [], from: a.from ?? '', until: a.until ?? '' }))
}

export const PAGES = ['about', 'sources', 'privacy'] as const
export type PageId = (typeof PAGES)[number]
/** A text page. A section with `when:` is there only with Google ads, with own ads, or with no ads at all. */
export function getPage(id: PageId, lang: string): Page {
  const raw = load<{ title: Text; description: Text; sections: { heading?: Text; text: Text; when?: string }[] }>(`pages/${id}.yaml`)
  const own = getAds(lang).length > 0
  const shown = (when?: string) => !when || ({ 'google-ads': adsOn, 'own-ads': own, 'no-ads': !adsOn && !own } as Record<string, boolean>)[when]
  return { title: tr(raw.title, lang), description: tr(raw.description, lang),
    sections: raw.sections.filter(s => shown(s.when)).map(s => ({ heading: tr(s.heading, lang), text: tr(s.text, lang) })) }
}
