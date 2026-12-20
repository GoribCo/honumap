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
  for (const k of Object.keys(v)) if (!languages.includes(k)) errors.push(`${file}: ${name} has "${k}", which is not a site language. A text with a comma needs quotes`)
  for (const l of languages) if (!v[l]) (l === languages[0] ? errors : warnings).push(`${file}: ${name} has no ${l} text`)
}
for (const [id, s] of Object.entries(load('sounds.yaml'))) {
  if (!fs.existsSync(path.join(contentDir, 'items/languages', `${id}.yaml`))) errors.push(`content/sounds.yaml: ${id} is not a language`)
  if (!s.file || !s.says) errors.push(`content/sounds.yaml: ${id} needs file: and says:`)
  if (s.means) localized('content/sounds.yaml', `${id} means`, s.means)
  if (!s.author || !fs.existsSync(path.join(root, 'public/sounds', `${id}.mp3`))) warnings.push(`content/sounds.yaml: ${id} has no recording yet, run npm run sounds`)
}
for (const [k, v] of Object.entries(ui)) localized('content/ui.yaml', k, v)
for (const [id, c] of Object.entries(categories)) {
  localized('content/categories.yaml', `${id}.name`, c.name)
  for (const [g, name] of Object.entries(c.groups ?? {})) localized('content/categories.yaml', `${id}.groups.${g}`, name)
}

const seen = new Map()
const KEYS = ['name', 'local_name', 'group', 'shape', 'places', 'facts', 'description', 'search', 'note', 'draft', 'studies', 'at_risk']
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
  if (data.at_risk && !ui[`risk.${category === 'languages' ? 'language.' : ''}${data.at_risk}`]) errors.push(`${file}: at_risk: "${data.at_risk}" has no risk.… text in ui.yaml`)
  if (data.note) localized(file, 'note', data.note)
  for (const [i, f] of (data.facts ?? []).entries()) { localized(file, `facts ${i + 1} label`, f.label); localized(file, `facts ${i + 1} value`, f.value) }
  for (const [i, p] of (data.places ?? []).entries()) {
    localized(file, `places ${i + 1} name`, p.name)
    const [lat, lng] = p.at ?? []
    if (!(Math.abs(lat) <= 90 && Math.abs(lng) <= 180)) errors.push(`${file}: places ${i + 1}: "at" must be [latitude, longitude]`)
  }
  for (const [i, s] of (data.studies ?? []).entries()) if (!s.title || !/^https:\/\//.test(s.url ?? '')) errors.push(`${file}: studies ${i + 1} needs a title and a url that starts with https://`)
  const route = data.shape?.find?.(p => p.route)?.route
  if (route) {
    if (data.shape.length > 1) errors.push(`${file}: an item with a route has no other shape`)
    if (!data.studies?.length) errors.push(`${file}: a route needs studies: that show where it goes`)
    if (!Array.isArray(route) || !route.every(l => Array.isArray(l) && l.length > 1 && l.every(([lat, lng]) => Math.abs(lat) <= 85 && lng >= -180 && lng <= 330))) errors.push(`${file}: route must be lists of [latitude, longitude], at least two in each`)
  }
  if (!Array.isArray(data.shape) || !data.shape.length) { errors.push(`${file}: missing shape`); continue }
  for (const [i, part] of data.shape.entries()) {
    const kinds = SOURCES.filter(s => s in part)
    if (kinds.length !== 1) errors.push(`${file}: shape ${i + 1} needs exactly one of ${SOURCES.join(', ')}`)
    if (!tiers.includes(part.tier)) errors.push(`${file}: shape ${i + 1}: tier must be one of ${tiers.join(', ')}`)
    if (part.cliopatria && (data.shape.length > 1 || !part.cliopatria.name || !(part.cliopatria.step > 0) || !Number.isInteger(part.cliopatria.year))) errors.push(`${file}: cliopatria needs name, step (years between two maps) and year (shown first), and no other shape beside it`)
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

for (const f of fs.readdirSync(path.join(contentDir, 'tours')).filter(f => f.endsWith('.yaml'))) {
  const file = `content/tours/${f}`
  const tour = load(`tours/${f}`)
  localized(file, 'name', tour.name)
  localized(file, 'intro', tour.intro)
  if (!seen.has(tour.cover)) errors.push(`${file}: cover: there is no item "${tour.cover ?? ''}"`)
  if (!tour.steps?.length) errors.push(`${file}: no steps`)
  for (const [i, s] of (tour.steps ?? []).entries()) {
    const where = `step ${i + 1}`
    localized(file, `${where} title`, s.title)
    localized(file, `${where} text`, s.text)
    if (!s.show?.length || s.show.length > 5) errors.push(`${file}: ${where}: show needs one to five items`)
    for (const id of s.show ?? []) if (!seen.has(id)) errors.push(`${file}: ${where}: there is no item "${id}"`)
    if (!(Math.abs(s.at?.[0]) <= 85 && Math.abs(s.at?.[1]) <= 180)) errors.push(`${file}: ${where}: "at" must be [latitude, longitude]`)
    if (!(s.zoom >= 1 && s.zoom <= 14)) errors.push(`${file}: ${where}: zoom must be from 1 to 14`)
  }
}

const ads = load('ads.yaml')
for (const [id, ad] of Object.entries(ads)) {
  const where = `content/ads.yaml: ${id}`
  localized(where, 'title', ad.title)
  if (!/^https:\/\//.test(ad.link ?? '')) errors.push(`${where}: link must start with https://`)
  if (!ad.image || !fs.existsSync(path.join(contentDir, 'ads', ad.image))) errors.push(`${where}: no picture content/ads/${ad.image ?? ''}`)
  else if (!/\.(svg|png|jpe?g|webp|avif|gif)$/i.test(ad.image)) errors.push(`${where}: ${ad.image} is not a picture the site can show (svg, png, jpg, webp, avif, gif)`)
  for (const k of ['from', 'until']) if (ad[k] && !/^\d{4}-\d{2}-\d{2}$/.test(ad[k])) errors.push(`${where}: ${k} must be a date such as 2027-12-31`)
  for (const c of ad.categories ?? []) if (!categories[c]) errors.push(`${where}: "${c}" is not in categories.yaml`)
}

for (const w of warnings) console.warn(`⚠ ${w}`)
for (const e of errors) console.error(`✗ ${e}`)
console.log(`${seen.size} items, ${languages.length} site languages: ${errors.length} errors, ${warnings.length} warnings`)
process.exit(errors.length ? 1 : 0)
