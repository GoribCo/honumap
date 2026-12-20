import ContentPage, { contentMetadata } from '@/components/ContentPage'

export const generateMetadata = contentMetadata('privacy')

export default async function Page({ params }: { params: Promise<{ lang: string }> }) {
  return <ContentPage id="privacy" lang={(await params).lang} />
}
