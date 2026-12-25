import type { Metadata } from 'next'
import Link from 'next/link'
import { homeOf, MAKER, pageMetadata } from '@/components/Document'
import Heart from '@/components/Heart'
import GoogleAd from '@/components/GoogleAd'
import Icon from '@/components/Icon'
import JsonLd from '@/components/JsonLd'
import Sound from '@/components/Sound'
import Photo from '@/components/Photo'
import OwnAdCard from '@/components/OwnAdCard'
import SourceList from '@/components/SourceList'
import TextPage from '@/components/TextPage'
import { getAds, getCategories, getDict, getItems, getLanguages } from '@/lib/content'
import { translator } from '@/lib/i18n'
import { COLORS } from '@/lib/types'
import { absUrl, asset } from '@/lib/url'

// One page for each item, such as /en/languages/bangla/: a picture of the map, the whole text and the sources.
type Props = { params: Promise<{ lang: string; category: string; slug: string }> }
export const dynamicParams = false
export const generateStaticParams = () => getLanguages().flatMap(l => getItems(l.code).map(i => ({ lang: l.code, category: i.category, slug: i.id })))

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { lang, category: page, slug } = await params
  const item = getItems(lang).find(i => i.id === slug)!
  const t = translator(getDict(lang), lang)
  return pageMetadata(lang, l => `/${l}/${page}/${slug}/`, { title: t('item.where', { name: item.name }), description: item.intro, type: 'article', image: slug, imageAlt: t('item.mapOf', { name: item.name }) })
}

export default async function Page({ params }: Props) {
  const { lang, category: page, slug } = await params
  const t = translator(getDict(lang), lang)
  const items = getItems(lang)
  const item = items.find(i => i.id === slug)!
  const category = getCategories(lang).find(c => c.id === page)!
  // Others of the same group first
  const others = items.filter(i => i.category === page && i.id !== slug).sort((a, b) => Number(b.group === item.group) - Number(a.group === item.group)).slice(0, 8)
  const onMap = `${homeOf(lang)}?show=${slug}`
  const heading = 'mb-2 mt-8 text-2xl font-bold'
  return (
    <TextPage lang={lang}>
      <JsonLd data={{ '@context': 'https://schema.org', '@graph': [
        { '@type': 'Article', headline: t('item.where', { name: item.name }), description: item.intro, inLanguage: lang, image: absUrl(`/og/${lang}/${slug}.png`), url: absUrl(item.url), isPartOf: { '@id': absUrl('/#site') }, author: { '@id': MAKER }, publisher: { '@id': MAKER }, isAccessibleForFree: true, ...(item.date && { dateModified: item.date }) },
        { '@type': 'BreadcrumbList', itemListElement: [{ '@type': 'ListItem', position: 1, name: category.name, item: absUrl(`/${lang}/${page}/`) }, { '@type': 'ListItem', position: 2, name: item.name }] },
      ] }} />
      <p className="mb-1"><Link href={`/${lang}/${page}/`} className="link">{category.name}</Link></p>
      <div className="flex items-start justify-between gap-3"><h1 className="text-4xl font-bold leading-tight sm:text-5xl">{item.name}</h1><Heart id={slug} /></div>
      {item.localName && item.localName !== item.name && <p className="mt-1 text-xl text-dim">{item.localName}</p>}
      {item.risk && <p className="mt-2 flex items-start gap-2 text-lg font-bold text-bad-text"><Icon name="risk" className="mt-1" />{t(item.risk)}</p>}

      <Link href={onMap} className="group relative mt-6 block">
        <img src={asset(`/picture/${slug}.webp`)} alt={t('item.mapOf', { name: item.name })} width="1200" height="630" className="w-full rounded-xl border border-line" />
        <span className="absolute bottom-4 end-4 rounded-lg bg-fill px-5 py-2.5 font-bold text-white shadow-lg group-hover:opacity-90">{t('item.open')}</span>
      </Link>
      <ul aria-label={t('item.legend')} className="mt-3 flex flex-wrap gap-x-6 gap-y-1">
        {item.tiers.map(tier => <li key={tier} className="flex items-center gap-2"><span className="h-3.5 w-6 rounded border" style={{ borderColor: COLORS[0], background: `color-mix(in srgb, ${COLORS[0]} ${tier === 'official' ? 22 : 60}%, transparent)` }} />{t(`tier.${tier}`)}</li>)}
      </ul>

      <div className="mt-8 grid gap-10 lg:grid-cols-[minmax(0,1fr)_18rem]">
        <article className="max-w-2xl text-lg">
          {item.sound && <Sound sound={item.sound} className="mb-6" />}
          {item.photo && <Photo photo={item.photo} alt={item.name} label={t('item.photo')} className="mb-6 text-base" />}
          {item.description.map(p => <p key={p} className="mb-4 leading-relaxed">{p}</p>)}
          {item.facts.length > 0 && <dl className="my-6 space-y-3">{item.facts.map(f => <div key={f.label}><dt className="text-base text-dim">{f.label}</dt><dd className="text-xl font-bold">{f.value}</dd></div>)}</dl>}
          {item.places.length > 0 && <><h2 className={heading}>{t('item.places')}</h2><ul className="list-disc ps-5">{item.places.map(p => <li key={p.name}><Link className="link" href={`${onMap}&zoom=8&at=${p.at[0]},${p.at[1]}`}>{p.name}</Link></li>)}</ul></>}
          {(item.note || item.risk) && <><h2 className={heading}>{t('item.about')}</h2>{item.note && <p className="mb-3 leading-relaxed">{item.note}</p>}{item.risk && <p className="leading-relaxed">{t(page === 'languages' ? 'risk.noteLanguage' : 'risk.note')}</p>}</>}
          <GoogleAd className="my-8" />
          <h2 className={heading}>{t('item.sources')}</h2>
          <SourceList sources={item.sources} license={t('item.license')} />
          {item.studies.length > 0 && <><h3 className="mb-2 mt-5 text-xl font-bold">{t('item.studies')}</h3><ul className="space-y-2">{item.studies.map(s => <li key={s.url}><a href={s.url} rel="noopener" className="link">{s.title}</a></li>)}</ul></>}
        </article>
        <div className="space-y-8">
          <OwnAdCard ads={getAds(lang)} category={page} />
          {others.length > 0 && <nav aria-label={category.name}><h2 className="mb-1 text-xl font-bold">{t('item.others', { name: category.name })}</h2><ul>{others.map(i => <li key={i.id}><Link href={i.url} className="inline-block py-1.5 text-leaf hover:underline">{i.name}</Link></li>)}</ul></nav>}
        </div>
      </div>
    </TextPage>
  )
}
