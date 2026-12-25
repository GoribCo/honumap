import type * as GeoJSON from 'geojson'
import fs from 'fs'
import path from 'path'
import { parse } from 'yaml'
import type { Bounds, Category, Dict, ItemPage, OwnAd, Page, Photo, Sound, Source, Text, Tour } from './types'
import config from '@/config'
import { lastChange } from './changed'
import { readUnit } from './units.mjs'

// Every loader of contents/. Runs at build time only.
const dir = path.join(process.cwd(), 'contents')
const shapes = path.join(process.cwd(), 'public/shapes')
/** Drafts (`draft: true`) show up in `npm run dev` only. */
const drafts = process.env.NODE_ENV !== 'production'
const cache = new Map<string, { at: number; value: unknown }>()
const load = <T>(file: string): T => {
  // While editing, a file is read again only after it has changed
  const at = drafts || !cache.has(file) ? fs.statSync(path.join(dir, file)).mtimeMs : cache.get(file)!.at
  if (cache.get(file)?.at !== at) cache.set(file, { at, value: parse(fs.readFileSync(path.join(dir, file), 'utf-8')) ?? {} })
  return cache.get(file)!.value as T
}
/** A folder of contents/: its data.yaml and the texts of each site language, together. */
const unit = <T>(folder: string, languages = getLanguages().map(l => l.code)): T =>
  readUnit(path.join(dir, folder), languages, (file: string) => load(path.relative(dir, file))) as T

interface RawItem {
  name: Text; local_name?: string; group?: string; at_risk?: string; draft?: boolean; description: Text; note?: Text; search?: string[]; sound_means?: Text; codes?: string[]
  shape: ({ tier: string; source?: string; gbif?: { taxon: number | number[] }; cliopatria?: { year: number } } & Record<string, unknown>)[]
  places?: { name: Text; at: [number, number] }[]
  facts?: { label: Text; value: Text }[]
  studies?: { title: string; url: string }[]
}
interface RawSite { name: string; tagline: Text; title: Text; description: Text; intro: Text; features?: { text: Text }[]; google_verification?: string; languages: Text; start: string[]; max_shown: number; email?: string }

const rawSite = () => unit<RawSite>('site', Object.keys(load<RawSite>('site/data.yaml').languages))
export const getLanguages = () => Object.entries(load<RawSite>('site/data.yaml').languages).map(([code, name]) => ({ code, name }))
export const defaultLang = () => getLanguages()[0].code
/** The text in `lang`, else in the first site language. */
const tr = (v: Text | undefined, lang: string) => v?.[lang] || v?.[defaultLang()] || ''

export function getSite(lang: string) {
  const s = rawSite()
  return { name: s.name, tagline: tr(s.tagline, lang), title: tr(s.title, lang), description: tr(s.description, lang), intro: tr(s.intro, lang), features: (s.features ?? []).map(f => tr(f.text, lang)), googleVerification: s.google_verification ?? '', start: s.start ?? [], max: Math.min(5, s.max_shown ?? 5), email: s.email ?? '' }
}
export const getDict = (lang: string): Dict => Object.fromEntries(Object.entries(unit<Record<string, Text>>('ui')).map(([k, v]) => [k, tr(v, lang)]))

const rawCategories = () => unit<Record<string, { name: Text; cover?: string; groups?: Record<string, Text> }>>('categories')

export const readShape = (id: string) => JSON.parse(fs.readFileSync(path.join(shapes, `${id}.geojson`), 'utf-8')) as GeoJSON.FeatureCollection<GeoJSON.Polygon | GeoJSON.MultiPolygon | GeoJSON.LineString, { tier: string; from?: number; to?: number }>

