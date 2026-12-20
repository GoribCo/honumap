import ContentPage, { contentMetadata } from '@/components/ContentPage'

export const generateMetadata = contentMetadata('sources')

export default async function Page({ params }: { params: Promise<{ lang: string }> }) {
  return <ContentPage id="sources" lang={(await params).lang} />
}
