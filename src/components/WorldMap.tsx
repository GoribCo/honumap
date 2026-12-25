'use client'

import type * as GeoJSON from 'geojson'
import 'maplibre-gl/dist/maplibre-gl.css'
import { useEffect, useRef, useState } from 'react'
import type { GeoJSONSource, Map as GLMap, Marker, Popup } from 'maplibre-gl'
import config from '@/config'
import { asset } from '@/lib/url'
import type { Bounds, Item } from '@/lib/types'
import { useMapView } from '@/lib/mapView'

export interface Camera { center: [lng: number, lat: number]; zoom: number }
export interface MapHandle { zoomBy: (d: number) => void; fit: (b: Bounds) => void; goTo: (at: [number, number], zoom: number) => void; picture: () => Promise<HTMLCanvasElement> }
export interface Shown { item: Item; color: string }

/** Weaker colour for a weaker statement, such as "official language of the whole country". */
const OPACITY = ['match', ['get', 'tier'], 'official', 0.2, 0.5]

const isDark = () => document.documentElement.classList.contains('dark')
const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches

/** Space that the bars and the panel cover, so that an area lands in the free part of the map. */
const padding = () => (innerWidth < 768 ? { top: 130, bottom: Math.round(innerHeight * 0.38), left: 24, right: 24 } : { top: 90, bottom: 60, left: innerWidth < 1024 ? 350 : 400, right: 70 })

const inYear = (year: number | null) => ['all', ['<=', ['get', 'from'], year ?? 0], ['>', ['get', 'to'], year ?? 0]] as never

/** The point after a part (0 to 1) of a line. */
function along(line: GeoJSON.Position[], part: number): GeoJSON.Position {
  const lengths = line.slice(1).map((p, i) => Math.hypot(p[0] - line[i][0], p[1] - line[i][1]))
  let left = part * lengths.reduce((a, b) => a + b, 0)
  const i = Math.max(0, lengths.findIndex(l => { if (left <= l) return true; left -= l; return false }))
  const k = lengths[i] ? left / lengths[i] : 0
  return [0, 1].map(n => line[i][n] + (line[i + 1][n] - line[i][n]) * k)
}
/** An arrowhead that points right, for journeys. */
function arrow(color: string) {
  const c = document.createElement('canvas')
  c.width = c.height = 44
  const g = c.getContext('2d')!
  g.moveTo(9, 7); g.lineTo(37, 22); g.lineTo(9, 37); g.lineTo(16, 22); g.closePath()
  g.strokeStyle = '#fff'; g.lineWidth = 7; g.lineJoin = 'round'; g.stroke()
  g.fillStyle = color; g.fill()
  return g.getImageData(0, 0, 44, 44)
}

/** How far a place may be from the middle of a town to be "near" it, in km. */
const REACH: Record<string, number> = { city: 30, town: 15, village: 6 }
/** The nearest town to a place, among those that the base map has loaded. */
function townAt(m: GLMap, [lng, lat]: [number, number], lang: string) {
  let best = '', least = Infinity
  for (const { properties: p, geometry: g } of m.getSource('openmaptiles') ? m.querySourceFeatures('openmaptiles', { sourceLayer: 'place' }) : []) {
    if (g.type !== 'Point' || !(p.class in REACH)) continue
    const x = ((g.coordinates[0] - lng + 540) % 360) - 180
    const km = 111.2 * Math.hypot(x * Math.cos((lat * Math.PI) / 180), g.coordinates[1] - lat)
    if (km <= REACH[p.class] && km < least) { least = km; best = p[`name:${lang}`] ?? p.name_en ?? p['name:latin'] ?? p.name ?? '' }
  }
  return best
}

const middle = (): [number, number] => { const p = padding(); return [(p.left - p.right) / 2, (p.top - p.bottom) / 2] }

