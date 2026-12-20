'use client'

import type * as GeoJSON from 'geojson'
import 'maplibre-gl/dist/maplibre-gl.css'
import { useEffect, useRef, useState } from 'react'
import type { GeoJSONSource, Map as GLMap, Popup } from 'maplibre-gl'
import config from '@/config'
import { asset } from '@/lib/url'
import type { Bounds, Item } from '@/lib/types'
import { useMapView } from '@/lib/mapView'

export interface Camera { center: [lng: number, lat: number]; zoom: number }
export interface MapHandle { zoomBy: (d: number) => void; fit: (b: Bounds) => void; goTo: (at: [number, number], zoom: number) => void }
export interface Shown { item: Item; color: string }

/** Weaker colour for a weaker statement, such as "official language of the whole country". */
const OPACITY = ['match', ['get', 'tier'], 'official', 0.2, 0.5]

const isDark = () => document.documentElement.classList.contains('dark')
const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches

/** Space that the bars and the panel cover, so that an area lands in the free part of the map. */
const padding = () => (innerWidth < 768 ? { top: 130, bottom: Math.round(innerHeight * 0.38), left: 24, right: 24 } : { top: 90, bottom: 60, left: innerWidth < 1024 ? 350 : 400, right: 70 })

export default function WorldMap({ shown, start, label, onReady, onMove, onPick, onFail, onBusy, onBroken }: {
  shown: Shown[]; start: Camera | null; label: string
  onReady: (h: MapHandle) => void; onMove: (c: Camera) => void; onPick: (id: string) => void
  onFail: (item: Item) => void; onBusy: (busy: boolean) => void; onBroken: () => void
}) {
  const box = useRef<HTMLDivElement>(null)
  const map = useRef<GLMap>(null)
  const popup = useRef<Popup>(null)
  const PopupClass = useRef<typeof Popup>(null)
  const shapes = useRef(new Map<string, GeoJSON.FeatureCollection>())
  const [styled, setStyled] = useState(0) // goes up whenever a base map has loaded, because its style drops our layers
  const view = useMapView()
  // The newest props, for the listeners of the map
  const now = useRef({ shown, onMove, onPick, onFail, onBusy, view })
  useEffect(() => { now.current = { shown, onMove, onPick, onFail, onBusy, view } })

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
          ...(start ?? { center: [40, 22], zoom: innerWidth < 768 ? 1 : 2 }), attributionControl: false, dragRotate: false, pitchWithRotate: false,
        })
      } catch { return onBroken() } // no WebGL
      map.current = m
      PopupClass.current = gl.Popup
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
        const layers = now.current.shown.flatMap(s => [`fill-${s.item.id}`, `pin-${s.item.id}`]).filter(id => m.getLayer(id))
        return layers.length ? m.queryRenderedFeatures([p.x, p.y], { layers }) : []
      }
      m.on('mousemove', e => { m.getCanvas().style.cursor = layersAt(e.point).length ? 'pointer' : '' })
      m.on('click', e => {
        popup.current?.remove()
        const hits = layersAt(e.point)
        if (!hits.length) return
        const ids = [...new Set(hits.map(h => h.layer.id.replace(/^(fill|pin)-/, '')))]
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
        popup.current = new gl.Popup({ closeButton: false, maxWidth: '18rem' }).setLngLat(e.lngLat).setDOMContent(list).addTo(m)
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
        goTo: (at, zoom) => m.flyTo({ center: at, zoom, animate: !calm(), duration: 900 }),
      })
    }).catch(onBroken)
    return () => { gone = true; watch?.disconnect(); map.current?.remove(); map.current = null }
    // The map is made once
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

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

  return <div className="absolute inset-0"><div ref={box} className="h-full w-full" /></div>
}
