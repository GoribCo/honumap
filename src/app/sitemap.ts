import type { MetadataRoute } from 'next'
import { homeOf, translations } from '@/components/Document'
import { lastChange } from '@/lib/changed'
import { defaultLang, getCategories, getItems, getLanguages, PAGES } from '@/lib/content'
import { absUrl } from '@/lib/url'

export const dynamic = 'force-static'

/** Every page in every language, each with its translations and the day its content changed last. */
export default function sitemap(): MetadataRoute.Sitemap {
  const texts = (folder: string, l: string) => [`contents/${folder}/data.yaml`, `contents/${folder}/${l}.yaml`]
  return getLanguages().flatMap(({ code }) => {
    const items = getItems(code)
    const newest = (list: { date: string }[], ...paths: string[]) => [lastChange(...paths), ...list.map(i => i.date)].sort().at(-1)!
    const all = newest(items, ...texts('categories', code))
    const pages: [path: (l: string) => string, date: string][] = [
      [homeOf, newest(items, ...texts('categories', code), ...texts('site', code), 'contents/tours/')],
      [l => `/${l}/all/`, all],
      [l => `/${l}/play/`, all],
      [l => `/${l}/tours/`, lastChange('contents/tours/')],
      ...PAGES.map((p): [(l: string) => string, string] => [l => `/${l}/${p}/`, lastChange(...texts(`pages/${p}`, code), ...(p === 'sources' ? ['contents/sources.yaml'] : []))]),
      ...getCategories(defaultLang()).map((c): [(l: string) => string, string] => [l => `/${l}/${c.id}/`, newest(items.filter(i => i.category === c.id))]),
      ...items.map((i): [(l: string) => string, string] => [l => `/${l}/${i.category}/${i.id}/`, i.date]),
    ]
    return pages.map(([path, date]) => ({ url: absUrl(path(code)), ...(date && { lastModified: date }), alternates: { languages: translations(path) } }))
  })
}
