import type { Metadata } from 'next'
import { homeOf, pageMetadata } from '@/components/Document'
import MapPage from '@/components/MapPage'
import { defaultLang } from '@/lib/content'

export const metadata: Metadata = pageMetadata(defaultLang(), homeOf)

export default function Page() {
  return <MapPage lang={defaultLang()} />
}
