import type { Metadata } from 'next'
import Browse from '@/components/Browse'
import { pageMetadata } from '@/components/Document'
import TextPage from '@/components/TextPage'
import { getCategories, getDict, getRows } from '@/lib/content'

type Props = { params: Promise<{ lang: string }> }
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { lang } = await params
  return pageMetadata(lang, l => `/${l}/all/`, { title: getDict(lang)['nav.browse'] })
}

export default async function Page({ params }: Props) {
  const { lang } = await params
  return (
    <TextPage lang={lang}>
      <h1 className="mb-5 text-4xl font-bold">{getDict(lang)['nav.browse']}</h1>
      <Browse items={getRows(lang)} categories={getCategories(lang)} />
    </TextPage>
  )
}
