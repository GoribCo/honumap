// Makes public/shapes/{id}.geojson from the `shape:` part of each item in contents/items/ (its data.yaml).
//   npm run shapes                  only the items that have no shape yet
//   npm run shapes -- bangla tiger  these items again
//   npm run shapes -- --all         every item again
// Large source files are downloaded once into .data/ (not in git). See README → Shapes.
import fs from 'fs'
import path from 'path'
import { execFileSync } from 'child_process'
import mapshaper from 'mapshaper'
import { cellToBoundary, cellsToMultiPolygon, latLngToCell } from 'h3-js'
import { VectorTile } from '@mapbox/vector-tile'
import { PbfReader } from 'pbf'
import { contentDir, itemFiles, root, shapesDir, SOURCES } from './lib.mjs'

const GLOTTO = 'https://raw.githubusercontent.com/Glottography'
const NE = 'https://raw.githubusercontent.com/nvkelso/natural-earth-vector/master/geojson'
const DATA = {
  atlas: `${GLOTTO}/asher2007world/main/cldf/contemporary/features.geojson`,
  official: `${GLOTTO}/wikipedia2024officiallang/main/etc/features.csv`,
  countries: `${NE}/ne_50m_admin_0_countries.geojson`,
  states: `${NE}/ne_10m_admin_1_states_provinces.geojson`,
}

/** Kinds of GBIF records that show where it lives. Left out: FOSSIL_SPECIMEN, and LIVING_SPECIMEN (zoos, gardens, planted trees). */
const RECORDS = ['HUMAN_OBSERVATION', 'MACHINE_OBSERVATION', 'OBSERVATION', 'OCCURRENCE', 'PRESERVED_SPECIMEN', 'MATERIAL_SAMPLE', 'MATERIAL_CITATION']

