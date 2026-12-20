import type { Metadata } from 'next'
import { alternates, homeOf } from '@/components/Document'
import MapPage from '@/components/MapPage'
import { defaultLang } from '@/lib/content'

export const metadata: Metadata = { alternates: alternates(defaultLang(), homeOf) }

export default function Page() {
  return <MapPage lang={defaultLang()} />
}
