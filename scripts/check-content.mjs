// Checks contents/ before a build. Errors stop the build; warnings are printed only.
// Run: npm run check   (also runs by itself before npm run build)
import fs from 'fs'
import path from 'path'
import { contentDir, itemFiles, readYaml, root, shapesDir, SOURCES, subdirs, unit } from './lib.mjs'
import { textFiles } from '../src/lib/units.mjs'

const errors = []
const warnings = []
const load = name => {
  try { return readYaml(path.join(contentDir, name)) ?? {} } catch (e) { errors.push(`contents/${name}: ${e.message}`); return {} }
}
const site = load('site/data.yaml')
const languages = Object.keys(site.languages ?? {})
/** Translations older than the text of the first language, by language. */
const behind = new Map(languages.map(l => [l, []]))
/** A folder: data.yaml and one file per language. Only site languages may have a file. */
const folder = name => {
  const dir = path.join(contentDir, name)
  if (!fs.existsSync(dir)) { errors.push(`contents/${name}/ is missing`); return {} }
  for (const l of textFiles(dir)) if (!languages.includes(l)) errors.push(`contents/${name}/${l}.yaml: "${l}" is not a site language (see languages: in contents/site/data.yaml)`)
  for (const f of fs.readdirSync(dir)) if (/\.yml$/.test(f)) errors.push(`contents/${name}/${f}: name it .yaml`)
  versions(name, dir)
  try { return unit(name) } catch (e) { errors.push(e.message.replace(contentDir, 'contents')); return {} }
}
const categories = folder('categories'), sources = load('sources.yaml'), ui = folder('ui')
folder('ads')
const tiers = Object.keys(ui).filter(k => k.startsWith('tier.')).map(k => k.slice(5))
if (!languages.length) errors.push('contents/site.yaml: no languages')

/** A text must be there in the first site language; in the others it is shown in the first one until it is written. */
const localized = (file, name, v) => {
  const dir = file.endsWith('/') ? file : `${file}: `
  if (!v || typeof v !== 'object') return errors.push(`${dir}${languages[0]}.yaml needs ${name}:`)
  for (const k of Object.keys(v)) if (!languages.includes(k)) errors.push(`${file}: ${name} has "${k}", which is not a site language`)
  for (const l of languages) if (!v[l]) l === languages[0] ? errors.push(`${dir}${l}.yaml has no ${name}:`) : missing.set(`${dir}${l}.yaml`, [...(missing.get(`${dir}${l}.yaml`) ?? []), name])
}
/** The first language's file has a version; each translation says which version it follows. Older ones are out of date. */
function versions(name, dir) {
  const version = l => { try { return readYaml(path.join(dir, `${l}.yaml`))?.version } catch { return undefined } }
  const [first, ...others] = languages
  if (!fs.existsSync(path.join(dir, `${first}.yaml`))) return
  const v = version(first)
  if (!Number.isInteger(v) || v < 1) return errors.push(`contents/${name}/${first}.yaml: the first line must be "version: 1" (a whole number, raised when the meaning of a text changes)`)
  for (const l of others.filter(l => fs.existsSync(path.join(dir, `${l}.yaml`)))) {
    const w = version(l), file = `contents/${name}/${l}.yaml`
    if (!Number.isInteger(w)) warnings.push(`${file}: needs "version: …", the version of ${first}.yaml it was translated from (now ${v})`)
    else if (w > v) errors.push(`${file}: version ${w} is higher than in ${first}.yaml (${v})`)
    else if (w < v) behind.get(l).push(`${file} follows version ${w} of ${first}.yaml, which is now ${v}`)
  }
}
/** Texts not translated yet, by file. They show in the first language, so they are warnings only. */
const missing = new Map()
for (const [id, s] of Object.entries(load('sounds.yaml'))) {
  if (!fs.existsSync(path.join(contentDir, 'items/languages', id))) errors.push(`contents/sounds.yaml: ${id} is not a language`)
  if (!s.file || !s.says) errors.push(`contents/sounds.yaml: ${id} needs file: and says:`)
  if (s.means) errors.push(`contents/sounds.yaml: ${id}: what the word means goes in contents/items/languages/${id}/{language}.yaml, as sound_means:`)
  if (!s.author || !fs.existsSync(path.join(root, 'public/sounds', `${id}.mp3`))) warnings.push(`contents/sounds.yaml: ${id} has no recording yet, run npm run sounds`)
}
for (const [k, v] of Object.entries(ui)) localized('contents/ui/', k, v)
for (const [id, c] of Object.entries(categories)) {
  localized('contents/categories/', `${id}: name`, c.name)
  for (const [g, name] of Object.entries(c.groups ?? {})) localized('contents/categories/', `${id}: groups: ${g}`, name)
}

const about = folder('site')
for (const k of ['tagline', 'title', 'description', 'intro']) localized('contents/site/', k, about[k])
for (const [i, f] of (about.features ?? []).entries()) localized('contents/site/', `features ${i + 1}: text`, f.text)
if (site.google_verification && !/^[\w-]+$/.test(site.google_verification)) errors.push('contents/site/data.yaml: google_verification: put only what stands in content="…" here, not the whole tag')