export default function WorldMap({ shown, start, label, hereText, here, year, framed, onReady, onMove, onPick, onHere, onNear, onFail, onBusy, onBroken }: {
  shown: Shown[]; start: Camera | null; label: string; hereText: string
  here: [lng: number, lat: number] | null // the place of "What is here?"
  year: number | null // for shapes whose borders change
  framed?: boolean // on another website: scrolling the page must not zoom the map
  onHere: (at: [lng: number, lat: number]) => void
  onNear: (town: string) => void // the town next to `here`, or ''
  onReady: (h: MapHandle) => void; onMove: (c: Camera) => void; onPick: (id: string) => void
  onFail: (item: Item) => void; onBusy: (busy: boolean) => void; onBroken: () => void
}) {
  const box = useRef<HTMLDivElement>(null)
  const map = useRef<GLMap>(null)
  const popup = useRef<Popup>(null)
  const marker = useRef<Marker>(null)
  const MarkerClass = useRef<typeof Marker>(null)
  const shapes = useRef(new Map<string, GeoJSON.FeatureCollection>())
  const [styled, setStyled] = useState(0) // goes up whenever a base map has loaded, because its style drops our layers
  const view = useMapView()
  // The newest props, for the listeners of the map
  const now = useRef({ shown, onMove, onPick, onHere, onFail, onBusy, view, hereText, year })
  useEffect(() => { now.current = { shown, onMove, onPick, onHere, onFail, onBusy, view, hereText, year } })

  useEffect(() => {
    let gone = false
    let watch: MutationObserver | undefined
    import('maplibre-gl').then(gl => {
      if (gone || !box.current) return
      gl.setWorkerUrl(new URL(asset('/maplibre/maplibre-gl-worker.mjs'), location.href).href)
      let m: GLMap
      try {
        m = new gl.Map({
          container: box.current, style: isDark() ? config.map.dark : config.map.light, minZoom: 1, maxZoom: 14,
          ...(start ?? { center: [40, 22], zoom: innerWidth < 768 ? 1 : 2 }), attributionControl: false, cooperativeGestures: !!framed, dragRotate: false, pitchWithRotate: false,
        })
      } catch { return onBroken() } // no WebGL
      map.current = m
      MarkerClass.current = gl.Marker
      if (process.env.NODE_ENV !== 'production') Object.assign(window, { map: m })
      m.getCanvas().setAttribute('aria-label', label)
      m.touchZoomRotate.disableRotation()
      m.addControl(new gl.AttributionControl({ compact: true }), 'bottom-right')
      m.addControl(new gl.ScaleControl({}), 'bottom-right')

      let dark = isDark()
      watch = new MutationObserver(() => {
        if (isDark() === dark) return
        dark = isDark()
        m.setStyle(dark ? config.map.dark : config.map.light, { diff: false })
      })
      watch.observe(document.documentElement, { attributeFilter: ['class'] })

      m.on('style.load', () => {
        // One name for each place; the style would also print the name in the local script
        for (const l of m.getStyle().layers)
          if (l.type === 'symbol' && JSON.stringify(l.layout?.['text-field'] ?? '').includes('name')) {
            m.setLayoutProperty(l.id, 'text-field', ['coalesce', ['get', 'name_en'], ['get', 'name:latin'], ['get', 'name']])
            if (dark) m.setPaintProperty(l.id, 'text-color', '#c5d0cc') // the names of the dark style are hard to read
          }
        m.setProjection({ type: now.current.view === 'globe' ? 'globe' : 'mercator' })
        setStyled(n => n + 1)
      })
      m.on('moveend', () => { const c = m.getCenter().wrap(); now.current.onMove({ center: [c.lng, c.lat], zoom: m.getZoom() }) })

      const layersAt = (p: { x: number; y: number }) => {
        const layers = now.current.shown.flatMap(s => [`fill-${s.item.id}`, `pin-${s.item.id}`, `arrow-${s.item.id}`, `line-${s.item.id}`]).filter(id => m.getLayer(id))
        return layers.length ? m.queryRenderedFeatures([[p.x - 5, p.y - 5], [p.x + 5, p.y + 5]], { layers }) : []
      }
      m.on('mousemove', e => { m.getCanvas().style.cursor = layersAt(e.point).length ? 'pointer' : '' })
      m.on('click', e => {
        popup.current?.remove()
        const hits = layersAt(e.point)
        const at = e.lngLat.wrap()
        const askHere = () => now.current.onHere([at.lng, at.lat])
        if (!hits.length) return askHere()
        const ids = [...new Set(hits.map(h => h.layer.id.replace(/^(fill|pin|arrow|line)-/, '')))]
        const list = document.createElement('ul')
        for (const id of ids) {
          const s = now.current.shown.find(x => x.item.id === id)
          if (!s) continue
          const li = document.createElement('li')
          li.style.cssText = 'display:flex;align-items:center;gap:.5rem;font-size:1rem'
          const dot = document.createElement('span')
          dot.style.cssText = `width:.75rem;height:.75rem;border-radius:50%;background:${s.color}`
          const pin = hits.find(h => h.layer.id === `pin-${id}`)
          li.append(dot, pin ? `${pin.properties.name} (${s.item.name})` : s.item.name)
          list.append(li)
        }
        const more = document.createElement('button')
        more.type = 'button'
        more.textContent = now.current.hereText
        more.className = 'link'
        more.style.cssText = 'min-height:2.25rem;font-size:1rem;font-weight:700'
        more.onclick = () => { popup.current?.remove(); askHere() }
        const body = document.createElement('div')
        body.append(list, more)
        popup.current = new gl.Popup({ closeButton: false, maxWidth: '18rem' }).setLngLat(e.lngLat).setDOMContent(body).addTo(m)
        now.current.onPick(ids[0])
      })

      onReady({
        zoomBy: d => m.easeTo({ zoom: m.getZoom() + d, duration: calm() ? 0 : 250 }),
        fit: ([w, s, e, n]) => {
          popup.current?.remove()
          if (now.current.view === 'globe') {
            // fitBounds of MapLibre lands beside wide areas on the globe
            const p = padding()
            const free = Math.min(m.getContainer().clientWidth - p.left - p.right, m.getContainer().clientHeight - p.top - p.bottom)
            // Never smaller than a whole globe that fills the free part
            const zoom = Math.min(8, Math.log2((Math.max(free, 200) / 512) * Math.max(Math.PI, 360 / Math.max(e - w, (n - s) * 1.4, 1))))
            const center: [number, number] = [(w + e) / 2, Math.max(-60, Math.min(60, (s + n) / 2))]
            // Seen from far away, a shift to the free part would turn the globe to its other side
            const offset: [number, number] = zoom > 4 ? [(p.left - p.right) / 2, (p.top - p.bottom) / 2] : [0, 0]
            return void m.easeTo({ center, zoom, offset, animate: !calm(), duration: 900 })
          }
          // Mercator cannot show the poles
          const wide = innerWidth < 768 ? { maxZoom: 7 } : { maxZoom: 8 }
          m.fitBounds([[w, Math.max(s, -75)], [e, Math.min(n, 78)]], { padding: padding(), ...wide, animate: !calm(), duration: 900 })
        },
        // The canvas can be read only right after it was drawn
        picture: () => new Promise(resolve => {
          m.once('render', () => {
            const c = document.createElement('canvas')
            c.width = m.getCanvas().width
            c.height = m.getCanvas().height
            c.getContext('2d')!.drawImage(m.getCanvas(), 0, 0)
            resolve(c)
          })
          m.triggerRepaint()
        }),
        goTo: (at, zoom) => m.flyTo({ center: at, zoom, offset: middle(), animate: !calm(), duration: 900 }),
      })
    }).catch(onBroken)
    return () => { gone = true; watch?.disconnect(); map.current?.remove(); map.current = null }
    // The map is made once
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  useEffect(() => {
    marker.current?.remove()
    marker.current = here && map.current && MarkerClass.current ? new MarkerClass.current({ color: '#0b6b50' }).setLngLat(here).addTo(map.current) : null
  }, [here, styled])

  // Its town: from what is loaded now, and again when the map has come to rest there
  useEffect(() => {
    const m = map.current
    onNear('')
    if (!here || !m || !styled) return
    const find = () => { const town = townAt(m, here, document.documentElement.lang); if (town) onNear(town) }
    find()
    m.once('idle', find)
    return () => { m.off('idle', find) }
  }, [here, styled, onNear])

  useEffect(() => { if (styled) map.current?.setProjection({ type: view === 'globe' ? 'globe' : 'mercator' }) }, [view, styled])

  // Our layers follow `shown`
  useEffect(() => {
    const m = map.current
    if (!m || !styled) return
    popup.current?.remove()
    const ids = new Set(shown.map(s => s.item.id))
    for (const l of m.getStyle().layers) {
      const id = 'source' in l && /^(?:shape|places)-(.+)$/.exec(l.source)?.[1]
      if (id && !ids.has(id)) m.removeLayer(l.id)
    }
    for (const s of Object.keys(m.getStyle().sources)) {
      const id = /^(?:shape|places)-(.+)$/.exec(s)?.[1]
      if (id && !ids.has(id)) m.removeSource(s)
    }

    const draw = ({ item, color }: Shown, data: GeoJSON.FeatureCollection) => {
      const source = m.getSource<GeoJSONSource>(`shape-${item.id}`)
      if (source) return
      // Above the roads and below the names of places
      const base = m.getStyle().layers.filter(l => !('source' in l && /^(shape|places)-/.test(l.source)))
      const labels = base[base.findLastIndex(l => l.type !== 'symbol') + 1]?.id
      m.addSource(`shape-${item.id}`, { type: 'geojson', data, tolerance: 0.3 })
      m.addLayer({ id: `fill-${item.id}`, type: 'fill', source: `shape-${item.id}`, paint: { 'fill-color': color, 'fill-opacity': OPACITY as never } }, labels)
      m.addLayer({ id: `line-${item.id}`, type: 'line', source: `shape-${item.id}`, paint: { 'line-color': color, 'line-width': 1, 'line-opacity': ['match', ['get', 'tier'], 'official', 0.4, 0.9] } }, labels)
      if (item.years) for (const l of ['fill', 'line']) m.setFilter(`${l}-${item.id}`, inYear(now.current.year))
      if (data.features[0]?.geometry.type === 'LineString') {
        m.removeLayer(`fill-${item.id}`) // it would fill the curves
        m.setPaintProperty(`line-${item.id}`, 'line-width', 4)
        m.setLayoutProperty(`line-${item.id}`, 'line-cap', 'round')
        if (!m.hasImage(`arrow${color}`)) m.addImage(`arrow${color}`, arrow(color), { pixelRatio: 2 })
        m.addLayer({ id: `arrow-${item.id}`, type: 'symbol', source: `shape-${item.id}`, 
          layout: { 'symbol-placement': 'line', 'symbol-spacing': 110, 'icon-image': `arrow${color}`, 'icon-allow-overlap': true, 'icon-rotation-alignment': 'map' } })
        m.addSource(`places-${item.id}`, { type: 'geojson', data: { type: 'FeatureCollection', features: [] } })
        m.addLayer({ id: `walker-${item.id}`, type: 'circle', source: `places-${item.id}`, paint: { 'circle-radius': 8, 'circle-color': color, 'circle-stroke-color': '#ffffff', 'circle-stroke-width': 2.5 } })
        return
      }
      if (!item.places.length) return
      m.addSource(`places-${item.id}`, { type: 'geojson', data: { type: 'FeatureCollection',
        features: item.places.map(p => ({ type: 'Feature', properties: { name: p.name }, geometry: { type: 'Point', coordinates: [p.at[1], p.at[0]] } })) } })
      m.addLayer({ id: `pin-${item.id}`, type: 'circle', source: `places-${item.id}`,
        paint: { 'circle-radius': 8, 'circle-color': color, 'circle-stroke-color': '#ffffff', 'circle-stroke-width': 2.5 } })
    }

    let gone = false
    const missing = shown.filter(s => !shapes.current.has(s.item.id))
    shown.filter(s => shapes.current.has(s.item.id)).forEach(s => draw(s, shapes.current.get(s.item.id)!))
    if (!missing.length) return onBusy(false)
    onBusy(true)
    Promise.all(missing.map(async s => {
      try {
        const res = await fetch(asset(`/shapes/${s.item.id}.geojson`))
        if (!res.ok) throw new Error(String(res.status))
        shapes.current.set(s.item.id, await res.json())
        if (!gone && map.current === m) draw(s, shapes.current.get(s.item.id)!)
      } catch { if (!gone) now.current.onFail(s.item) }
    })).finally(() => { if (!gone) now.current.onBusy(false) })
    return () => { gone = true }
  }, [shown, styled, onBusy])

  useEffect(() => {
    const m = map.current
    if (m && styled) for (const { item } of shown) if (item.years) for (const l of ['fill', 'line']) if (m.getLayer(`${l}-${item.id}`)) m.setFilter(`${l}-${item.id}`, inYear(year))
  }, [year, shown, styled])

  // A dot travels along the lines of a journey
  useEffect(() => {
    const m = map.current
    if (!m || !styled || calm()) return
    let frame = 0
    const step = (time: number) => {
      frame = requestAnimationFrame(step)
      for (const { item } of shown) {
        const lines = shapes.current.get(item.id)?.features.flatMap(f => (f.geometry.type === 'LineString' ? [f.geometry.coordinates] : []))
        if (!lines?.length) continue
        m.getSource<GeoJSONSource>(`places-${item.id}`)?.setData({ type: 'FeatureCollection', features: lines.map(line => ({ type: 'Feature', properties: {}, geometry: { type: 'Point', coordinates: along(line, (time / 9000) % 1) } })) })
      }
    }
    if (shown.some(s => s.item.tiers.includes('journey'))) frame = requestAnimationFrame(step)
    return () => cancelAnimationFrame(frame)
  }, [shown, styled])

  return <div className="absolute inset-0"><div ref={box} className="h-full w-full" /></div>
}
