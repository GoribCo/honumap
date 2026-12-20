import type { Metadata } from 'next'
import MapPage from '@/components/MapPage'

/** The map for other websites, in a frame: no search and no panels, only the names and a link to the whole map. */
export const metadata: Metadata = { robots: { index: false } }
export default async function Page({ params }: { params: Promise<{ lang: string }> }) {
  return <MapPage lang={(await params).lang} embed />
}
