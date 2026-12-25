import { MAKER, homeOf } from './Document'
import JsonLd from './JsonLd'
import MapApp from './MapApp'
import MapIntro from './MapIntro'
import { lastChange } from '@/lib/changed'
import { getAds, getCategories, getItems, getLanguages, getSite, getSources, getTours } from '@/lib/content'
import type { Item } from '@/lib/types'
import { absUrl } from '@/lib/url'

/** The site as an app and as a collection of maps, for search engines and AI answer engines. Only what the page says too. */
function facts(lang: string) {
  const site = getSite(lang)
  const categories = getCategories(lang)
  const changed = lastChange('contents/', 'public/shapes/')
  const common = {
    url: absUrl(homeOf(lang)), inLanguage: getLanguages().map(l => l.code), isAccessibleForFree: true, creator: { '@id': MAKER }, publisher: { '@id': MAKER },
    isPartOf: { '@id': absUrl('/#site') }, ...(changed && { dateModified: changed }),
  }
  return { '@context': 'https://schema.org', '@graph': [
    {
      '@type': 'WebApplication', '@id': absUrl('/#app'), name: site.name, alternateName: `${site.name} — ${site.title}`, description: site.intro, ...common,
      applicationCategory: 'EducationalApplication', operatingSystem: 'Any', browserRequirements: 'Requires JavaScript and WebGL',
      offers: { '@type': 'Offer', price: 0, priceCurrency: 'USD' }, image: absUrl(`/og/${lang}/site.png`), featureList: site.features,
      learningResourceType: 'Interactive map', about: categories.map(c => ({ '@type': 'Thing', name: c.name, url: absUrl(`/${lang}/${c.id}/`) })),
    },
    {
      '@type': 'Dataset', '@id': absUrl('/#maps'), name: `${site.name}: ${site.title}`, description: site.intro, ...common,
      keywords: categories.map(c => c.name), spatialCoverage: 'World',
      // The licenses differ from source to source, so there is none for the whole
      isBasedOn: getSources().map(s => ({ '@type': 'CreativeWork', name: s.name, url: s.url, license: s.licenseUrl })),
    },
  ] }
}

/** The map, with only the part of each item that the map needs. */
export default function MapPage({ lang, embed }: { lang: string; embed?: boolean }) {
  const items: Item[] = getItems(lang).map(({ description: _d, sources: _s, date: _t, note: _n, studies: _u, codes: _c, ...item }) => item)
  const { name, title, start, max } = getSite(lang)
  const map = <MapApp site={{ name, title, start, max }} home={homeOf(lang)} items={items} categories={getCategories(lang)} ads={embed ? [] : getAds(lang)} tours={embed ? [] : getTours(lang)} embed={embed} intro={embed ? undefined : <MapIntro lang={lang} />} />
  if (embed) return map
  return (
    <>
      <JsonLd data={facts(lang)} />
      {map}
      {/* Without JavaScript there is no map: the words and the links take its place */}
      <noscript><div className="fixed inset-x-0 top-0 bottom-(--bar) z-40 overflow-y-auto bg-page p-6"><div className="mx-auto max-w-2xl text-lg"><MapIntro lang={lang} /></div></div></noscript>
    </>
  )
}
