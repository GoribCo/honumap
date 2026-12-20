import type { Metadata } from 'next'
import Browse from '@/components/Browse'
import { alternates } from '@/components/Document'
import TextPage from '@/components/TextPage'
import { getCategories, getDict, getRows, getSite } from '@/lib/content'

type Props = { params: Promise<{ lang: string }> }
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { lang } = await params
  return { title: getDict(lang)['nav.browse'], description: getSite(lang).description, alternates: alternates(lang, l => `/${l}/all/`) }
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
