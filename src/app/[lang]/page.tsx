import type { Metadata } from 'next'
import { homeOf, pageMetadata } from '@/components/Document'
import MapPage from '@/components/MapPage'

type Props = { params: Promise<{ lang: string }> }
export const generateMetadata = async ({ params }: Props): Promise<Metadata> => pageMetadata((await params).lang, homeOf)

export default async function Page({ params }: Props) {
  return <MapPage lang={(await params).lang} />
}