const get = async url => {
  for (let i = 0; ; i++) {
    const res = await fetch(url).catch(e => ({ ok: false, status: e.message }))
    if (res.ok) return Buffer.from(await res.arrayBuffer())
    // GBIF answers a tile without any records with this error
    if (res.status === 400 && /missing the expected layer/.test(await res.text())) return null
    if (i === 3) throw new Error(`${url}: ${res.status}`)
    await new Promise(r => setTimeout(r, 1500 * (i + 1)))
  }
}
async function cached(url) {
  const file = path.join(root, '.data', url.replace(/^https?:\/\//, '').replace(/[^\w.-]+/g, '_'))
  if (!fs.existsSync(file)) {
    console.log(`  downloading ${url}`)
    const body = await get(url)
    fs.mkdirSync(path.dirname(file), { recursive: true })
    fs.writeFileSync(file, body)
  }
  return fs.readFileSync(file, 'utf-8')
}
const loaded = {}
const features = async name => (loaded[name] ??= JSON.parse(await cached(DATA[name])).features)
const wanted = (values, found, what) => {
  const missing = values.filter(v => !found.has(v))
  if (missing.length) throw new Error(`${what} not found: ${missing.join(', ')}`)
}

const read = {
  /** Areas of the language atlas, by Glottolog code (beng1280) or by the number of the area in the atlas data. */
  async atlas(codes) {
    const found = new Set()
    const all = await features('atlas')
    const list = all.filter(f => [f.properties['cldf:languageReference'], Number(f.properties.id)].some(k => codes.includes(k) && found.add(k)))
    wanted(codes, found, 'atlas area')
    return list
  },
  /** Whole countries where the language is an official one. */
  async official(codes) {
    const countries = new Set((await cached(DATA.official)).split('\n').map(l => l.split(',')).filter(c => codes.includes(c[3])).map(c => c[4]))
    if (!countries.size) throw new Error(`no country has the official language ${codes.join(', ')}`)
    return (await features('countries')).filter(({ properties: p }) => [p.NAME, p.NAME_LONG, p.ADMIN, p.FORMAL_EN, p.BRK_NAME].some(n => countries.has(n)))
  },
  /** Countries (NP) and states (IN-WB), by ISO code. */
  async regions(codes) {
    const found = new Set()
    const pick = (list, key) => list.filter(f => codes.includes(f.properties[key]) && found.add(f.properties[key]))
    const list = [...pick(await features('countries'), 'ISO_A2_EH'), ...pick(await features('states'), 'iso_3166_2')]
    wanted(codes, found, 'region')
    return list
  },
  async url(url) { return JSON.parse(await cached(url)).features },
  /** Lines of a journey through the points of the item, as soft curves. East of 180° the numbers go on: 190, 200, … */
  async route(lines) {
    return lines.map(points => {
      const p = points.map(([lat, lng]) => [lng, lat])
      const at = i => p[Math.max(0, Math.min(p.length - 1, i))]
      const out = []
      for (let i = 0; i < p.length - 1; i++) for (let s = 0; s < 12; s++) { // Catmull-Rom
        const t = s / 12, [a, b, c, d] = [at(i - 1), at(i), at(i + 1), at(i + 2)]
        out.push([0, 1].map(k => +(0.5 * (2 * b[k] + (c[k] - a[k]) * t + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * t * t + (3 * b[k] - a[k] - 3 * c[k] + d[k]) * t ** 3)).toFixed(3)))
      }
      return { type: 'Feature', properties: {}, geometry: { type: 'LineString', coordinates: [...out, at(p.length - 1)] } }
    })
  },
  async file(name) {
    const json = JSON.parse(fs.readFileSync(path.join(contentDir, 'shapes', name), 'utf-8'))
    return json.features ?? [{ type: 'Feature', properties: {}, geometry: json.geometry ?? json }]
  },
  /**
   * Cells with openly licensed sightings in GBIF. GBIF counts them on a fine grid for us, so that a common bird
   * with a million records costs no more than a rare one. `size` is the H3 cell size, from 2 (large) to 5 (small).
   */
  async gbif({ taxon, countries = [], within = [-180, -85, 180, 85], since = 1980, size = 3, min = 1 }) {
    const query = new URLSearchParams([['srs', 'EPSG:4326'], ['bin', 'square'], ['squareSize', size > 4 ? 8 : 16], ...[taxon].flat().map(k => ['taxonKey', k]),
      ['license', 'CC0_1_0'], ['license', 'CC_BY_4_0'], ['hasGeospatialIssue', 'false'], ...RECORDS.map(b => ['basisOfRecord', b]), ['year', `${since},${new Date().getFullYear()}`],
      ...countries.map(c => ['country', c])])
    const z = size > 4 ? 5 : 4
    const deg = 180 / 2 ** z
    const [west, south, east, north] = within
    const tiles = []
    for (let x = 0; x < 2 ** (z + 1); x++) for (let y = 0; y < 2 ** z; y++)
      if (x * deg - 180 < east && (x + 1) * deg - 180 > west && 90 - (y + 1) * deg < north && 90 - y * deg > south) tiles.push([x, y])
    const counts = new Map()
    const one = async ([x, y]) => {
      const tile = await get(`https://api.gbif.org/v2/map/occurrence/adhoc/${z}/${x}/${y}.mvt?${query}`)
      const layer = tile && new VectorTile(new PbfReader(tile)).layers.occurrence
      for (let i = 0; i < (layer?.length ?? 0); i++) {
        const f = layer.feature(i)
        const ring = f.loadGeometry()[0].slice(0, 4)
        const mid = k => ring.reduce((s, p) => s + p[k], 0) / ring.length / layer.extent
        if (mid('x') < 0 || mid('x') >= 1 || mid('y') < 0 || mid('y') >= 1) continue // the edge of the next tile
        const lng = (x + mid('x')) * deg - 180, lat = 90 - (y + mid('y')) * deg
        if (lng < west || lng > east || lat < south || lat > north) continue
        const cell = latLngToCell(lat, lng, size)
        counts.set(cell, (counts.get(cell) ?? 0) + Number(f.properties.total ?? 1))
      }
    }
    while (tiles.length) await Promise.all(tiles.splice(0, 8).map(one))
    // A cell across the date line would be drawn around the whole world
    const cells = [...counts].filter(([, n]) => n >= min).map(([c]) => c)
      .filter(c => { const x = cellToBoundary(c, true).map(p => p[0]); return Math.max(...x) - Math.min(...x) < 180 })
    if (!cells.length) throw new Error(`GBIF has no open records for taxon ${taxon}`)
    return [{ type: 'Feature', properties: {}, geometry: { type: 'MultiPolygon', coordinates: cellsToMultiPolygon(cells, true) } }]
  },
}

const collection = list => JSON.stringify({ type: 'FeatureCollection', features: list.map(f => ({ type: 'Feature', properties: {}, geometry: f.geometry })) })

/**
 * The borders of one state through time, with every change in the year that Cliopatria gives. Each part of the state is
 * stored once: true `from` a year and until before the year `to`. `also` adds a part that Cliopatria lists as a state of
 * its own, before the year `until`. `first` and `last` cut off years, because Cliopatria rounds some ends to its next map.
 */
async function buildTimes(item, { name, also, first = -Infinity, last = Infinity, detail = 4000 }) {
  const file = path.join(root, '.data/cliopatria/cliopatria.geojson')
  if (!fs.existsSync(file)) {
    console.log('  downloading Cliopatria')
    fs.mkdirSync(path.dirname(file), { recursive: true })
    fs.writeFileSync(`${file}.zip`, await get('https://raw.githubusercontent.com/Seshat-Global-History-Databank/cliopatria/main/cliopatria.geojson.zip'))
    execFileSync('unzip', ['-oq', `${file}.zip`, '-d', path.dirname(file)])
  }
  loaded.cliopatria ??= JSON.parse(fs.readFileSync(file, 'utf-8')).features
  const rowsOf = n => loaded.cliopatria.filter(f => f.properties.Name === n && f.properties.Area >= 1)
  const rows = rowsOf(name), more = also ? rowsOf(also.name) : []
  if (!rows.length) throw new Error(`Cliopatria has no state named "${name}"`)
  const find = (list, t) => list.find(r => r.properties.FromYear <= t && r.properties.ToYear >= t)
  const years = [...new Set([first, also?.until, ...[...rows, ...more].flatMap(r => [r.properties.FromYear, r.properties.ToYear + 1])])]
    .filter(t => Number.isFinite(t) && t >= first && t <= last).sort((a, b) => a - b)
  const times = years.flatMap((from, i) => {
    const row = find(rows, from)
    return row ? [{ from, to: years[i + 1] ?? last + 1, list: [row, from < (also?.until ?? 0) && find(more, from)].filter(Boolean) }] : []
  })
  // A gap of a few years is a gap in the data, not the end of the state
  times.forEach((t, i) => { const next = times[i + 1]; if (next && next.from - t.to <= 5) t.to = next.from })
  const input = Object.fromEntries(times.map((t, i) => [`t${i}.json`, collection(t.list)]))
  const steps = times.map((_, i) => `-i t${i}.json name=t${i} -simplify interval=${detail} keep-shapes -clean -dissolve2 -o t${i}.out.json format=geojson precision=0.01`).join(' ')
  const out = await mapshaper.applyCommands(steps, input)
  // The same part in years that follow each other becomes one part with a longer time
  const parts = new Map(), done = []
  times.forEach((t, i) => {
    const { geometries, features } = JSON.parse(out[`t${i}.out.json`])
    for (const g of geometries ?? features.map(f => f.geometry)) for (const polygon of g.type === 'Polygon' ? [g.coordinates] : g.coordinates) {
      const key = JSON.stringify(polygon), part = parts.get(key)
      if (part?.to === t.from) part.to = t.to
      else { const fresh = { from: t.from, to: t.to, polygon }; parts.set(key, fresh); done.push(fresh) }
    }
  })
  const groups = Map.groupBy(done, p => `${p.from} ${p.to}`)
  const features = [...groups.values()].map(g => ({ type: 'Feature', properties: { tier: item.data.shape[0].tier, from: g[0].from, to: g[0].to }, geometry: { type: 'MultiPolygon', coordinates: g.map(p => p.polygon) } }))
  const text = JSON.stringify({ type: 'FeatureCollection', features })
  fs.writeFileSync(path.join(shapesDir, `${item.id}.geojson`), text)
  return Math.round(text.length / 1024)
}

async function build(item) {
  if (item.data.shape[0].cliopatria) return buildTimes(item, item.data.shape[0].cliopatria)
  if (item.data.shape[0].route) {
    const features = (await read.route(item.data.shape[0].route)).map(f => ({ ...f, properties: { tier: item.data.shape[0].tier } }))
    const text = JSON.stringify({ type: 'FeatureCollection', features })
    fs.writeFileSync(path.join(shapesDir, `${item.id}.geojson`), text)
    return Math.round(text.length / 1024)
  }
  const input = {}
  const layers = []
  for (const [i, part] of item.data.shape.entries()) {
    const source = SOURCES.find(s => s in part)
    const list = await read[source](part[source])
    input[`part${i}.json`] = collection(list)
    // `without:` takes whole countries away, where the source is wrong
    if (part.without) input[`without${i}.json`] = collection(await read.regions(part.without))
    const without = part.without ? `-erase without${i}.json` : ''
    // Less detail than the source has: enough down to the zoom level of a district
    const detail = source === 'gbif' ? '' : `-simplify interval=${part.detail ?? 1500} keep-shapes -clean`
    // Where two parts overlap, the first one wins, so that their colours do not add up
    const cut = layers.map(l => `-erase target=part${i} ${l}`).join(' ')
    layers.push(`part${i}`)
    input[i] = `-i part${i}.json name=part${i} ${without} ${detail} -dissolve2 ${cut} -each 'tier="${part.tier}"'`
  }
  const steps = layers.map((_, i) => { const s = input[i]; delete input[i]; return s }).join(' ')
  const merge = layers.length > 1 ? `-merge-layers target=${layers.join(',')} force` : ''
  const out = await mapshaper.applyCommands(`${steps} ${merge} -o out.json format=geojson precision=0.001`, input)
  const json = JSON.parse(out['out.json'])
  const result = { type: 'FeatureCollection', features: (json.features ?? []).filter(f => f.geometry) }
  if (!result.features.length) throw new Error('the shape is empty')
  fs.mkdirSync(shapesDir, { recursive: true })
  const text = JSON.stringify(result)
  fs.writeFileSync(path.join(shapesDir, `${item.id}.geojson`), text)
  return Math.round(text.length / 1024)
}

const args = process.argv.slice(2)
const items = itemFiles()
const unknown = args.filter(a => a !== '--all' && !items.some(i => i.id === a))
if (unknown.length) { console.error(`No item named ${unknown.join(', ')} in contents/items/`); process.exit(1) }
const todo = items.filter(i => args.includes('--all') || (args.length ? args.includes(i.id) : !fs.existsSync(path.join(shapesDir, `${i.id}.geojson`))))
if (!todo.length) console.log('Every item has its shape. To make one again: npm run shapes -- {id}')
let failed = 0
for (const item of todo) {
  try { console.log(`✓ ${item.id}: ${await build(item)} KB`) } catch (e) { failed++; console.error(`✗ ${item.file}: ${e.message}`) }
}
process.exit(failed ? 1 : 0)
