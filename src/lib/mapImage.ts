import type * as GeoJSON from 'geojson'
import fs from 'fs'
import path from 'path'
import * as hb from 'harfbuzzjs'
import sharp from 'sharp'
import { defaultLang, getItems, getSite, readShape } from './content'
import { COLORS, type Bounds } from './types'

// Pictures of the map (1200×630), drawn once at build time: for the item pages and for shared links.
// Text is shaped with HarfBuzz and drawn as paths, because other ways break Bangla letters. From gorib.tech.
const W = 1200, H = 630

const file = (...p: string[]) => fs.readFileSync(path.join(process.cwd(), ...p))
const face = new hb.Face(new hb.Blob(new Uint8Array(file('src/assets/fonts/HindSiliguri-Bold.ttf'))))
const font = new hb.Font(face)

function word(text: string) {
  const buffer = new hb.Buffer()
  buffer.addText(text)
  buffer.guessSegmentProperties()
  hb.shape(font, buffer)
  const pos = buffer.getGlyphPositions()
  let x = 0
  const svg = buffer.getGlyphInfos().map((g, i) => {
    const p = pos[i]
    const d = `<path transform="translate(${x + p.xOffset} ${p.yOffset})" d="${font.glyphToPath(g.codepoint)}"/>`
    x += p.xAdvance
    return d
  }).join('')
  return { svg, width: x }
}
/** One line of text, made smaller when it is wider than `max`. */
function line(text: string, size: number, x: number, y: number, max: number) {
  let width = 0
  const svg = text.split(' ').map(word).map(w => { const s = `<g transform="translate(${width} 0)">${w.svg}</g>`; width += w.width + 240; return s }).join('')
  const k = Math.min(size / face.upem, max / width)
  return `<g transform="translate(${x} ${y}) scale(${k} ${-k})">${svg}</g>`
}

type Shape = { geometry: GeoJSON.Geometry }
/** Web Mercator, as on the real map, in degrees. */
const lat = (y: number) => (Math.log(Math.tan(Math.PI / 4 + (Math.max(-84, Math.min(84, y)) * Math.PI) / 360)) * 180) / Math.PI
const outline = ({ geometry: g }: Shape) => (g.type === 'Polygon' ? [g.coordinates] : g.type === 'MultiPolygon' ? g.coordinates : [])
  .map(poly => poly.map(ring => `M${ring.map(([x, y]) => `${x.toFixed(2)} ${(-lat(y)).toFixed(2)}`).join('L')}Z`).join('')).join('')

let land = ''
function mapSvg([w, s, e, n]: Bounds, shapes: { d: string; opacity: number }[], offset = 0) {
  land ||= (JSON.parse(file('src/assets/countries.json').toString()).geometries as GeoJSON.Geometry[]).map(geometry => outline({ geometry })).join('')
  const top = lat(Math.min(n, 80)), bottom = lat(Math.max(s, -80))
  const free = H - offset
  const span = Math.min(360, Math.max(12, (e - w) * 1.25, ((top - bottom) * 1.25 * W) / free))
  const k = W / span
  const x = span === 360 ? 180 * k : W / 2 - ((w + e) / 2) * k
  const y = offset + free / 2 + ((top + bottom) / 2) * k
  return `<rect width="${W}" height="${H}" fill="#dce6e6"/><g transform="translate(${x} ${y}) scale(${k})" stroke-linejoin="round"><path d="${land}" fill="#fafbfa" stroke="#b9c4c0" stroke-width="${0.9 / k}"/>${
    shapes.map(p => `<path d="${p.d}" fill="${COLORS[0]}" fill-opacity="${p.opacity}" stroke="${COLORS[0]}" stroke-opacity="${p.opacity + 0.2}" stroke-width="${1.2 / k}"/>`).join('')}</g>`
}

const render = (body: string) => sharp(Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}">${body}</svg>`), { unlimited: true })
const image = (data: Buffer, type: string) => new Response(new Uint8Array(data), { headers: { 'Content-Type': type } })
/** PNG for shared links: not every app shows WebP there. */
const png = async (body: string) => image(await render(body).png({ palette: true }).toBuffer(), 'image/png')

const shapesOf = (id: string) => readShape(id).features.map(f => ({ d: outline(f), opacity: f.properties.tier === 'official' ? 0.25 : 0.62 }))
const logo = (x: number, y: number, size: number) => `<svg x="${x}" y="${y}" width="${size}" height="${size}" viewBox="0 0 64 64">${file('public/logo.svg').toString().replace(/^<svg[^>]*>|<\/svg>\s*$/g, '')}</svg>`

/** The map alone, for the item pages. */
export function itemPicture(id: string) {
  const item = getItems(defaultLang()).find(i => i.id === id)!
  return render(mapSvg(item.bounds, shapesOf(id))).webp({ quality: 78 }).toBuffer().then(b => image(b, 'image/webp'))
}
/** The map with the name of the item on top, for shared links. */
export function itemCard(id: string, lang: string) {
  const item = getItems(lang).find(i => i.id === id)!
  return png(`${mapSvg(item.bounds, shapesOf(id), 130)}<rect width="${W}" height="130" fill="#0b6b50"/>${logo(40, 21, 88)}<g fill="#fff">${line(item.name, 60, 152, 85, 720)}${line(getSite(lang).name, 34, 985, 78, 175)}</g>`)
}
export function siteCard(lang: string) {
  const site = getSite(lang)
  return png(`${mapSvg([-150, -50, 170, 75], [])}<rect y="390" width="${W}" height="240" fill="#0b6b50"/>${logo(60, 415, 190)}<g fill="#fff">${line(site.name, 96, 290, 515, 800)}${line(site.tagline, 40, 292, 580, 850)}</g>`)
}