const seen = new Map()
/** Language code → the language that has it, for the start of the map. */
const codes = new Map()
const KEYS = ['name', 'local_name', 'group', 'shape', 'places', 'facts', 'description', 'search', 'note', 'draft', 'studies', 'at_risk', 'sound_means', 'codes']
for (const { id, category, file, data, error } of itemFiles()) {
  if (error) { errors.push(error.replace(contentDir, 'contents')); continue }
  folder(file.slice('contents/'.length, -1))
  if (!/^[a-z0-9-]+$/.test(id)) errors.push(`${file}: the folder name may only have a-z, 0-9 and "-", because it is in the address of the page`)
  if (seen.has(id)) errors.push(`${file}: ${seen.get(id)} has the same folder name; names must differ across all categories`)
  seen.set(id, file)
  for (const k of Object.keys(data)) if (!KEYS.includes(k)) errors.push(`${file}: unknown line "${k}:" in data.yaml or a language file (known: ${KEYS.join(', ')})`)
  if (!categories[category]) errors.push(`${file}data.yaml: the folder "${category}" is not in contents/categories/data.yaml`)
  const groups = Object.keys(categories[category]?.groups ?? {})
  if (data.group ? !groups.includes(data.group) : groups.length) errors.push(`${file}data.yaml: group must be one of ${groups.join(', ') || '(none)'} (got "${data.group ?? ''}")`)
  localized(file, 'name', data.name)
  localized(file, 'description', data.description)
  if (data.at_risk && !ui[`risk.${category === 'languages' ? 'language.' : ''}${data.at_risk}`]) errors.push(`${file}data.yaml: at_risk: "${data.at_risk}" has no risk.… text in contents/ui/`)
  if (data.codes !== undefined) {
    if (category !== 'languages') errors.push(`${file}data.yaml: codes: is only for languages`)
    else if (!Array.isArray(data.codes) || !data.codes.every(c => typeof c === 'string' && /^[a-z]{2,3}$/.test(c))) errors.push(`${file}data.yaml: codes: must be a list of language codes such as [de] or [bn]: two or three small letters (ISO 639)`)
    else for (const c of data.codes) { if (codes.has(c)) errors.push(`${file}data.yaml: the code "${c}" is also in ${codes.get(c)}`); codes.set(c, file) }
  }
  if (data.note) localized(file, 'note', data.note)
  if (data.sound_means) localized(file, 'sound_means', data.sound_means)
  for (const [i, f] of (data.facts ?? []).entries()) { localized(file, `facts ${i + 1} label`, f.label); localized(file, `facts ${i + 1} value`, f.value) }
  for (const [i, p] of (data.places ?? []).entries()) {
    localized(file, `places ${i + 1} name`, p.name)
    const [lat, lng] = p.at ?? []
    if (!(Math.abs(lat) <= 90 && Math.abs(lng) <= 180)) errors.push(`${file}data.yaml: places ${i + 1}: "at" must be [latitude, longitude]`)
  }
  for (const [i, s] of (data.studies ?? []).entries()) if (!s.title || !/^https:\/\//.test(s.url ?? '')) errors.push(`${file}data.yaml: studies ${i + 1} needs a title and a url that starts with https://`)
  const route = data.shape?.find?.(p => p.route)?.route
  if (route) {
    if (data.shape.length > 1) errors.push(`${file}data.yaml: an item with a route has no other shape`)
    if (!data.studies?.length) errors.push(`${file}data.yaml: a route needs studies: that show where it goes`)
    if (!Array.isArray(route) || !route.every(l => Array.isArray(l) && l.length > 1 && l.every(([lat, lng]) => Math.abs(lat) <= 85 && lng >= -180 && lng <= 330))) errors.push(`${file}data.yaml: route must be lists of [latitude, longitude], at least two in each`)
  }
  if (!Array.isArray(data.shape) || !data.shape.length) { errors.push(`${file}data.yaml: missing shape`); continue }
  for (const [i, part] of data.shape.entries()) {
    const kinds = SOURCES.filter(s => s in part)
    if (kinds.length !== 1) errors.push(`${file}data.yaml: shape ${i + 1} needs exactly one of ${SOURCES.join(', ')}`)
    if (part.without && !(Array.isArray(part.without) && part.without.length && part.without.every(c => typeof c === 'string'))) errors.push(`${file}data.yaml: shape ${i + 1}: without needs a list of ISO codes, such as [HT, "NO"]`)
    if (!tiers.includes(part.tier)) errors.push(`${file}data.yaml: shape ${i + 1}: tier must be one of ${tiers.join(', ')}`)
    if (part.cliopatria && (data.shape.length > 1 || !part.cliopatria.name || !Number.isInteger(part.cliopatria.year) || part.cliopatria.year < (part.cliopatria.first ?? -Infinity) || part.cliopatria.year > (part.cliopatria.last ?? Infinity))) errors.push(`${file}data.yaml: cliopatria needs name and year (shown first, not before first: or after last:), and no other shape beside it`)
    const source = part.source ?? kinds[0]
    if (!sources[source]) errors.push(`${file}data.yaml: shape ${i + 1}: source "${source}" is not in sources.yaml`)
  }
  const shape = path.join(shapesDir, `${id}.geojson`)
  if (!fs.existsSync(shape)) { if (!data.draft) errors.push(`${file}data.yaml: no map shape yet. Run: npm run shapes`) }
  else if (fs.statSync(shape).size > 1_500_000) warnings.push(`public/shapes/${id}.geojson is larger than 1.5 MB and slow on phones; raise "detail" in ${file}`)
}
for (const [c, { cover }] of Object.entries(categories)) if (cover && !seen.get(cover)?.includes(`/${c}/`)) errors.push(`contents/categories/data.yaml: ${c}: cover: there is no item "${cover}" in this type`)
for (const id of site.start ?? []) if (!seen.has(id)) errors.push(`contents/site/data.yaml: start: there is no item "${id}"`)

for (const [id, s] of Object.entries(sources)) for (const k of ['name', 'url', 'license', 'license_url'])
  if (!s[k]) errors.push(`contents/sources.yaml: ${id}: missing ${k}`)
for (const f of subdirs(path.join(contentDir, 'pages'))) {
  const page = folder(`pages/${f}`), file = `contents/pages/${f}/`
  localized(file, 'title', page.title)
  localized(file, 'description', page.description)
  for (const [i, s] of (page.sections ?? []).entries()) {
    localized(file, `sections ${i + 1}: text`, s.text)
    if (s.when && !['google-ads', 'own-ads', 'no-ads'].includes(s.when)) errors.push(`${file}data.yaml: sections ${i + 1}: when must be google-ads, own-ads or no-ads`)
  }
}

for (const f of subdirs(path.join(contentDir, 'tours'))) {
  const file = `contents/tours/${f}/`
  const tour = folder(`tours/${f}`)
  localized(file, 'name', tour.name)
  localized(file, 'intro', tour.intro)
  if (!seen.has(tour.cover)) errors.push(`${file}data.yaml: cover: there is no item "${tour.cover ?? ''}"`)
  if (!tour.steps?.length) errors.push(`${file}data.yaml: no steps`)
  for (const [i, s] of (tour.steps ?? []).entries()) {
    const where = `step ${i + 1}`
    localized(file, `steps ${i + 1}: title`, s.title)
    localized(file, `steps ${i + 1}: text`, s.text)
    if (!s.show?.length || s.show.length > 5) errors.push(`${file}data.yaml: ${where}: show needs one to five items`)
    for (const id of s.show ?? []) if (!seen.has(id)) errors.push(`${file}data.yaml: ${where}: there is no item "${id}"`)
    if (!(Math.abs(s.at?.[0]) <= 85 && Math.abs(s.at?.[1]) <= 180)) errors.push(`${file}data.yaml: ${where}: "at" must be [latitude, longitude]`)
    if (!(s.zoom >= 1 && s.zoom <= 14)) errors.push(`${file}data.yaml: ${where}: zoom must be from 1 to 14`)
  }
}

const ads = unit('ads')
for (const [id, ad] of Object.entries(ads)) {
  const where = `contents/ads/data.yaml: ${id}`
  localized('contents/ads/', `${id}: title`, ad.title)
  if (!/^https:\/\//.test(ad.link ?? '')) errors.push(`${where}: link must start with https://`)
  if (!ad.image || !fs.existsSync(path.join(contentDir, 'ads', ad.image))) errors.push(`${where}: no picture contents/ads/${ad.image ?? ''}`)
  else if (!/\.(svg|png|jpe?g|webp|avif|gif)$/i.test(ad.image)) errors.push(`${where}: ${ad.image} is not a picture the site can show (svg, png, jpg, webp, avif, gif)`)
  for (const k of ['from', 'until']) if (ad[k] && !/^\d{4}-\d{2}-\d{2}$/.test(ad[k])) errors.push(`${where}: ${k} must be a date such as 2027-12-31`)
  for (const c of ad.categories ?? []) if (!categories[c]) errors.push(`${where}: "${c}" is not in contents/categories/data.yaml`)
}

for (const l of languages.slice(1)) {
  for (const b of behind.get(l)) warnings.push(`${b}: check the translation, then raise its version`)
  const files = [...missing].filter(([f]) => f.endsWith(`/${l}.yaml`))
  const absent = files.filter(([f]) => !fs.existsSync(path.join(root, f.replace(/: $/, ''))))
  if (absent.length > 5) warnings.push(`${l}: ${absent.length} files are not written yet, such as ${absent[0][0]}; their texts show in ${languages[0]}`)
  for (const [f, names] of absent.length > 5 ? files.filter(x => !absent.includes(x)) : files)
    warnings.push(`${f} has no ${names.length > 3 ? `${names.slice(0, 3).join(', ')} and ${names.length - 3} more` : names.join(', ')}`)
}
for (const w of warnings) console.warn(`⚠ ${w}`)
for (const e of errors) console.error(`✗ ${e}`)
console.log(`${seen.size} items, ${languages.length} site languages: ${errors.length} errors, ${warnings.length} warnings`)
process.exit(errors.length ? 1 : 0)
