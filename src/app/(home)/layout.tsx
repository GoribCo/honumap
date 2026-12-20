import Document, { rootMetadata, rootViewport } from '@/components/Document'
import { defaultLang } from '@/lib/content'

export const metadata = rootMetadata(defaultLang())
export const viewport = rootViewport

export default function Layout({ children }: { children: React.ReactNode }) {
  return <Document lang={defaultLang()}>{children}</Document>
}