const boundsCache = new Map<string, { at: number; b: Bounds }>()
function boundsOf(id: string): Bounds {
  const at = fs.statSync(path.join(shapes, `${id}.geojson`)).mtimeMs
  const known = boundsCache.get(id)
  if (known?.at === at) return known.b
  const b: Bounds = [180, 90, -180, -90]
  for (const f of readShape(id).features)
    for (const points of f.geometry.type === 'LineString' ? [f.geometry.coordinates] : f.geometry.type === 'Polygon' ? [f.geometry.coordinates[0]] : f.geometry.coordinates.map(p => p[0]))
      for (const [x, y] of points) { b[0] = Math.min(b[0], x); b[1] = Math.min(b[1], y); b[2] = Math.max(b[2], x); b[3] = Math.max(b[3], y) }
  boundsCache.set(id, { at, b })
  return b
}
const yearsCache = new Map<string, ItemPage['years']>()
/** The years of a shape whose borders change over time. */
function yearsOf(id: string, start?: number): ItemPage['years'] {
  if (start === undefined) return null
  if (!yearsCache.has(id)) {
    const parts = readShape(id).features.map(f => f.properties)
    yearsCache.set(id, { from: Math.min(...parts.map(p => p.from!)), to: Math.max(...parts.map(p => p.to!)) - 1, start })
  }
  return yearsCache.get(id)!
}

const paragraphs = (s: string) => s.trim().split(/\n\s*\n/).map(p => p.replace(/\s*\n\s*/g, ' '))

export function getSources(): (Source & { id: string })[] {
  return Object.entries(load<Record<string, { name: string; url: string; license: string; license_url: string }>>('sources.yaml'))
    .map(([id, s]) => ({ id, name: s.name, url: s.url, license: s.license, licenseUrl: s.license_url }))
}

/** Written by scripts/fetch-photos.mjs. */
function photoOf(id: string): Photo | null {
  const p = load<Record<string, { author: string; license: string; license_url: string; page: string; width: number; height: number }>>('photos.yaml')[id]
  return p ? { id, author: p.author, license: p.license, licenseUrl: p.license_url, page: p.page, width: p.width, height: p.height } : null
}

/** Written by hand and by scripts/fetch-sounds.mjs. */
function soundOf(id: string, lang: string, means?: Text): Sound | null {
  const s = load<Record<string, { says: string; author?: string; license: string; license_url: string; page: string }>>('sounds.yaml')[id]
  return s?.author ? { id, says: s.says, means: tr(means, lang), author: s.author, license: s.license, licenseUrl: s.license_url, page: s.page } : null
}

const itemsCache = new Map<string, ItemPage[]>()
/** Every item in the order of contents/categories/, then by name. */
export function getItems(lang: string): ItemPage[] {
  if (drafts) return readItems(lang)
  if (!itemsCache.has(lang)) itemsCache.set(lang, readItems(lang))
  return itemsCache.get(lang)!
}
function readItems(lang: string): ItemPage[] {
  const sources = getSources()
  const dict = getDict(lang)
  return Object.keys(rawCategories()).flatMap(category => {
    const folder = path.join(dir, 'items', category)
    if (!fs.existsSync(folder)) return []
    return fs.readdirSync(folder, { withFileTypes: true }).filter(d => d.isDirectory()).flatMap((d): ItemPage[] => {
      const id = d.name, f = `${category}/${id}`
      const raw = unit<RawItem>(`items/${category}/${id}`)
      if (raw.draft && !drafts) return []
      if (drafts && !fs.existsSync(path.join(shapes, `${id}.geojson`))) { // before a build, `npm run check` stops here
        console.warn(`${f} is not on the site yet, because it has no map shape. Run: npm run shapes`)
        return []
      }
      const description = paragraphs(tr(raw.description, lang))
      return [{
        id, category, group: raw.group ?? '', name: tr(raw.name, lang), localName: raw.local_name ?? '',
        intro: description[0], description, note: tr(raw.note, lang) || raw.shape.map(s => dict[`tierNote.${s.tier}`]).find(Boolean) || '',
        facts: (raw.facts ?? []).map(x => ({ label: tr(x.label, lang), value: tr(x.value, lang) })),
        tiers: [...new Set(raw.shape.map(s => s.tier))],
        places: (raw.places ?? []).map(p => ({ name: tr(p.name, lang), at: p.at })),
        bounds: boundsOf(id),
        years: yearsOf(id, raw.shape[0].cliopatria?.year),
        words: [...Object.values(raw.name), raw.local_name ?? '', ...(raw.search ?? [])].join(' '),
        url: `/${lang}/${category}/${id}/`,
        photo: photoOf(id),
        sound: soundOf(id, lang, raw.sound_means),
        risk: raw.at_risk ? `risk.${category === 'languages' ? 'language.' : ''}${raw.at_risk}` : '',
        sources: raw.shape.flatMap(s => {
          const key = s.source ?? ['atlas', 'official', 'gbif', 'regions', 'url', 'file', 'route', 'cliopatria'].find(k => k in s)
          const source = sources.find(x => x.id === key)
          if (!source) return []
          // The records themselves, so that everybody who made them can be found and credited
          return [s.gbif ? { ...source, url: `https://www.gbif.org/occurrence/search?${[s.gbif.taxon].flat().map(k => `taxon_key=${k}`).join('&')}&license=CC0_1_0&license=CC_BY_4_0` } : source]
        }).concat(raw.at_risk ? sources.filter(s => s.id === (category === 'languages' ? 'glottolog' : 'esa')) : []).filter((s, i, all) => all.findIndex(x => x.url === s.url) === i),
        studies: raw.studies ?? [],
        codes: raw.codes ?? [],
        date: lastChange(`contents/items/${f}/data.yaml`, `contents/items/${f}/${lang}.yaml`, `public/shapes/${id}.geojson`),
      }]
    }).sort((a, b) => a.name.localeCompare(b.name, lang))
  })
}

