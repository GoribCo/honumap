import type { Metadata } from 'next'
import Link from 'next/link'
import { homeOf, pageMetadata } from '@/components/Document'
import TextPage from '@/components/TextPage'
import { getDict, getItems, getTours } from '@/lib/content'
import { translator } from '@/lib/i18n'
import { asset } from '@/lib/url'

type Props = { params: Promise<{ lang: string }> }
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { lang } = await params
  const d = getDict(lang)
  return pageMetadata(lang, l => `/${l}/tours/`, { title: d['tour.title'], description: d['tour.intro'] })
}

export default async function Page({ params }: Props) {
  const { lang } = await params
  const t = translator(getDict(lang), lang)
  return (
    <TextPage lang={lang}>
      <h1 className="mb-2 text-4xl font-bold">{t('tour.title')}</h1>
      <p className="mb-6 max-w-2xl text-lg">{t('tour.intro')}</p>
      <ul className="grid gap-4 sm:grid-cols-2 sm:gap-5 lg:grid-cols-3">
        {getTours(lang).map(tour => (
          <li key={tour.id}>
            <Link href={`${homeOf(lang)}?tour=${tour.id}`} className="block h-full overflow-hidden rounded-xl border border-line hover:bg-soft">
              <img src={asset(`/picture/${tour.cover}.webp`)} alt={t('item.mapOf', { name: getItems(lang).find(i => i.id === tour.cover)!.name })} width="1200" height="630" className="aspect-[1200/630] w-full border-b border-line object-cover" />
              <span className="block px-4 py-3">
                <strong className="block font-head text-xl leading-tight">{tour.name}</strong>
                <span className="mt-1 block text-dim">{tour.intro}</span>
                <span className="mt-2 block text-sm text-dim">{t('tour.stops', { n: tour.steps.length.toLocaleString(lang) })}</span>
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </TextPage>
  )
}
