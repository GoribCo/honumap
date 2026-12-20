'use client'

import { useSyncExternalStore } from 'react'

/** The ids with a heart: kept in the browser only. */
const KEY = 'favourites'
const NONE: string[] = []
const listeners = new Set<() => void>()
let list: string[] | undefined

const read = () => {
  if (!list) try { const saved = JSON.parse(localStorage.getItem(KEY) ?? '[]'); list = Array.isArray(saved) ? saved.filter(x => typeof x === 'string') : [] } catch { list = [] }
  return list
}
export function toggleFavourite(id: string) {
  list = read().includes(id) ? read().filter(x => x !== id) : [...read(), id]
  try { localStorage.setItem(KEY, JSON.stringify(list)) } catch {}
  listeners.forEach(l => l())
}
export const useFavourites = () => useSyncExternalStore(l => { listeners.add(l); return () => listeners.delete(l) }, read, () => NONE)
