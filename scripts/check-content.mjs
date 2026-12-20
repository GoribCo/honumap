// Checks content/ before a build. Errors stop the build; warnings are printed only.
// Run: npm run check   (also runs by itself before npm run build)
import fs from 'fs'
import path from 'path'
import { contentDir, itemFiles, readYaml, root, shapesDir, SOURCES } from './lib.mjs'

const errors = []
const warnings = []
const load = name => {
  try { return readYaml(path.join(contentDir, name)) ?? {} } catch (e) { errors.push(`content/${name}: ${e.message}`); return {} }
}
const site = load('site.yaml'), categories = load('categories.yaml'), sources = load('sources.yaml'), ui = load('ui.yaml')
const languages = Object.keys(site.languages ?? {})
const tiers = Object.keys(ui).filter(k => k.startsWith('tier.')).map(k => k.slice(5))
if (!languages.length) errors.push('content/site.yaml: no languages')

/** A text must be there in every site language: { en: …, bn: … } */
const localized = (file, name, v) => {
  if (!v || typeof v !== 'object') return errors.push(`${file}: ${name} needs a text for each language (${languages.join(', ')})`)
  for (const l of languages) if (!v[l]) (l === languages[0] ? errors : warnings).push(`${file}: ${name} has no ${l} text`)
}
for (const [k, v] of Object.entries(ui)) localized('content/ui.yaml', k, v)
for (const [id, c] of Object.entries(categories)) {
  localized('content/categories.yaml', `${id}.name`, c.name)
  for (const [g, name] of Object.entries(c.groups ?? {})) localized('content/categories.yaml', `${id}.groups.${g}`, name)
}

const seen = new Map()
const KEYS = ['name', 'local_name', 'group', 'shape', 'places', 'facts', 'description', 'search', 'note', 'draft']
for (const { id, category, file, data, error } of itemFiles()) {
  if (error) { errors.push(`${file}: ${error}`); continue }
  if (!/^[a-z0-9-]+$/.test(id)) errors.push(`${file}: the file name may only have a-z, 0-9 and "-", because it is in the address of the page`)
  if (seen.has(id)) errors.push(`${file}: ${seen.get(id)} has the same file name; names must differ across all categories`)
  seen.set(id, file)
  for (const k of Object.keys(data)) if (!KEYS.includes(k)) errors.push(`${file}: unknown line "${k}:" (known: ${KEYS.join(', ')})`)
  if (!categories[category]) errors.push(`${file}: the folder "${category}" is not in categories.yaml`)
  const groups = Object.keys(categories[category]?.groups ?? {})
  if (data.group ? !groups.includes(data.group) : groups.length) errors.push(`${file}: group must be one of ${groups.join(', ') || '(none)'} (got "${data.group ?? ''}")`)
  localized(file, 'name', data.name)
  localized(file, 'description', data.description)
  if (data.note) localized(file, 'note', data.note)
  for (const [i, f] of (data.facts ?? []).entries()) { localized(file, `facts ${i + 1} label`, f.label); localized(file, `facts ${i + 1} value`, f.value) }
  for (const [i, p] of (data.places ?? []).entries()) {
    localized(file, `places ${i + 1} name`, p.name)
    const [lat, lng] = p.at ?? []
    if (!(Math.abs(lat) <= 90 && Math.abs(lng) <= 180)) errors.push(`${file}: places ${i + 1}: "at" must be [latitude, longitude]`)
  }
  if (!Array.isArray(data.shape) || !data.shape.length) { errors.push(`${file}: missing shape`); continue }
  for (const [i, part] of data.shape.entries()) {
    const kinds = SOURCES.filter(s => s in part)
    if (kinds.length !== 1) errors.push(`${file}: shape ${i + 1} needs exactly one of ${SOURCES.join(', ')}`)
    if (!tiers.includes(part.tier)) errors.push(`${file}: shape ${i + 1}: tier must be one of ${tiers.join(', ')}`)
    const source = part.source ?? kinds[0]
    if (!sources[source]) errors.push(`${file}: shape ${i + 1}: source "${source}" is not in sources.yaml`)
  }
  const shape = path.join(shapesDir, `${id}.geojson`)
  if (!fs.existsSync(shape)) { if (!data.draft) errors.push(`${file}: no map shape yet. Run: npm run shapes`) }
  else if (fs.statSync(shape).size > 1_500_000) warnings.push(`public/shapes/${id}.geojson is larger than 1.5 MB and slow on phones; raise "detail" in ${file}`)
}
for (const [c, { cover }] of Object.entries(categories)) if (cover && !seen.get(cover)?.includes(`/${c}/`)) errors.push(`content/categories.yaml: ${c}: cover: there is no item "${cover}" in this type`)
for (const id of site.start ?? []) if (!seen.has(id)) errors.push(`content/site.yaml: start: there is no item "${id}"`)

for (const [id, s] of Object.entries(sources)) for (const k of ['name', 'url', 'license', 'license_url'])
  if (!s[k]) errors.push(`content/sources.yaml: ${id}: missing ${k}`)
for (const f of fs.readdirSync(path.join(contentDir, 'pages'))) {
  const page = load(`pages/${f}`)
  localized(`content/pages/${f}`, 'title', page.title)
  localized(`content/pages/${f}`, 'description', page.description)
  for (const [i, s] of (page.sections ?? []).entries()) localized(`content/pages/${f}`, `section ${i + 1} text`, s.text)
}

const ads = load('ads.yaml')
for (const [id, ad] of Object.entries(ads)) {
  const where = `content/ads.yaml: ${id}`
  localized(where, 'title', ad.title)
  if (!/^https:\/\//.test(ad.link ?? '')) errors.push(`${where}: link must start with https://`)
  if (!ad.image || !fs.existsSync(path.join(root, 'public/ads', ad.image))) errors.push(`${where}: no picture public/ads/${ad.image ?? ''}`)
  for (const k of ['from', 'until']) if (ad[k] && !/^\d{4}-\d{2}-\d{2}$/.test(ad[k])) errors.push(`${where}: ${k} must be a date such as 2027-12-31`)
  for (const c of ad.categories ?? []) if (!categories[c]) errors.push(`${where}: "${c}" is not in categories.yaml`)
}

for (const w of warnings) console.warn(`⚠ ${w}`)
for (const e of errors) console.error(`✗ ${e}`)
console.log(`${seen.size} items, ${languages.length} site languages: ${errors.length} errors, ${warnings.length} warnings`)
process.exit(errors.length ? 1 : 0)
