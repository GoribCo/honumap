import type { Metadata } from 'next'
import Link from 'next/link'
import Browse from '@/components/Browse'
import { alternates } from '@/components/Document'
import TextPage from '@/components/TextPage'
import { getCategories, getDict, getItems, getRows } from '@/lib/content'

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
  return { title: category.name, description: items.slice(0, 20).map(i => i.name).join(', '), alternates: alternates(lang, l => `/${l}/${category.id}/`) }
}

export default async function Page({ params }: Props) {
  const { lang, category } = await find(params)
  return (
    <TextPage lang={lang}>
      <p className="mb-1"><Link href={`/${lang}/all/`} className="link">{getDict(lang)['nav.browse']}</Link></p>
      <h1 className="mb-5 text-4xl font-bold">{category.name}</h1>
      <Browse items={getRows(lang).filter(i => i.category === category.id)} categories={[category]} category={category} />
    </TextPage>
  )
}
