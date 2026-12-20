import Document, { rootMetadata, rootViewport } from '@/components/Document'
import { getLanguages } from '@/lib/content'

export const viewport = rootViewport
export const dynamicParams = false
export const generateStaticParams = () => getLanguages().map(l => ({ lang: l.code }))

type Props = { params: Promise<{ lang: string }> }
export const generateMetadata = async ({ params }: Props) => rootMetadata((await params).lang)

export default async function Layout({ children, params }: Props & { children: React.ReactNode }) {
  return <Document lang={(await params).lang}>{children}</Document>
}