/** Categories that have something to show. */
export function getCategories(lang: string): Category[] {
  const items = getItems(lang)
  return Object.entries(rawCategories()).map(([id, c]) => ({
    id, name: tr(c.name, lang), count: items.filter(i => i.category === id).length,
    cover: c.cover ?? items.find(i => i.category === id)?.id ?? '',
    groups: Object.entries(c.groups ?? {}).map(([g, name]) => ({ id: g, name: tr(name, lang) })).filter(g => items.some(i => i.category === id && i.group === g.id)),
  })).filter(c => c.count)
}
/** The small part of each item that the lists outside the map need. */
export const getRows = (lang: string) => getItems(lang).map(({ id, category, group, name, localName, words, risk, url }) => ({ id, category, group, name, localName, words, risk, url }))

/** The ready-made tours of contents/tours/. */
export function getTours(lang: string): Tour[] {
  return fs.readdirSync(path.join(dir, 'tours'), { withFileTypes: true }).filter(d => d.isDirectory()).map(({ name: f }) => {
    const raw = unit<{ name: Text; intro: Text; cover: string; steps: { title: Text; text: Text; show: string[]; at: [number, number]; zoom: number }[] }>(`tours/${f}`)
    return { id: f, name: tr(raw.name, lang), intro: tr(raw.intro, lang), cover: raw.cover, steps: raw.steps.map(s => ({ ...s, title: tr(s.title, lang), text: tr(s.text, lang) })) }
  })
}

export const adsOn = Boolean(config.ads.client)

/** The site's own ads. Their first and last day are checked again in the browser, because the pages are built once. */
export function getAds(lang: string): OwnAd[] {
  return Object.entries(unit<Record<string, { draft?: boolean; title: Text; text?: Text; button?: Text; image: string; link: string; categories?: string[]; from?: string; until?: string }>>('ads'))
    .filter(([, a]) => !a.draft)
    .map(([id, a]) => ({ id, title: tr(a.title, lang), text: tr(a.text, lang), button: tr(a.button, lang), image: a.image, link: a.link, categories: a.categories ?? [], from: a.from ?? '', until: a.until ?? '' }))
}

export const PAGES = ['about', 'sources', 'privacy'] as const
export type PageId = (typeof PAGES)[number]
/** A text page. A section with `when:` is there only with Google ads, with own ads, or with no ads at all. */
export function getPage(id: PageId, lang: string): Page {
  const raw = unit<{ title: Text; description: Text; sections: { heading?: Text; text: Text; when?: string }[] }>(`pages/${id}`)
  const own = getAds(lang).length > 0
  const shown = (when?: string) => !when || ({ 'google-ads': adsOn, 'own-ads': own, 'no-ads': !adsOn && !own } as Record<string, boolean>)[when]
  return { title: tr(raw.title, lang), description: tr(raw.description, lang),
    sections: raw.sections.filter(s => shown(s.when)).map(s => ({ heading: tr(s.heading, lang), text: tr(s.text, lang) })) }
}
