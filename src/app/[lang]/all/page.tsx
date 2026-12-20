import type { Metadata } from 'next'
import Link from 'next/link'
import { alternates } from '@/components/Document'
import TextPage from '@/components/TextPage'
import { byGroup, getCategories, getDict, getItems, getSite } from '@/lib/content'

type Props = { params: Promise<{ lang: string }> }
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { lang } = await params
  return { title: getDict(lang)['nav.browse'], description: getSite(lang).description, alternates: alternates(lang, l => `/${l}/all/`) }
}

export default async function Page({ params }: Props) {
  const { lang } = await params
  const items = getItems(lang)
  return (
    <TextPage lang={lang}>
      <h1 className="mb-8 text-4xl font-bold">{getDict(lang)['nav.browse']}</h1>
      <div className="grid gap-x-10 gap-y-8 sm:grid-cols-2 lg:grid-cols-3">
        {getCategories(lang).map(c => (
          <section key={c.id}>
            <h2 className="mb-2 text-2xl font-bold"><Link href={`/${lang}/${c.id}/`} className="hover:underline">{c.name}</Link></h2>
            {byGroup(c, items).map(g => <div key={g.id} className="mb-3">{g.name && <h3 className="mt-3 font-bold text-dim">{g.name}</h3>}
            <ul>{g.items.map(i => <li key={i.id}><Link href={i.url} className="inline-block py-1.5 text-leaf hover:underline">{i.name}</Link></li>)}</ul></div>)}
          </section>
        ))}
      </div>
    </TextPage>
  )
}
