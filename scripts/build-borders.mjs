// Writes public/borders.json: the countries of Natural Earth (public domain), for the name of a place in "What is here?".
// { "BD": [[x, y, x, y, …], …], … }: the rings of each country by ISO code, in hundredths of
// a degree. After the first point of a ring, each is given as the step from the one before, which makes the file much smaller.
// Areas that Natural Earth lists as disputed are under "disputed", and the site names no country there.
//   npm run borders
import fs from 'fs'

const NE = 'https://raw.githubusercontent.com/nvkelso/natural-earth-vector/master/geojson'
const features = async name => {
  const res = await fetch(`${NE}/${name}.geojson`)
  if (!res.ok) throw new Error(`${name}: ${res.status}`)
  return (await res.json()).features
}
const [countries, disputed] = await Promise.all([features('ne_50m_admin_0_countries'), features('ne_50m_admin_0_breakaway_disputed_areas')])

const out = {}
const add = (key, g) => {
  for (const ring of (g.type === 'Polygon' ? [g.coordinates] : g.coordinates).flat()) {
    const flat = []
    for (const p of ring) {
      const [x, y] = p.map(n => Math.round(n * 100))
      if (x !== flat.at(-2) || y !== flat.at(-1)) flat.push(x, y)
    }
    if (flat.length >= 8) (out[key] ??= []).push(flat.map((n, i) => (i < 2 ? n : n - flat[i - 2])))
  }
}
for (const f of disputed) add('disputed', f.geometry)
for (const { properties: p, geometry } of countries) {
  if (/^[A-Z]{2}$/.test(p.ISO_A2_EH)) add(p.ISO_A2_EH, geometry)
  else console.log(`no ISO code: ${p.ADMIN}`) // each must be in the disputed areas
}
fs.writeFileSync('public/borders.json', JSON.stringify(out) + '\n')
console.log(`${Object.keys(out).length - 1} countries → public/borders.json, ${Math.round(fs.statSync('public/borders.json').size / 1000)} kB`)
