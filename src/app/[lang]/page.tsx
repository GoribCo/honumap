import type { Metadata } from 'next'
import { alternates, homeOf } from '@/components/Document'
import MapPage from '@/components/MapPage'

type Props = { params: Promise<{ lang: string }> }
export const generateMetadata = async ({ params }: Props): Promise<Metadata> => ({ alternates: alternates((await params).lang, homeOf) })

export default async function Page({ params }: Props) {
  return <MapPage lang={(await params).lang} />
}
