// Writes src/assets/zones.json: each time zone of the tz database with the place of its main city, as [latitude, longitude].
// The map starts there when the browser's language gives no hint (see src/lib/start.ts). Old names of a zone, such as
// Asia/Calcutta, point to the same place: browsers still give some of them. The tz database is in the public domain.
//   npm run zones        on macOS or Linux, which have the database in /usr/share/zoneinfo
import crypto from 'crypto'
import fs from 'fs'
import path from 'path'

const DIR = process.env.ZONEINFO ?? '/usr/share/zoneinfo'
const place = (s, deg) => { // ±DDMM[SS] for latitude, ±DDDMM[SS] for longitude
  const d = +s.slice(1, 1 + deg), m = +s.slice(1 + deg, 3 + deg), sec = +(s.slice(3 + deg) || 0)
  return Math.round((s[0] === '-' ? -1 : 1) * (d + m / 60 + sec / 3600) * 100) / 100
}
const zones = {}
for (const line of fs.readFileSync(path.join(DIR, 'zone.tab'), 'utf-8').split('\n')) {
  if (!line || line.startsWith('#')) continue
  const [, at, name] = line.split('\t'), m = at.match(/^([+-]\d+)([+-]\d+)$/)
  zones[name] = [place(m[1], 2), place(m[2], 3)]
}
// Old names are copies of the same file
const hash = f => crypto.createHash('sha1').update(fs.readFileSync(f)).digest('hex')
const byHash = new Map(Object.keys(zones).map(z => [hash(path.join(DIR, z)), z]))
const walk = dir => fs.readdirSync(dir, { withFileTypes: true }).flatMap(d => (d.isDirectory() ? walk(path.join(dir, d.name)) : [path.join(dir, d.name)]))
let old = 0
for (const f of walk(DIR)) {
  const name = path.relative(DIR, f)
  if (zones[name] || !/^[A-Z][A-Za-z_-]+\/[A-Za-z_\/-]+$/.test(name) || /^(posix|right|Etc)\//.test(name)) continue
  const same = byHash.get(hash(f))
  if (same) { zones[name] = zones[same]; old++ }
}
fs.writeFileSync('src/assets/zones.json', JSON.stringify(Object.fromEntries(Object.entries(zones).sort())) + '\n')
console.log(`${Object.keys(zones).length - old} zones and ${old} old names → src/assets/zones.json`)
