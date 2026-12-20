import { defaultLang, getItems } from '@/lib/content'
import { itemPicture } from '@/lib/mapImage'

export const dynamic = 'force-static'
export const dynamicParams = false
export const generateStaticParams = () => getItems(defaultLang()).map(i => ({ file: `${i.id}.webp` }))

export async function GET(_: Request, { params }: { params: Promise<{ file: string }> }) {
  return itemPicture((await params).file.replace('.webp', ''))
}
