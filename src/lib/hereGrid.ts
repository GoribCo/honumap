// The grid behind "What is here?" (served as /here.json) and the start of the map (/start.json).
import type * as GeoJSON from 'geojson'
import { defaultLang, getItems, readShape } from './content'
import { colOf, ROWS, rowOf, SIZE, type Grid, type Runs } from './grid'

/** The squares that the polygons cover: those with their middle inside, and those that the border passes through. */
function runsOf(polygons: GeoJSON.Position[][][]): Runs {
  const rows = new Map<number, Set<number>>()
  const add = (r: number, c: number) => { if (!rows.has(r)) rows.set(r, new Set()); rows.get(r)!.add(c) }
  for (const rings of polygons) {
    const cuts = new Map<number, number[]>()
    for (const ring of rings) for (let i = 1; i < ring.length; i++) {
      const [x1, y1] = ring[i - 1], [x2, y2] = ring[i]
      add(rowOf(y1), colOf(x1))
      for (let r = rowOf(Math.max(y1, y2)); r <= rowOf(Math.min(y1, y2)); r++) {
        const y = 90 - (r + 0.5) * SIZE
        if (y1 > y === y2 > y) continue
        if (!cuts.has(r)) cuts.set(r, [])
        cuts.get(r)!.push(x1 + ((y - y1) / (y2 - y1)) * (x2 - x1))
      }
    }
    for (const [r, xs] of cuts) {
      xs.sort((a, b) => a - b)
      for (let k = 0; k + 1 < xs.length; k += 2) for (let c = colOf(xs[k]); c <= colOf(xs[k + 1]); c++) add(r, c)
    }
  }
  return toRuns(rows)
}
function toRuns(rows: Map<number, Set<number>>): Runs {
  const out: Runs = []
  for (let r = 0; r < ROWS; r++) {
    if (!rows.has(r)) continue
    const runs: number[] = []
    for (const c of [...rows.get(r)!].sort((a, b) => a - b)) {
      if (runs.length && runs.at(-1) === c - 1) runs[runs.length - 1] = c
      else runs.push(c, c)
    }
    out.push(r, runs.length / 2, ...runs)
  }
  return out
}

/** The squares within about 50 km of the lines of a journey. */
function runsOfLines(lines: GeoJSON.Position[][]): Runs {
  const rows = new Map<number, Set<number>>()
  for (const line of lines) for (let i = 1; i < line.length; i++) {
    const [x1, y1] = line[i - 1], [x2, y2] = line[i]
    if (Math.abs(x2 - x1) > 180) continue // over the date line
    const steps = Math.ceil(Math.max(Math.abs(x2 - x1), Math.abs(y2 - y1)) / SIZE) || 1
    for (let s = 0; s <= steps; s++) for (let r = -2; r <= 2; r++) for (let c = -2; c <= 2; c++) {
      const row = rowOf(y1 + ((y2 - y1) * s) / steps + r * SIZE)
      if (!rows.has(row)) rows.set(row, new Set())
      rows.get(row)!.add(colOf(x1 + ((x2 - x1) * s) / steps + c * SIZE))
    }
  }
  return toRuns(rows)
}

let cache: Grid | undefined
/** Item → the squares of the world that it covers. Built once per build. */
export function getGrid(): Grid {
  if (cache) return cache
  const grid: Grid = {}
  for (const { id } of getItems(defaultLang())) {
    const parts: Record<'main' | 'weak', GeoJSON.Position[][][]> = { main: [], weak: [] }
    for (const { geometry: g, properties } of readShape(id).features)
      parts[properties.tier === 'official' ? 'weak' : 'main'].push(...(g.type === 'Polygon' ? [g.coordinates] : g.type === 'MultiPolygon' ? g.coordinates : []))
    const lines = readShape(id).features.flatMap(f => (f.geometry.type === 'LineString' ? [f.geometry.coordinates.map(([x, y]) => [((x + 540) % 360) - 180, y])] : []))
    const entry = Object.fromEntries(Object.entries(parts).filter(([, p]) => p.length).map(([k, p]) => [k, runsOf(p)]))
    if (lines.length) entry.main = runsOfLines(lines)
    if (Object.keys(entry).length) grid[id] = entry
  }
  return (cache = grid)
}
