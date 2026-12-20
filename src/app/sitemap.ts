import type { MetadataRoute } from 'next'
import { homeOf } from '@/components/Document'
import { defaultLang, getCategories, getItems, getLanguages, PAGES } from '@/lib/content'
import { absUrl } from '@/lib/url'

export const dynamic = 'force-static'

/** Every page in every language, each with its translations. */
export default function sitemap(): MetadataRoute.Sitemap {
  const codes = getLanguages().map(l => l.code)
  const pages = ['all', 'play', 'tours', ...PAGES, ...getCategories(defaultLang()).map(c => c.id), ...getItems(defaultLang()).map(i => `${i.category}/${i.id}`)]
  return [homeOf, ...pages.map(p => (l: string) => `/${l}/${p}/`)].flatMap(path => {
    const languages = Object.fromEntries(codes.map(c => [c, absUrl(path(c))]))
    return codes.map(c => ({ url: absUrl(path(c)), alternates: { languages } }))
  })
}
