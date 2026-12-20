import { getItems, getLanguages } from '@/lib/content'
import { itemCard, siteCard } from '@/lib/mapImage'

export const dynamic = 'force-static'
export const dynamicParams = false
export const generateStaticParams = () => getLanguages().flatMap(l => ['site', ...getItems(l.code).map(i => i.id)].map(id => ({ lang: l.code, file: `${id}.png` })))

export async function GET(_: Request, { params }: { params: Promise<{ lang: string; file: string }> }) {
  const { lang, file } = await params
  const id = file.replace('.png', '')
  return id === 'site' ? siteCard(lang) : itemCard(id, lang)
}
