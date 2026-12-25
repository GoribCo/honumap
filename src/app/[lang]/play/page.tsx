import type { Metadata } from 'next'
import { pageMetadata } from '@/components/Document'
import Game from '@/components/Game'
import TextPage from '@/components/TextPage'
import { getCategories, getDict, getRows, getSite } from '@/lib/content'
import { absUrl } from '@/lib/url'

type Props = { params: Promise<{ lang: string }> }
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { lang } = await params
  const d = getDict(lang)
  return pageMetadata(lang, l => `/${l}/play/`, { title: d['game.title'], description: d['game.intro'] })
}

export default async function Page({ params }: Props) {
  const { lang } = await params
  return <TextPage lang={lang}><Game items={getRows(lang)} categories={getCategories(lang)} siteName={getSite(lang).name} url={absUrl(`/${lang}/play/`)} /></TextPage>
}
