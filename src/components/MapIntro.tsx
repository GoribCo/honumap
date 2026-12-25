import Link from 'next/link'
import { getCategories, getDict, getSite, getTours } from '@/lib/content'
import { asset } from '@/lib/url'
import { homeOf } from './Document'

/** What the site is and has, in words. The map itself is only a drawing, which search engines and readers without JavaScript do not see. */
export default function MapIntro({ lang }: { lang: string }) {
  const site = getSite(lang)
  const ui = getDict(lang)
  const list = 'mt-1 list-disc space-y-1 ps-5'
  return (
    <section>
      <h2 className="font-head text-xl font-bold leading-tight">{site.title}</h2>
      <p className="mt-2 leading-relaxed">{site.intro}</p>
      <ul className={list}>{site.features.map(f => <li key={f}>{f}</li>)}</ul>
      <nav aria-label={ui['nav.browse']}>
        <h3 className="mt-5 font-bold">{ui['nav.browse']}</h3>
        <ul className={list}>{getCategories(lang).map(c => <li key={c.id}><Link href={`/${lang}/${c.id}/`} prefetch={false} className="link">{c.name}</Link> <span className="text-dim">{c.count.toLocaleString(lang)}</span></li>)}</ul>
        <h3 className="mt-5 font-bold">{ui['tour.title']}</h3>
        <ul className={list}>{getTours(lang).map(x => <li key={x.id}><a href={asset(`${homeOf(lang)}?tour=${x.id}`)} className="link">{x.name}</a></li>)}</ul>
      </nav>
    </section>
  )
}
