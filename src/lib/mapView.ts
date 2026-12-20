'use client'

import { useSyncExternalStore } from 'react'

/** Flat map or globe: kept in the browser and shared by the menu and the map. */
export type MapView = 'flat' | 'globe'
const KEY = 'mapView'
const listeners = new Set<() => void>()
let view: MapView | undefined

const read = (): MapView => {
  if (!view) try { view = localStorage.getItem(KEY) === 'globe' ? 'globe' : 'flat' } catch { view = 'flat' }
  return view
}
export function setMapView(v: MapView) {
  view = v
  try { localStorage.setItem(KEY, v) } catch {}
  listeners.forEach(l => l())
}
export const useMapView = () => useSyncExternalStore(l => { listeners.add(l); return () => listeners.delete(l) }, read, () => 'flat' as MapView)
