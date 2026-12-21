import { homeOf } from './Document'
import MapApp from './MapApp'
import { getAds, getCategories, getItems, getSite, getTours } from '@/lib/content'
import type { Item } from '@/lib/types'

/** The map, with only the part of each item that the map needs. */
export default function MapPage({ lang, embed }: { lang: string; embed?: boolean }) {
  const items: Item[] = getItems(lang).map(({ description: _d, sources: _s, date: _t, note: _n, studies: _u, codes: _c, ...item }) => item)
  const { name, start, max } = getSite(lang)
  return <MapApp site={{ name, start, max }} home={homeOf(lang)} items={items} categories={getCategories(lang)} ads={embed ? [] : getAds(lang)} tours={embed ? [] : getTours(lang)} embed={embed} />
}
