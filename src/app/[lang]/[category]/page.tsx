import type { Metadata } from 'next'
import Link from 'next/link'
import { alternates } from '@/components/Document'
import TextPage from '@/components/TextPage'
import { getCategories, getItems } from '@/lib/content'
import { asset } from '@/lib/url'

// Everything of one type, such as /en/animals/
type Props = { params: Promise<{ lang: string; category: string }> }
export const dynamicParams = false
export const generateStaticParams = ({ params }: { params: { lang: string } }) => getCategories(params.lang).map(c => ({ category: c.id }))

const find = async (params: Props['params']) => {
  const { lang, category } = await params
  return { lang, category: getCategories(lang).find(c => c.id === category)!, items: getItems(lang).filter(i => i.category === category) }
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { lang, category, items } = await find(params)
  return { title: category.name, description: items.map(i => i.name).join(', '), alternates: alternates(lang, l => `/${l}/${category.id}/`) }
}

export default async function Page({ params }: Props) {
  const { lang, category, items } = await find(params)
  return (
    <TextPage lang={lang}>
      <h1 className="mb-8 text-4xl font-bold">{category.name}</h1>
      <ul className="grid gap-x-8 gap-y-10 sm:grid-cols-2 lg:grid-cols-3">
        {items.map(i => (
          <li key={i.id}>
            <Link href={i.url} className="group block">
              <img src={asset(`/picture/${i.id}.png`)} alt="" loading="lazy" width="1200" height="630" className="rounded-lg border border-line" />
              <strong className="mt-2.5 block font-head text-xl group-hover:underline">{i.name}</strong>
              <span className="line-clamp-3 text-dim">{i.intro}</span>
            </Link>
          </li>
        ))}
      </ul>
    </TextPage>
  )
}
